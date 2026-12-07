// POST /api/member/topup/:id/proof
// Body: { proofUrl }
// Aplikasi mengunggah bukti transfer ke storage lebih dulu, lalu mengirim
// URL-nya. Server hanya menerima URL http(s) dan hanya untuk top up PENDING
// milik member yang login.

import { adminClient } from '../../../../../../lib/member/db.mjs';
import { requireMember } from '../../../../../../lib/member/session.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../../../lib/member/http.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_URL_LENGTH = 600;

export async function OPTIONS(request) {
  return preflight(request);
}

export async function POST(request, { params }) {
  try {
    const { member } = await requireMember(request);
    const headers = cors(request);
    const id = String(params?.id || '').trim();

    if (!UUID_PATTERN.test(id)) return fail('TOPUP_NOT_FOUND', 'Top up tidak ditemukan.', 404, headers);

    let body;
    try {
      body = await request.json();
    } catch {
      return fail('INVALID_JSON', 'Permintaan tidak bisa dibaca.', 400, headers);
    }

    const proofUrl = String(body?.proofUrl || '').trim();
    if (!/^https?:\/\/\S+$/i.test(proofUrl) || proofUrl.length > MAX_URL_LENGTH) {
      return fail('INVALID_PROOF_URL', 'Tautan bukti transfer tidak valid.', 400, headers);
    }

    const client = adminClient();
    const { data: topup, error } = await client
      .from('member_topups')
      .select('id, status')
      .eq('business_slug', member.business_slug)
      .eq('member_uuid', member.id)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!topup) return fail('TOPUP_NOT_FOUND', 'Top up tidak ditemukan.', 404, headers);
    if (topup.status !== 'PENDING') {
      return fail('TOPUP_NOT_PENDING', 'Top up ini sudah diproses. Bukti tidak bisa diubah.', 409, headers);
    }

    const { error: updateError } = await client
      .from('member_topups')
      .update({ proof_url: proofUrl })
      .eq('id', id)
      .eq('business_slug', member.business_slug)
      .eq('status', 'PENDING');
    if (updateError) throw updateError;

    return json({ ok: true }, 200, headers);
  } catch (err) {
    return errorResponse(err, request);
  }
}
