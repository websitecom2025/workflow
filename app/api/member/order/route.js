// POST /api/member/order
// Body: { cart:[{productId,qty,addonIds[]}], form:{type:'DINE_IN'|'TAKE_AWAY', table?, notes?},
//         payment:'BALANCE'|'QRIS'|'CASH', proofUrl?}
// Returns: { groupInvoiceId, ids:[uuid], total, discountTotal, starsEarned, balanceAfter?, starsAfter? }
import { adminClient } from '../../../../lib/member/db.mjs';
import { requireMember } from '../../../../lib/member/session.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../lib/member/http.mjs';
import { buildOrderRows } from '../../../../lib/member/order-rows.mjs';
import { resolveCart, buildQuote } from '../../../../lib/member/pricing.mjs';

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

    const cart = body?.cart;
    const form = body?.form || {};
    const payment = body?.payment;
    const proofUrl = body?.proofUrl || null;

    if (!Array.isArray(cart)) {
      return fail('INVALID_CART', 'Keranjang tidak valid.', 400, headers);
    }
    if (cart.length > 50) {
      return fail('CART_TOO_LARGE', 'Maksimal 50 baris per pesanan.', 400, headers);
    }

    const slug = member.business_slug;
    const now = new Date();

    if (cart.length === 0) {
      return json({ ok: true, groupInvoiceId: null, ids: [], total: 0, discountTotal: 0, starsEarned: 0 }, 200, headers);
    }

    // Harga selalu dari database; angka kiriman klien diabaikan.
    const [{ data: products, error: productsError }, { data: addons, error: addonsError }, { data: promos, error: promosError }] =
      await Promise.all([
        client.from('products_store').select('id, name, price').eq('business_slug', slug),
        client.from('product_addons').select('id, name, price, is_active').eq('business_slug', slug),
        client
          .from('fnb_discounts')
          .select('id, name, discount_type, rule_data, schedule, is_active')
          .eq('business_slug', slug)
          .eq('is_active', true),
      ]);
    if (productsError) throw productsError;
    if (addonsError) throw addonsError;
    if (promosError) throw promosError;

    const resolved = resolveCart({ cart, products, addons });
    const quote = buildQuote({ cart: resolved, promos: promos || [], now });
    if (quote.total <= 0) {
      return fail('TOTAL_NOL', 'Total pesanan nol.', 400, headers);
    }

    const groupInvoiceId = `GRP-AMBE-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;

    const rows = buildOrderRows({ slug, member, quote, form, payment, groupInvoiceId, date: now.toISOString().split('T')[0], time: now.toTimeString().slice(0, 5) });
    const totalNet = rows.reduce((sum, row) => sum + row.total_price, 0);

    const reservationPayloads = rows.map((row) => ({
      business_slug: slug,
      member_uuid: member.id,
      member_id: row.member_id,
      service_name: row.service_name,
      total_price: row.total_price,
      original_price: row.total_price + row.discount_total,
      discount_type: null,
      discount_total: row.discount_total,
      balance_used: row.payment_method === 'SALDO MEMBER' ? row.total_price : 0,
      promo_snapshot: row.promo_snapshot,
      booking_date: now.toISOString().split('T')[0],
      booking_time: `${now.toTimeString().slice(0, 5)}:00`,
      payment_method: row.payment_method,
      proof_url: proofUrl,
    }));

    let debitDone = false;
    let balanceAfter = null;
    let starsAfter = null;

    // Bila saldo: debit sebelum insert. Bila insert gagal, saldo dikembalikan.
    if (payment === 'BALANCE') {
      const debitRef = groupInvoiceId;
      const debitAmount = totalNet;
      const { data: debitData, error: debitErr } = await client.rpc('member_pay_order', {
        p_slug: slug,
        p_member_id: member.member_id,
        p_amount: debitAmount,
        p_ref: debitRef,
      });
      if (debitErr) {
        if (String(debitErr.message || '').includes('INSUFFICIENT_BALANCE')) {
          return fail('INSUFFICIENT_BALANCE', 'Saldo tidak cukup untuk pesanan ini.', 400, headers);
        }
        throw debitErr;
      }
      debitDone = true;
      balanceAfter = Number(debitData?.balance);
      starsAfter = Number(debitData?.stars);
    }

    const { data: created, error: insertError } = await client
      .from('industrial_reservations')
      .insert(reservationPayloads)
      .select('id, created_at');

    if (insertError) {
      if (debitDone) {
        // Kembalikan saldo agar tidak terpotong tanpa pesanan.
        await client.rpc('member_balance_apply', {
          p_slug: slug,
          p_member_id: member.member_id,
          p_delta: totalNet,
          p_kind: 'ORDER_REFUND',
          p_ref: groupInvoiceId,
          p_note: 'Pembatalan pesanan: simpan pesanan gagal',
        }).then(() => {}, () => {});
      }
      throw insertError;
    }

    return json({
      groupInvoiceId,
      ids: created.map((r) => r.id),
      total: totalNet,
      discountTotal: quote.discountTotal,
      starsEarned: quote.starsEarned,
      balanceAfter,
      starsAfter,
    }, 200, headers);
  } catch (err) {
    return errorResponse(err, request);
  }
}