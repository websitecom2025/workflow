import test from 'node:test';
import assert from 'node:assert/strict';
import { isPromoActiveNow, computeCartPromos } from '../promo-engine.mjs';
import { buildQuote } from '../member/pricing.mjs';

const cart = [
  { cartId: 'a', productId: 'kopi', name: 'Kopi', price: 20000, qty: 2, addonPrice: 0 },
  { cartId: 'b', productId: 'roti', name: 'Roti', price: 15000, qty: 1, addonPrice: 5000 },
];

test('promo persen hanya kena produk yang dipilih', () => {
  const rules = [{ name: 'Diskon Kopi', discount_type: 'PERCENTAGE', is_active: true,
    schedule: { type: 'ALWAYS' }, rule_data: { product_ids: ['kopi'], discount_pct: 10 } }];
  const r = computeCartPromos(cart, rules, new Date('2026-12-07T10:00:00'));
  assert.equal(r.itemDiscounts.a, 4000);
  assert.equal(r.itemDiscounts.b, undefined);
});

test('promo kedaluwarsa tidak dipakai', () => {
  const rule = { name: 'Lebaran', discount_type: 'PERCENTAGE', is_active: true,
    schedule: { type: 'DATE_RANGE', start_date: '2026-01-01', end_date: '2026-01-31' },
    rule_data: { product_ids: ['kopi'], discount_pct: 50 } };
  assert.equal(isPromoActiveNow(rule, new Date('2026-12-07T10:00:00')), false);
  assert.equal(isPromoActiveNow(rule, new Date('2026-01-15T10:00:00')), true);
});

test('promo di luar jam tidak dipakai', () => {
  const rule = { name: 'Happy Hour', discount_type: 'PERCENTAGE', is_active: true,
    schedule: { type: 'ALWAYS', start_time: '15:00', end_time: '17:00', days: [1,2,3,4,5] },
    rule_data: { product_ids: ['kopi'], discount_pct: 10 } };
  assert.equal(isPromoActiveNow(rule, new Date('2026-12-07T10:00:00')), false);
  assert.equal(isPromoActiveNow(rule, new Date('2026-12-07T16:00:00')), true);
});

test('quote menjumlah addon dan menghitung poin 10rb', () => {
  const q = buildQuote({ products: [], addons: [], promos: [], cart, now: new Date('2026-12-07T10:00:00') });
  assert.equal(q.subtotal, 60000);
  assert.equal(q.total, 60000);
  assert.equal(q.starsEarned, 6);
});

test('diskon global tidak membuat total negatif', () => {
  const rules = [{ name: 'Gede', discount_type: 'VOLUME_THRESHOLD', is_active: true,
    schedule: { type: 'ALWAYS' }, rule_data: { min_amount: 10000, discount_amount: 999999 } }];
  const q = buildQuote({ products: [], addons: [], promos: rules, cart, now: new Date('2026-12-07T10:00:00') });
  assert.equal(q.total, 0);
  assert.equal(q.starsEarned, 0);
  assert.equal(q.discountTotal, q.subtotal);
});

test('promo nonaktif dilewati walau jadwalnya aktif', () => {
  const rules = [{ name: 'Mati', discount_type: 'PERCENTAGE', is_active: false,
    schedule: { type: 'ALWAYS' }, rule_data: { product_ids: ['kopi'], discount_pct: 50 } }];
  const r = computeCartPromos(cart, rules, new Date('2026-12-07T10:00:00'));
  assert.deepEqual(r.itemDiscounts, {});
  assert.equal(r.globalDiscount, 0);
  assert.equal(r.promoLogs.length, 0);
});

test('promo hanya berlaku pada hari yang dipilih', () => {
  // 2026-12-07 adalah Senin (getDay() = 1).
  const rule = { name: 'Senin', discount_type: 'PERCENTAGE', is_active: true,
    schedule: { type: 'ALWAYS', days: [1] }, rule_data: { product_ids: ['kopi'], discount_pct: 10 } };
  assert.equal(isPromoActiveNow(rule, new Date('2026-12-07T10:00:00')), true);
  assert.equal(isPromoActiveNow(rule, new Date('2026-12-08T10:00:00')), false);
});

test('cross-sell memotong item target hanya bila pemicu ada', () => {
  const rule = { name: 'Kopi + Roti', discount_type: 'CROSS_SELL', is_active: true,
    schedule: { type: 'ALWAYS' },
    rule_data: { trigger_product_ids: ['kopi'], target_product_ids: ['roti'], target_discount_pct: 20 } };
  const withTrigger = computeCartPromos(cart, [rule], new Date('2026-12-07T10:00:00'));
  assert.equal(withTrigger.itemDiscounts.b, 3000);

  const withoutTrigger = computeCartPromos(cart.slice(1), [rule], new Date('2026-12-07T10:00:00'));
  assert.deepEqual(withoutTrigger.itemDiscounts, {});
});
