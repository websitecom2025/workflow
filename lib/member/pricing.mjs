// Kalkulasi quote otoritatif. Klien hanya mengirim productId + qty + addonIds;
// harga diambil dari database oleh resolveCart (Task 6), lalu buildQuote
// menjumlahkan baris, diskon promo, total, dan poin.

import { computeCartPromos } from '../promo-engine.mjs';

const STARS_PER_RUPIAH = 10000;

function toAmount(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

// Harga selalu dari database: item kiriman klien hanya boleh menyumbang
// productId, qty, dan addonIds. `price`/`name` kiriman klien diabaikan.
export function resolveCart({ cart = [], products = [], addons = [] } = {}) {
  const productMap = new Map(
    (Array.isArray(products) ? products : []).map((product) => [String(product?.id), product])
  );
  const addonMap = new Map(
    (Array.isArray(addons) ? addons : [])
      .filter((addon) => addon && addon.is_active !== false)
      .map((addon) => [String(addon.id), addon])
  );

  return (Array.isArray(cart) ? cart : []).map((item, index) => {
    const productId = item?.productId;
    const product = productMap.get(String(productId));
    if (!product) throw new Error('UNKNOWN_PRODUCT');

    const addonIds = Array.isArray(item?.addonIds) ? item.addonIds : [];
    let addonPrice = 0;
    const addonNames = [];

    for (const addonId of addonIds) {
      const addon = addonMap.get(String(addonId));
      if (!addon) throw new Error('UNKNOWN_ADDON');
      addonPrice += toAmount(addon.price);
      if (addon.name) addonNames.push(addon.name);
    }

    return {
      cartId: item?.cartId ?? `${String(productId)}_${index}`,
      productId,
      name: product.name,
      price: toAmount(product.price ?? product.base_price),
      addonPrice,
      addonNames: addonNames.join(', '),
      qty: Math.min(99, Math.max(1, Math.trunc(toAmount(item?.qty)) || 1)),
    };
  });
}

// Label promo untuk aplikasi: teks nyata dari aturan yang aktif, bukan
// angka karangan. Dipakai /api/member/me.
export function promoLabel(rule) {
  const rd = rule?.rule_data || {};
  const pct = Number(rd.discount_pct) || 0;
  const amount = Number(rd.discount_amount) || 0;

  if (rule?.discount_type === 'PERCENTAGE') return `Diskon ${pct}%`;
  if (rule?.discount_type === 'VOLUME_THRESHOLD') {
    if (amount > 0) return `Potongan Rp${amount.toLocaleString('id-ID')}`;
    return `Diskon ${pct}% min. belanja Rp${(Number(rd.min_amount) || 0).toLocaleString('id-ID')}`;
  }
  if (rule?.discount_type === 'BUY_X_GET_Y') {
    return `Beli ${Number(rd.buy_qty) || 2} gratis ${Number(rd.get_qty) || 1}`;
  }
  if (rule?.discount_type === 'CROSS_SELL') {
    return `Diskon ${Number(rd.target_discount_pct) || 0}% item pilihan`;
  }
  return rule?.name || 'Promo';
}

export function promoEndsAt(rule) {
  const schedule = rule?.schedule || {};
  return schedule.type === 'DATE_RANGE' && schedule.end_date ? schedule.end_date : null;
}

export function buildQuote({ cart = [], promos = [], now = new Date() } = {}) {
  const items = (Array.isArray(cart) ? cart : []).map((item, index) => ({
    ...item,
    cartId: item.cartId ?? `${item.productId ?? 'item'}_${index}`,
    qty: Math.min(99, Math.max(1, Math.trunc(toAmount(item.qty)) || 1)),
  }));

  const { itemDiscounts, globalDiscount, promoLogs } = computeCartPromos(items, promos, now);

  const lines = items.map((item) => {
    const unitPrice = toAmount(item.price);
    const addonPrice = toAmount(item.addonPrice);
    const lineTotal = (unitPrice + addonPrice) * item.qty;
    const lineDiscount = Math.min(lineTotal, Math.max(0, toAmount(itemDiscounts[item.cartId])));

    return {
      cartId: item.cartId,
      productId: item.productId,
      name: item.name,
      qty: item.qty,
      unitPrice,
      addonPrice,
      lineTotal,
      lineDiscount,
    };
  });

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const itemDiscountTotal = lines.reduce((sum, line) => sum + line.lineDiscount, 0);
  const appliedGlobalDiscount = Math.min(
    Math.max(0, toAmount(globalDiscount)),
    Math.max(0, subtotal - itemDiscountTotal)
  );
  const discountTotal = itemDiscountTotal + appliedGlobalDiscount;
  const total = Math.max(0, subtotal - discountTotal);

  return {
    lines,
    subtotal,
    itemDiscountTotal,
    globalDiscount: appliedGlobalDiscount,
    discountTotal,
    total,
    promoLogs,
    starsEarned: Math.floor(total / STARS_PER_RUPIAH),
  };
}
