import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizePhone, isValidPhone, formatPhoneId } from '../phone.mjs';
import { signToken, verifyToken, hashToken } from '../token.mjs';
import { generateOtp, hashOtp, safeEqual } from '../otp.mjs';
import { levelForStars, nextLevelForStars, LEVELS } from '../levels.mjs';

test('normalizePhone menyatukan tiga format Indonesia', () => {
  assert.equal(normalizePhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizePhone('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizePhone('81234567890'), '6281234567890');
  assert.equal(normalizePhone('62081234567890'), '6281234567890');
});

test('normalizePhone menolak nomor tidak masuk akal', () => {
  assert.throws(() => normalizePhone('12345'), /INVALID_PHONE/);
  assert.throws(() => normalizePhone(''), /INVALID_PHONE/);
  assert.throws(() => normalizePhone('628123456789012345'), /INVALID_PHONE/);
  assert.equal(isValidPhone('08123456789'), true);
  assert.equal(isValidPhone('abc'), false);
});

test('formatPhoneId mengembalikan bentuk lokal yang dibaca manusia', () => {
  assert.equal(formatPhoneId('6281234567890'), '0812-3456-7890');
});

test('token bertanda tangan tidak bisa dipalsukan', () => {
  const t = signToken({ sub: 'u1', mid: 'MBR-1', slug: 'ambercoffe', sid: 's1' }, 'rahasia', 60);
  const ok = verifyToken(t, 'rahasia');
  assert.equal(ok.mid, 'MBR-1');
  assert.equal(ok.slug, 'ambercoffe');
  assert.equal(verifyToken(t, 'salah'), null);
});

test('payload yang diubah membatalkan signature', () => {
  const t = signToken({ sub: 'u1', mid: 'MBR-1', slug: 'ambercoffe', sid: 's1' }, 'rahasia', 60);
  const [data, sig] = t.split('.');
  const body = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  const tampered = Buffer.from(JSON.stringify({ ...body, mid: 'MBR-9' })).toString('base64url');
  assert.equal(verifyToken(`${tampered}.${sig}`, 'rahasia'), null);
  assert.equal(verifyToken('bukan.token.valid', 'rahasia'), null);
  assert.equal(verifyToken('', 'rahasia'), null);
});

test('token kedaluwarsa ditolak', () => {
  const t = signToken({ sub: 'u1', mid: 'M', slug: 's', sid: 'x' }, 'k', -1);
  assert.equal(verifyToken(t, 'k'), null);
});

test('hashToken stabil dan berbeda antar token', () => {
  assert.equal(hashToken('abc'), hashToken('abc'));
  assert.notEqual(hashToken('abc'), hashToken('abd'));
  assert.match(hashToken('abc'), /^[a-f0-9]{64}$/);
});

test('otp 6 digit dan hash hanya cocok untuk kode yang sama', () => {
  const code = generateOtp();
  assert.match(code, /^\d{6}$/);

  const other = code === '000000' ? '111111' : '000000';
  assert.ok(safeEqual(hashOtp(code, 'pepper'), hashOtp(code, 'pepper')));
  assert.equal(safeEqual(hashOtp(code, 'pepper'), hashOtp(other, 'pepper')), false);
  assert.equal(safeEqual(hashOtp(code, 'pepper'), hashOtp(code, 'pepper-lain')), false);
  assert.throws(() => hashOtp(code, ''), /MISSING_PEPPER/);
});

test('safeEqual tidak melempar untuk panjang berbeda', () => {
  assert.equal(safeEqual('abc', 'abcd'), false);
  assert.equal(safeEqual(null, 'abc'), false);
});

test('level mengikuti ambang 0/500/1500', () => {
  assert.deepEqual(LEVELS.map((l) => l.min), [0, 500, 1500]);
  assert.equal(levelForStars(0), 'Green');
  assert.equal(levelForStars(499), 'Green');
  assert.equal(levelForStars(500), 'Gold');
  assert.equal(levelForStars(1499), 'Gold');
  assert.equal(levelForStars(1500), 'Platinum');
  assert.equal(levelForStars('1200'), 'Gold');
  assert.equal(levelForStars(null), 'Green');
});

test('nextLevelForStars memberi target berikutnya', () => {
  assert.deepEqual(nextLevelForStars(0), { name: 'Gold', min: 500 });
  assert.deepEqual(nextLevelForStars(600), { name: 'Platinum', min: 1500 });
  assert.equal(nextLevelForStars(1500), null);
  assert.equal(nextLevelForStars(99999), null);
});
