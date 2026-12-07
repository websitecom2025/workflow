// POST /api/member/quote
// Body: { cart: [{ productId, qty, addonIds[] }] }
// Harga, promo, dan poin dihitung di server dari products_store,
// product_addons, dan fnb_discounts — bukan dari angka kiriman klien.

import { adminClient } from '../../../../lib/member/db.mjs';
import { requireMember } from '../../../../lib/member/session.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../lib/member/http.mjs';
import { resolveCart, buildQuote } from '../../../../lib/member/pricing.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_CART_LINES = 50;

export async function OPTIONS(request) {
  return preflight(request);
}

export async function POST(request) {
  try {
    const { member } = await requireMember(request);
    const headers = cors(request);

    let body;
    try {
      body = await request.json();
    } catch {
      return fail('INVALID_JSON', 'Permintaan tidak bisa dibaca.', 400, headers);
    }

    const cart = body?.cart;

    if (!Array.isArray(cart)) {
      return fail('INVALID_CART', 'Keranjang tidak valid.', 400, headers);
    }
    if (cart.length > MAX_CART_LINES) {
      return fail('CART_TOO_LARGE', `Maksimal ${MAX_CART_LINES} baris per pesanan.`, 400, headers);
    }

    const slug = member.business_slug;
    const client = adminClient();
    const now = new Date();

    if (cart.length === 0) {
      return json(
        { ok: true, lines: [], subtotal: 0, itemDiscountTotal: 0, globalDiscount: 0, discountTotal: 0, total: 0, promoLogs: [], starsEarned: 0 },
        200,
        headers
      );
    }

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

    let resolved;
    try {
      resolved = resolveCart({ cart, products, addons });
    } catch (err) {
      if (err?.message === 'UNKNOWN_PRODUCT') {
        return fail('UNKNOWN_PRODUCT', 'Ada menu yang sudah tidak tersedia. Muat ulang daftar menu.', 400, headers);
      }
      if (err?.message === 'UNKNOWN_ADDON') {
        return fail('UNKNOWN_ADDON', 'Ada tambahan yang sudah tidak tersedia. Muat ulang daftar menu.', 400, headers);
      }
      throw err;
    }

    const quote = buildQuote({ cart: resolved, promos: promos || [], now });

    return json(
      {
        ok: true,
        lines: quote.lines,
        subtotal: quote.subtotal,
        itemDiscountTotal: quote.itemDiscountTotal,
        globalDiscount: quote.globalDiscount,
        discountTotal: quote.discountTotal,
        total: quote.total,
        promoLogs: quote.promoLogs,
        starsEarned: quote.starsEarned,
      },
      200,
      headers
    );
  } catch (err) {
    return errorResponse(err, request);
  }
}
