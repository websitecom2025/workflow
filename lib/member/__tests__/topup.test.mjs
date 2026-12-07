import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateTopupAmount,
  validateTopupMethod,
  midtransSignature,
  verifyMidtransSignature,
  topupStatusFor,
  generateClaimCode,
  resolveReward,
} from '../topup-rules.mjs';

function throwsCode(fn, code) {
  try {
    fn();
  } catch (err) {
    assert.equal(err.code, code);
    return;
  }
  assert.fail('seharusnya melempar ' + code);
}

test('nominal topup dibatasi 10rb - 5jt dan kelipatan 1000', () => {
  assert.equal(validateTopupAmount(50000), 50000);
  assert.equal(validateTopupAmount('50000'), 50000);
  throwsCode(() => validateTopupAmount(5000), 'AMOUNT_OUT_OF_RANGE');
  throwsCode(() => validateTopupAmount(5000001), 'AMOUNT_OUT_OF_RANGE');
  throwsCode(() => validateTopupAmount(50123), 'AMOUNT_NOT_ROUND');
  throwsCode(() => validateTopupAmount('abc'), 'AMOUNT_INVALID');
  throwsCode(() => validateTopupAmount(10.5), 'AMOUNT_INVALID');
});

test('metode topup hanya manual transfer atau midtrans', () => {
  assert.equal(validateTopupMethod('midtrans'), 'MIDTRANS');
  assert.equal(validateTopupMethod(' MANUAL_TRANSFER '), 'MANUAL_TRANSFER');
  throwsCode(() => validateTopupMethod('CASH'), 'METHOD_INVALID');
});

test('signature midtrans deterministik', () => {
  const a = midtransSignature({ order_id: 'T-1', status_code: '200', gross_amount: '50000.00', server_key: 'k' });
  assert.equal(a, midtransSignature({ order_id: 'T-1', status_code: '200', gross_amount: '50000.00', server_key: 'k' }));
  assert.match(a, /^[a-f0-9]{128}$/);
  assert.notEqual(a, midtransSignature({ order_id: 'T-1', status_code: '201', gross_amount: '50000.00', server_key: 'k' }));
});

test('verifikasi signature menolak nilai palsu', () => {
  const payload = { order_id: 'TU-1', status_code: '200', gross_amount: '50000.00' };
  const good = { ...payload, signature_key: midtransSignature({ ...payload, server_key: 'rahasia' }) };
  assert.equal(verifyMidtransSignature(good, 'rahasia'), true);
  assert.equal(verifyMidtransSignature(good, 'lain'), false);
  assert.equal(verifyMidtransSignature({ ...payload, signature_key: 'x' }, 'rahasia'), false);
  assert.equal(verifyMidtransSignature(good, ''), false);
});

test('status midtrans dipetakan ke status topup', () => {
  assert.equal(topupStatusFor('settlement'), 'PAID');
  assert.equal(topupStatusFor('capture'), 'PAID');
  assert.equal(topupStatusFor('capture', 'deny'), 'REJECTED');
  assert.equal(topupStatusFor('deny'), 'REJECTED');
  assert.equal(topupStatusFor('expire'), 'EXPIRED');
  assert.equal(topupStatusFor('cancel'), 'EXPIRED');
  assert.equal(topupStatusFor('pending'), null);
});

test('kode klaim berformat RW- dan tidak berulang', () => {
  const codes = new Set(Array.from({ length: 50 }, () => generateClaimCode()));
  assert.equal(codes.size, 50);
  for (const code of codes) assert.match(code, /^RW-[A-Z2-9]{6}$/);
});

test('reward hanya boleh dari katalog tenant', () => {
  const catalog = [
    { id: 1793301933499, name: 'Free minuman/makanan', points: 5 },
    { id: 'kopi-gratis', name: 'Kopi gratis', stars: 20 },
  ];
  assert.deepEqual(resolveReward(catalog, '1793301933499'), { id: '1793301933499', name: 'Free minuman/makanan', stars: 5 });
  assert.deepEqual(resolveReward(catalog, 'kopi-gratis'), { id: 'kopi-gratis', name: 'Kopi gratis', stars: 20 });
  assert.equal(resolveReward(catalog, 'tidak-ada'), null);
  assert.equal(resolveReward(catalog, ''), null);
  assert.equal(resolveReward([{ id: 'x', name: 'X', points: 0 }], 'x'), null);
  assert.equal(resolveReward(null, 'x'), null);
});
