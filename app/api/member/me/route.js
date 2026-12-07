// GET /api/member/me
// Snapshot member + promo aktif + top up yang menunggu verifikasi.
// Aplikasi memakai endpoint ini saat resume; tidak ada angka yang dihitung klien.

import { adminClient } from '../../../../lib/member/db.mjs';
import { requireMember } from '../../../../lib/member/session.mjs';
import { json, cors, preflight, errorResponse } from '../../../../lib/member/http.mjs';
import { isPromoActiveNow } from '../../../../lib/promo-engine.mjs';
import { promoLabel, promoEndsAt } from '../../../../lib/member/pricing.mjs';
import { memberView } from '../../../../lib/member/view.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request) {
  return preflight(request);
}

export async function GET(request) {
  try {
    const { member } = await requireMember(request);
    const headers = cors(request);
    const client = adminClient();
    const now = new Date();

    const [{ data: rules, error: rulesError }, { data: topups, error: topupsError }] = await Promise.all([
      client
        .from('fnb_discounts')
        .select('id, name, discount_type, rule_data, schedule, is_active')
        .eq('business_slug', member.business_slug)
        .eq('is_active', true),
      client
        .from('member_topups')
        .select('id, amount, method, status, created_at')
        .eq('business_slug', member.business_slug)
        .eq('member_uuid', member.id)
        .eq('status', 'PENDING')
        .order('created_at', { ascending: false })
        .limit(5),
    ]);
    if (rulesError) throw rulesError;
    if (topupsError) throw topupsError;

    const promos = (Array.isArray(rules) ? rules : [])
      .filter((rule) => isPromoActiveNow(rule, now))
      .map((rule) => ({
        id: rule.id,
        name: rule.name,
        label: promoLabel(rule),
        endsAt: promoEndsAt(rule),
      }));

    return json(
      {
        ok: true,
        member: memberView(member),
        promos,
        topupPending: (topups || []).map((row) => ({
          id: row.id,
          amount: Number(row.amount) || 0,
          method: row.method,
          status: row.status,
          created_at: row.created_at,
        })),
        serverTime: now.toISOString(),
      },
      200,
      headers
    );
  } catch (err) {
    return errorResponse(err, request);
  }
}
