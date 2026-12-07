// POST /api/midtrans/webhook
// Notifikasi Snap. Signature wajib cocok; kredit saldo hanya lewat
// member_topup_credit yang idempoten terhadap topup yang sama.

import { adminClient } from '../../../../lib/member/db.mjs';
import { json, fail } from '../../../../lib/member/http.mjs';
import { topupStatusFor, verifyMidtransSignature } from '../../../../lib/member/topup-rules.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail('INVALID_JSON', 'Notifikasi tidak bisa dibaca.', 400);
  }

  const orderId = String(body?.order_id || '').trim();
  if (!orderId) return fail('INVALID_NOTIFICATION', 'order_id tidak ada.', 400);

  try {
    const client = adminClient();

    const { data: topup, error: topupError } = await client
      .from('member_topups')
      .select('id, business_slug, status, amount, midtrans_order_id')
      .eq('midtrans_order_id', orderId)
      .maybeSingle();
    if (topupError) throw topupError;

    // Notifikasi untuk order lain (mis. transaksi kasir) bukan urusan endpoint ini.
    if (!topup) return json({ ok: true, ignored: 'UNKNOWN_ORDER' }, 200);

    const { data: settings, error: settingsError } = await client
      .from('studio_settings')
      .select('midtrans_server_key')
      .eq('business_slug', topup.business_slug)
      .maybeSingle();
    if (settingsError) throw settingsError;

    if (!verifyMidtransSignature(body, settings?.midtrans_server_key)) {
      return fail('INVALID_SIGNATURE', 'Signature notifikasi tidak cocok.', 401);
    }

    const target = topupStatusFor(body?.transaction_status, body?.fraud_status);
    if (!target) {
      // pending / status lain: tidak ada perubahan.
      return json({ ok: true, status: topup.status }, 200);
    }

    if (target === 'PAID') {
      const { error: creditError } = await client.rpc('member_topup_credit', { p_topup_id: topup.id });
      if (creditError) throw creditError;
      return json({ ok: true, status: 'PAID' }, 200);
    }

    const { error: updateError } = await client
      .from('member_topups')
      .update({ status: target, notes: `Midtrans: ${body?.transaction_status || '-'}` })
      .eq('id', topup.id)
      .eq('status', 'PENDING');
    if (updateError) throw updateError;

    return json({ ok: true, status: target }, 200);
  } catch (err) {
    console.error('[midtrans-webhook]', err?.code || err?.name || 'ERROR', err?.message || err);
    // Status 5xx membuat Midtrans mengirim ulang; operasi kredit idempoten.
    return fail('WEBHOOK_FAILED', 'Notifikasi gagal diproses.', 500);
  }
}
