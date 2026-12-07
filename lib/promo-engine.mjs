// Engine promo FnB bersama: dipakai halaman customer, kasir, dan API member.
// Tidak ada React / "use client" di sini supaya bisa diuji `node --test`
// dan dijalankan di server tanpa DOM.
//
// Aturan yang dipertahankan dari implementasi lama:
// - PERCENTAGE: potongan per item yang productId-nya terdaftar.
// - BUY_X_GET_Y: tiap `buy_qty` item "buy" membuka `get_qty` item "get".
// - VOLUME_THRESHOLD: potongan global bila subtotal mencapai `min_amount`.
// - CROSS_SELL: item target dipotong bila ada item pemicu di cart.
// Perbedaan satu-satunya: promo yang jadwalnya tidak aktif tidak pernah dipakai.

function localDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function localTimeString(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// `schedule.type === 'DATE_RANGE'` memakai tanggal lokal (YYYY-MM-DD, inklusif).
// `start_time`/`end_time` memakai jam lokal (HH:MM, inklusif). `days` 0 = Minggu.
export function isPromoActiveNow(rule, now = new Date()) {
  if (!rule) return false;

  const schedule = rule.schedule || {};

  if (schedule.type === 'DATE_RANGE') {
    const today = localDateString(now);
    if (schedule.start_date && today < schedule.start_date) return false;
    if (schedule.end_date && today > schedule.end_date) return false;
  }

  if (schedule.start_time && schedule.end_time) {
    const clock = localTimeString(now);
    if (clock < schedule.start_time || clock > schedule.end_time) return false;
  }

  if (schedule.days && Array.isArray(schedule.days) && !schedule.days.includes(now.getDay())) {
    return false;
  }

  return true;
}

export function computeCartPromos(cart, activePromoRules, now = new Date()) {
  const items = Array.isArray(cart) ? cart : [];
  const rules = (Array.isArray(activePromoRules) ? activePromoRules : [])
    .filter((rule) => rule && rule.is_active !== false && isPromoActiveNow(rule, now));

  let globalDiscount = 0;
  const itemDiscounts = {}; // cartId => discountAmount
  const promoLogs = [];

  for (const rule of rules) {
    const rd = rule.rule_data || {};

    if (rule.discount_type === 'PERCENTAGE') {
      for (const item of items) {
        if ((rd.product_ids || []).includes(item.productId)) {
          const disc = Math.round((item.price * (rd.discount_pct || 0)) / 100) * (item.qty || 1);
          itemDiscounts[item.cartId] = (itemDiscounts[item.cartId] || 0) + disc;
          promoLogs.push({ rule: rule.name, type: 'PERCENTAGE', itemName: item.name, discount: disc });
        }
      }
    }

    if (rule.discount_type === 'BUY_X_GET_Y') {
      const buyIds = rd.buy_product_ids || [];
      const getIds = rd.get_product_ids || [];
      const buyQty = rd.buy_qty || 2;
      const getQty = rd.get_qty || 1;
      const getDiscPct = rd.get_discount_pct != null ? rd.get_discount_pct : 100;

      const buyItems = items.filter((c) => buyIds.includes(c.productId));
      const totalBuyQty = buyItems.reduce((sum, c) => sum + (c.qty || 1), 0);
      const sets = Math.floor(totalBuyQty / buyQty);

      if (sets > 0) {
        const getItems = items.filter((c) => getIds.includes(c.productId));
        let remainingSets = sets * getQty;
        for (const item of getItems) {
          if (remainingSets <= 0) break;
          const eligibleQty = Math.min(item.qty || 1, remainingSets);
          const disc = Math.round(item.price * eligibleQty * (getDiscPct / 100));
          itemDiscounts[item.cartId] = (itemDiscounts[item.cartId] || 0) + disc;
          promoLogs.push({ rule: rule.name, type: 'BUY_X_GET_Y', itemName: item.name, discount: disc });
          remainingSets -= eligibleQty;
        }
      }
    }

    if (rule.discount_type === 'VOLUME_THRESHOLD') {
      const minAmount = rd.min_amount || 0;
      const discountAmt = rd.discount_amount || 0;
      const discountPct = rd.discount_pct || 0;
      const subTotal = items.reduce((sum, c) => sum + (c.price * (c.qty || 1)), 0);
      if (subTotal >= minAmount) {
        const disc = discountAmt > 0 ? discountAmt : Math.round(subTotal * (discountPct / 100));
        globalDiscount += disc;
        promoLogs.push({ rule: rule.name, type: 'VOLUME_THRESHOLD', discount: disc });
      }
    }

    if (rule.discount_type === 'CROSS_SELL') {
      const triggerIds = rd.trigger_product_ids || [];
      const targetIds = rd.target_product_ids || [];
      const targetDiscPct = rd.target_discount_pct || 0;
      const hasTrigger = items.some((c) => triggerIds.includes(c.productId));
      if (hasTrigger) {
        for (const item of items) {
          if (targetIds.includes(item.productId)) {
            const disc = Math.round(item.price * (item.qty || 1) * (targetDiscPct / 100));
            itemDiscounts[item.cartId] = (itemDiscounts[item.cartId] || 0) + disc;
            promoLogs.push({ rule: rule.name, type: 'CROSS_SELL', itemName: item.name, discount: disc });
          }
        }
      }
    }
  }

  return { itemDiscounts, globalDiscount, promoLogs };
}
