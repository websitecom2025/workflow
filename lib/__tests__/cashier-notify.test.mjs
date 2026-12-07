// lib/__tests__/cashier-notify.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { describeIncoming, shouldVibrate } from '../cashier-notify.mjs';

test('order member menampilkan nama dan badge', () => {
  const d = describeIncoming({ customer_name: 'Uji [MBR]', member_id: 'MBR-1212-0001', service_name: '[PRODUK] Kopi (Dine In Meja 7)' });
  assert.equal(d.name, 'Uji');
  assert.equal(d.memberLabel, 'MBR-1212-0001');
  assert.equal(d.isMember, true);
  assert.match(d.detail, /Kopi/);
});

test('non-member tanpa member_id', () => {
  const d = describeIncoming({ customer_name: 'Walk In', service_name: '[PRODUK] Kopi' });
  assert.equal(d.isMember, false);
  assert.equal(d.memberLabel, '');
  assert.equal(d.name, 'Walk In');
});

test('getar hanya bila api tersedia', () => {
  assert.equal(shouldVibrate({ vibrate: () => true }), true);
  assert.equal(shouldVibrate({}), false);
  assert.equal(shouldVibrate(undefined), false);
});
