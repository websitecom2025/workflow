// lib/member/__tests__/order.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOrderRows } from '../order-rows.mjs';

const quote = { total: 40000, discountTotal: 4000, starsEarned: 4,
  lines: [{ productId: 'kopi', name: 'Kopi', qty: 2, price: 20000, addonPrice: 0, addonNames: 'Oat Milk', lineTotal: 40000, lineDiscount: 4000 }] };

test('service_name kompatibel dengan parser kasir', () => {
  const rows = buildOrderRows({ slug: 'ambercoffe', member: { member_id: 'MBR-1', name: 'Uji', phone: '62812' },
    quote, form: { type: 'DINE_IN', table: '7', notes: 'less sugar' }, payment: 'BALANCE', groupInvoiceId: 'GRP-1', date: '2026-12-07', time: '10:00' });
  assert.equal(rows[0].service_name, '[PRODUK] 2x Kopi + Oat Milk (Dine In Meja 7) [Catatan: less sugar]');
  assert.equal(rows[0].member_id, 'MBR-1');
  assert.equal(rows[0].total_price, 36000);
  assert.equal(rows[0].discount_total, 4000);
  assert.equal(rows[0].payment_method, 'SALDO MEMBER');
});

test('take away tanpa catatan tidak menyisakan spasi ganda', () => {
  const rows = buildOrderRows({ slug: 'ambercoffe', member: { member_id: 'M', name: 'A', phone: '6281' },
    quote, form: { type: 'TAKE_AWAY' }, payment: 'CASH', groupInvoiceId: 'G', date: '2026-12-07', time: '10:00' });
  assert.equal(rows[0].service_name, '[PRODUK] 2x Kopi + Oat Milk (Take Away)');
});