// Sesi member: token HMAC bertanda tangan + baris member_sessions yang bisa
// dicabut. Verifikasi token murni (tanpa DB) untuk menolak token palsu, lalu
// satu query memastikan sesi masih hidup dan member masih aktif.

import crypto from 'node:crypto';
import { adminClient } from './db.mjs';
import { signToken, verifyToken, hashToken, buildSessionPayload } from './token.mjs';

export { buildSessionPayload };

export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

const MEMBER_FIELDS = 'id, business_slug, member_id, name, phone, email, balance, stars, expiry_date, status';

export class AuthError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'AuthError';
    this.code = code;
    this.status = 401;
  }
}

export class SessionConfigError extends Error {
  constructor(message) {
    super(message || 'MEMBER_SESSION_SECRET belum diisi');
    this.name = 'SessionConfigError';
    this.code = 'SERVER_NOT_CONFIGURED';
    this.status = 503;
  }
}

export function parseBearer(header) {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(String(header).trim());
  return match ? match[1] : null;
}

export function sessionSecret() {
  const secret = process.env.MEMBER_SESSION_SECRET;
  if (!secret) throw new SessionConfigError();
  return secret;
}

export async function createSession(member, slug) {
  const secret = sessionSecret();
  const client = adminClient();

  const sessionId = crypto.randomUUID();
  const token = signToken(buildSessionPayload(member, slug, sessionId), secret, SESSION_TTL_SECONDS);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const { error } = await client.from('member_sessions').insert({
    id: sessionId,
    business_slug: slug,
    member_uuid: member.id,
    token_hash: hashToken(token),
    expires_at: expiresAt,
  });
  if (error) throw error;

  return { token, sessionId, expiresAt };
}

export async function revokeSession(token) {
  if (!token) return false;

  const client = adminClient();
  const { error } = await client
    .from('member_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('token_hash', hashToken(token))
    .is('revoked_at', null);
  if (error) throw error;

  return true;
}

export async function requireMember(req) {
  const token = parseBearer(req?.headers?.get?.('authorization'));
  if (!token) throw new AuthError('UNAUTHORIZED', 'Sesi tidak ditemukan. Masuk ulang.');

  const payload = verifyToken(token, sessionSecret());
  if (!payload || !payload.sid || !payload.sub || !payload.slug) {
    throw new AuthError('UNAUTHORIZED', 'Sesi tidak valid. Masuk ulang.');
  }

  const client = adminClient();
  const { data: session, error: sessionError } = await client
    .from('member_sessions')
    .select('id, business_slug, member_uuid, token_hash, expires_at, revoked_at')
    .eq('id', payload.sid)
    .maybeSingle();
  if (sessionError) throw sessionError;

  if (!session || session.revoked_at) {
    throw new AuthError('SESSION_REVOKED', 'Sesi sudah berakhir. Masuk ulang.');
  }
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    throw new AuthError('SESSION_REVOKED', 'Sesi kedaluwarsa. Masuk ulang.');
  }
  if (session.token_hash !== hashToken(token) || session.business_slug !== payload.slug) {
    throw new AuthError('SESSION_REVOKED', 'Sesi tidak cocok. Masuk ulang.');
  }

  const { data: member, error: memberError } = await client
    .from('studio_members')
    .select(MEMBER_FIELDS)
    .eq('id', payload.sub)
    .eq('business_slug', payload.slug)
    .maybeSingle();
  if (memberError) throw memberError;
  if (!member || (member.status && member.status !== 'ACTIVE')) {
    throw new AuthError('SESSION_REVOKED', 'Akun member tidak aktif.');
  }

  // Jejak pemakaian sesi; kegagalan update tidak boleh menggagalkan permintaan.
  client
    .from('member_sessions')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('id', session.id)
    .then(() => {}, () => {});

  return { member, session };
}
