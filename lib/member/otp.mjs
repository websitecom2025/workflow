// OTP 6 digit: dibuat dengan crypto.randomInt, disimpan sebagai HMAC + pepper.
// Kode asli tidak pernah disimpan di database maupun dikembalikan ke klien.

import crypto from 'node:crypto';

export function generateOtp() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashOtp(code, pepper) {
  if (!pepper) throw new Error('MISSING_PEPPER');
  return crypto.createHmac('sha256', pepper).update(String(code)).digest('hex');
}

export function safeEqual(a, b) {
  const ba = Buffer.from(String(a ?? ''));
  const bb = Buffer.from(String(b ?? ''));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}
