// GET /api/member/topup/:id
// Status top up milik member yang sedang login. Aplikasi memakainya untuk
// polling setelah transfer (10 detik sekali) sampai status berubah.

import { adminClient } from '../../../../../lib/member/db.mjs';
import { requireMember } from '../../../../../lib/member/session.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../../lib/member/http.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request) {
  return preflight(request);
}

export async function GET(request, { params }) {
  try {
    const { member } = await requireMember(request);
    const headers = cors(request);
    const id = String(params?.id || '').trim();

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return fail('TOPUP_NOT_FOUND', 'Top up tidak ditemukan.', 404, headers);
    }

    const client = adminClient();
    const { data: topup, error } = await client
      .from('member_topups')
      .select('id, amount, method, status, proof_url, notes, paid_at, created_at')
      .eq('business_slug', member.business_slug)
      .eq('member_uuid', member.id)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!topup) return fail('TOPUP_NOT_FOUND', 'Top up tidak ditemukan.', 404, headers);

    return json(
      {
        ok: true,
        topup: {
          id: topup.id,
          status: topup.status,
          amount: Number(topup.amount) || 0,
          method: topup.method,
          paidAt: topup.paid_at,
          notes: topup.notes,
          proofUrl: topup.proof_url,
          createdAt: topup.created_at,
        },
      },
      200,
      headers
    );
  } catch (err) {
    return errorResponse(err, request);
  }
}
