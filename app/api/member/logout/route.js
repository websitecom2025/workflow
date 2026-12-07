// POST /api/member/logout
// Idempoten: selalu {ok:true}. Token yang hilang / sudah dicabut bukan error.
// Kegagalan DB dicatat di log server, bukan dikembalikan ke aplikasi.

import { parseBearer, revokeSession } from '../../../../lib/member/session.mjs';
import { json, preflight } from '../../../../lib/member/http.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request) {
  return preflight(request);
}

export async function POST(request) {
  const token = parseBearer(request.headers.get('authorization'));

  if (token) {
    try {
      await revokeSession(token);
    } catch (err) {
      console.warn('[member-api] logout gagal mencabut sesi:', err?.message || err);
    }
  }

  return json({ ok: true }, 200);
}
