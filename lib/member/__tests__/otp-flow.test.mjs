import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decideChannel,
  isWithinRateLimit,
  retryAfterSeconds,
  otpErrorCode,
  maskEmail,
  maskPhone,
  OTP_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
} from '../otp-policy.mjs';

test('kanal OTP memilih email lalu whatsapp', () => {
  assert.equal(decideChannel({ smtp_email: 'a@b.c', smtp_password: 'x', fonnte_token: '' }), 'EMAIL');
  assert.equal(decideChannel({ smtp_email: '', smtp_password: '', fonnte_token: 't' }), 'WHATSAPP');
  assert.equal(decideChannel({}), null);
});

test('SMTP tanpa password tidak dianggap siap', () => {
  assert.equal(decideChannel({ smtp_email: 'a@b.c', smtp_password: '   ', fonnte_token: '' }), null);
});

test('rate limit 3 per jam dan jeda 60 detik', () => {
  const now = new Date('2026-12-07T10:00:00Z');
  assert.equal(isWithinRateLimit([], now), true);
  assert.equal(isWithinRateLimit([new Date(now - 30_000)], now), false);
  const three = [new Date(now - 3600_000 + 1000), new Date(now - 600_000), new Date(now - 120_000)];
  assert.equal(isWithinRateLimit(three, now), false);
});

test('rate limit IP memakai kuota sendiri', () => {
  const now = new Date('2026-12-07T10:00:00Z');
  const ten = Array.from({ length: 10 }, (_, i) => new Date(now - (i + 1) * 120_000));
  assert.equal(isWithinRateLimit(ten, now, { maxPerHour: 10, minGapSeconds: 0 }), false);
  assert.equal(isWithinRateLimit(ten.slice(0, 9), now, { maxPerHour: 10, minGapSeconds: 0 }), true);
});

test('retryAfterSeconds menghitung sisa jeda', () => {
  const now = new Date('2026-12-07T10:00:00Z');
  assert.equal(retryAfterSeconds([], now), 0);
  assert.equal(retryAfterSeconds([new Date(now - 20_000)], now), 40);
});

test('pemetaan error OTP', () => {
  assert.equal(otpErrorCode({ attempts: OTP_MAX_ATTEMPTS }), 'OTP_ATTEMPTS_EXCEEDED');
  assert.equal(otpErrorCode({ attempts: 0, expires_at: new Date(Date.now() - 1000) }), 'OTP_EXPIRED');
  assert.equal(otpErrorCode({ attempts: 0, expires_at: new Date(Date.now() + 60_000) }), null);
  assert.equal(otpErrorCode(null), 'OTP_INVALID');
});

test('kode OTP berlaku 5 menit', () => {
  assert.equal(OTP_TTL_SECONDS, 300);
});

test('penyamaran email dan nomor tidak membocorkan nilai penuh', () => {
  assert.equal(maskEmail('uji@example.com'), 'u**@example.com');
  assert.equal(maskEmail('budi.santoso@mail.com'), 'b***********@mail.com');
  assert.equal(maskPhone('6281234567890'), '0812******90');
  assert.equal(maskPhone(''), '');
});
