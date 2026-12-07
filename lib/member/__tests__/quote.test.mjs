import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCart, buildQuote, promoLabel } from '../pricing.mjs';

const products = [{ id: 'kopi', name: 'Kopi', price: 20000, base_price: 25000 }];
const addons = [{ id: 'oat', name: 'Oat Milk', price: 5000, is_active: true }];

test('harga diambil dari database, bukan dari klien', () => {
  const lines = resolveCart({ cart: [{ productId: 'kopi', qty: 2, addonIds: ['oat'], price: 1 }], products, addons });
  assert.equal(lines[0].price, 20000);
  assert.equal(lines[0].addonPrice, 5000);
  assert.equal(lines[0].qty, 2);
  assert.equal(lines[0].name, 'Kopi');
  assert.equal(lines[0].addonNames, 'Oat Milk');
});

test('produk atau addon tak dikenal ditolak', () => {
  assert.throws(() => resolveCart({ cart: [{ productId: 'x', qty: 1 }], products, addons }), /UNKNOWN_PRODUCT/);
  assert.throws(() => resolveCart({ cart: [{ productId: 'kopi', qty: 1, addonIds: ['z'] }], products, addons }), /UNKNOWN_ADDON/);
});

test('addon non-aktif dianggap tidak dikenal', () => {
  const inactive = [{ id: 'oat', name: 'Oat Milk', price: 5000, is_active: false }];
  assert.throws(() => resolveCart({ cart: [{ productId: 'kopi', qty: 1, addonIds: ['oat'] }], products, addons: inactive }), /UNKNOWN_ADDON/);
});

test('qty dijepit ke 1..99', () => {
  const lines = resolveCart({ cart: [{ productId: 'kopi', qty: 500 }, { productId: 'kopi', qty: 0 }], products, addons });
  assert.equal(lines[0].qty, 99);
  assert.equal(lines[1].qty, 1);
});

test('quote menjumlahkan baris dan poin', () => {
  const lines = resolveCart({ cart: [{ productId: 'kopi', qty: 2, addonIds: ['oat'] }], products, addons });
  const quote = buildQuote({ cart: lines, promos: [], now: new Date('2026-12-07T10:00:00Z') });
  assert.equal(quote.subtotal, 50000);
  assert.equal(quote.total, 50000);
  assert.equal(quote.starsEarned, 5);
});

test('promo persentase memotong dari harga database', () => {
  const lines = resolveCart({ cart: [{ productId: 'kopi', qty: 1 }], products, addons });
  const promos = [
    {
      id: 'p1',
      name: 'Kopi Senja',
      discount_type: 'PERCENTAGE',
      rule_data: { product_ids: ['kopi'], discount_pct: 10 },
      schedule: { type: 'ALWAYS' },
      is_active: true,
    },
  ];
  const quote = buildQuote({ cart: lines, promos, now: new Date('2026-12-07T10:00:00Z') });
  assert.equal(quote.discountTotal, 2000);
  assert.equal(quote.total, 18000);
});

test('label promo memakai aturan nyata', () => {
  assert.equal(promoLabel({ discount_type: 'PERCENTAGE', rule_data: { discount_pct: 15 } }), 'Diskon 15%');
  assert.equal(promoLabel({ discount_type: 'VOLUME_THRESHOLD', rule_data: { discount_amount: 10000 } }), 'Potongan Rp10.000');
  assert.equal(promoLabel({ discount_type: 'BUY_X_GET_Y', rule_data: { buy_qty: 2, get_qty: 1 } }), 'Beli 2 gratis 1');
  assert.equal(promoLabel({ discount_type: 'CROSS_SELL', rule_data: { target_discount_pct: 20 } }), 'Diskon 20% item pilihan');
});
