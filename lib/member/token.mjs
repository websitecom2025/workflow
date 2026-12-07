// Token sesi member: base64url(payload) + "." + base64url(HMAC-SHA256).
// Tanpa dependensi (node:crypto), bisa dicabut lewat member_sessions.revoked_at.

import crypto from 'node:crypto';

const nowSeconds = () => Math.floor(Date.now() / 1000);

function hmac(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest();
}

export function signToken(payload, secret, ttlSeconds) {
  if (!secret) throw new Error('MISSING_SECRET');
  const body = { ...payload, exp: nowSeconds() + Number(ttlSeconds) };
  const data = Buffer.from(JSON.stringify(body)).toString('base64url');
  const sig = hmac(data, secret).toString('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token, secret) {
  if (!token || !secret) return null;

  const parts = String(token).split('.');
  if (parts.length !== 2) return null;

  const [data, sig] = parts;
  const expected = hmac(data, secret);
  const given = Buffer.from(sig, 'base64url');

  if (given.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(given, expected)) return null;

  let body;
  try {
    body = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (!body || typeof body.exp !== 'number') return null;
  if (body.exp < nowSeconds()) return null;

  return body;
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function buildSessionPayload(member, slug, sessionId) {
  return { sub: member.id, mid: member.member_id, slug, sid: sessionId };
}
