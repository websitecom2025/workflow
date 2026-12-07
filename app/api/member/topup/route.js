// POST /api/member/topup
// Body: { amount, method: 'MANUAL_TRANSFER' | 'MIDTRANS' }
//
// Satu top up PENDING per member (dijaga unique index). Midtrans hanya
// dipakai bila server key tenant sudah diisi; kalau belum, jawab 503 yang
// bisa ditindaklanjuti alih-alih membuat tagihan yang tak bisa dibayar.

import { adminClient } from '../../../../lib/member/db.mjs';
import { requireMember } from '../../../../lib/member/session.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../lib/member/http.mjs';
import { validateTopupAmount, validateTopupMethod } from '../../../../lib/member/topup-rules.mjs';
import { createSnapTransaction } from '../../../../lib/member/midtrans.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request) {
  return preflight(request);
}

export async function POST(request) {
  try {
    const { member } = await requireMember(request);
    const headers = cors(request);
    const client = adminClient();

    let body;
    try {
      body = await request.json();
    } catch {
      return fail('INVALID_JSON', 'Permintaan tidak bisa dibaca.', 400, headers);
    }

    const amount = validateTopupAmount(body?.amount);
    const method = validateTopupMethod(body?.method);
    const slug = member.business_slug;

    const { data: settings, error: settingsError } = await client
      .from('studio_settings')
      .select('midtrans_server_key, midtrans_is_production')
      .eq('business_slug', slug)
      .maybeSingle();
    if (settingsError) throw settingsError;

    if (method === 'MIDTRANS' && !String(settings?.midtrans_server_key || '').trim()) {
      return fail('MIDTRANS_NOT_CONFIGURED', 'Pembayaran Midtrans belum aktif. Pilih transfer bank.', 503, headers);
    }

    const { data: pending, error: pendingError } = await client
      .from('member_topups')
      .select('id, amount, method, status, created_at')
      .eq('business_slug', slug)
      .eq('member_uuid', member.id)
      .eq('status', 'PENDING')
      .maybeSingle();
    if (pendingError) throw pendingError;

    if (pending) {
      return json(
        {
          ok: false,
          code: 'TOPUP_PENDING_EXISTS',
          message: 'Masih ada top up yang menunggu pembayaran. Selesaikan dulu.',
          topup: { id: pending.id, amount: Number(pending.amount), method: pending.method, status: pending.status },
        },
        409,
        headers
      );
    }

    const { data: created, error: insertError } = await client
      .from('member_topups')
      .insert({ business_slug: slug, member_uuid: member.id, amount, method, status: 'PENDING' })
      .select('id, amount, method, status, created_at')
      .single();

    if (insertError) {
      // Tabrakan dengan unique index PENDING = permintaan bersamaan.
      if (insertError.code === '23505') {
        return fail('TOPUP_PENDING_EXISTS', 'Masih ada top up yang menunggu pembayaran.', 409, headers);
      }
      throw insertError;
    }

    const topup = {
      id: created.id,
      amount: Number(created.amount),
      method: created.method,
      status: created.status,
      created_at: created.created_at,
    };

    if (method === 'MANUAL_TRANSFER') {
      const { data: wallet, error: walletError } = await client
        .from('studio_wallets')
        .select('bank_name, account_number, account_name, qr_url')
        .eq('business_slug', slug)
        .limit(1)
        .maybeSingle();
      if (walletError) throw walletError;

      return json(
        {
          ok: true,
          topup,
          bank: wallet
            ? {
                bank_name: wallet.bank_name,
                account_number: wallet.account_number,
                account_name: wallet.account_name,
                qr_url: wallet.qr_url || null,
              }
            : null,
        },
        200,
        headers
      );
    }

    let snap;
    try {
      snap = await createSnapTransaction({
        serverKey: settings.midtrans_server_key,
        isProduction: Boolean(settings.midtrans_is_production),
        orderId: `TU-${created.id}`,
        amount,
        customer: { name: member.name, phone: member.phone, email: member.email },
      });
    } catch (err) {
      // Tagihan tanpa token Snap tidak bisa dibayar: jangan tinggalkan sampah
      // yang membuat member tertahan di TOPUP_PENDING_EXISTS.
      await client.from('member_topups').delete().eq('id', created.id).then(() => {}, () => {});
      throw err;
    }

    const { error: orderError } = await client
      .from('member_topups')
      .update({ midtrans_order_id: `TU-${created.id}` })
      .eq('id', created.id);
    if (orderError) throw orderError;

    return json({ ok: true, topup, snap }, 200, headers);
  } catch (err) {
    return errorResponse(err, request);
  }
}
