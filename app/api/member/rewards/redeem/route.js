// POST /api/member/rewards/redeem
// Body: { rewardId }
// Harga poin dan nama reward diambil dari studio_settings.reward_catalog di
// server — `stars`/`rewardName` kiriman klien diabaikan.

import { adminClient } from '../../../../../lib/member/db.mjs';
import { requireMember } from '../../../../../lib/member/session.mjs';
import { json, fail, cors, preflight, errorResponse } from '../../../../../lib/member/http.mjs';
import { resolveReward, newClaimId, generateClaimCode } from '../../../../../lib/member/topup-rules.mjs';
import { memberView, MEMBER_VIEW_FIELDS } from '../../../../../lib/member/view.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function OPTIONS(request) {
  return preflight(request);
}

export async function POST(request) {
  try {
    const { member } = await requireMember(request);
    const headers = cors(request);
    const client = adminClient();

    let body;
    try {
      body = await request.json();
    } catch {
      return fail('INVALID_JSON', 'Permintaan tidak bisa dibaca.', 400, headers);
    }

    const { data: settings, error: settingsError } = await client
      .from('studio_settings')
      .select('reward_catalog')
      .eq('business_slug', member.business_slug)
      .maybeSingle();
    if (settingsError) throw settingsError;

    const reward = resolveReward(settings?.reward_catalog, body?.rewardId);
    if (!reward) return fail('REWARD_UNKNOWN', 'Reward tidak tersedia di katalog.', 409, headers);

    const stars = Number(member.stars) || 0;
    if (stars < reward.stars) {
      return json(
        {
          ok: false,
          code: 'INSUFFICIENT_STARS',
          message: `Poin kurang ${reward.stars - stars}. Butuh ${reward.stars} poin.`,
          stars,
          required: reward.stars,
        },
        400,
        headers
      );
    }

    // claimId dibuat lebih dulu dan dipakai sebagai ref_id ledger, sehingga
    // retry dengan id yang sama tidak pernah memotong poin dua kali.
    const claimId = newClaimId();

    const { data: starsAfter, error: starsError } = await client.rpc('member_stars_apply', {
      p_slug: member.business_slug,
      p_member_id: member.member_id,
      p_delta: -reward.stars,
      p_kind: 'REWARD_REDEEM',
      p_ref: claimId,
      p_note: `Tukar ${reward.name}`,
    });

    if (starsError) {
      if (String(starsError.message || '').includes('INSUFFICIENT_STARS')) {
        return fail('INSUFFICIENT_STARS', 'Poin tidak cukup untuk reward ini.', 400, headers);
      }
      throw starsError;
    }

    let claimCode = null;
    let insertError = null;

    for (let attempt = 0; attempt < 5 && !claimCode; attempt += 1) {
      const candidate = generateClaimCode();
      const { error } = await client.from('member_reward_claims').insert({
        id: claimId,
        business_slug: member.business_slug,
        member_uuid: member.id,
        reward_id: reward.id,
        reward_name: reward.name,
        stars_spent: reward.stars,
        claim_code: candidate,
        status: 'ISSUED',
      });
      if (!error) claimCode = candidate;
      else if (error.code !== '23505') insertError = error;
      else insertError = null;
    }

    if (!claimCode) {
      // Poin sudah terpotong tetapi klaim gagal dibuat: kembalikan poinnya.
      await client
        .rpc('member_stars_apply', {
          p_slug: member.business_slug,
          p_member_id: member.member_id,
          p_delta: reward.stars,
          p_kind: 'REWARD_REVERSAL',
          p_ref: claimId,
          p_note: 'Pembatalan tukar poin',
        })
        .then(() => {}, () => {});
      if (insertError) throw insertError;
      return fail('CLAIM_FAILED', 'Gagal membuat kode klaim. Coba lagi.', 502, headers);
    }

    const { data: fresh } = await client
      .from('studio_members')
      .select(MEMBER_VIEW_FIELDS)
      .eq('id', member.id)
      .maybeSingle();

    return json(
      {
        ok: true,
        claimCode,
        stars: Number(starsAfter ?? fresh?.stars ?? 0),
        reward: { id: reward.id, name: reward.name, stars: reward.stars },
        member: memberView(fresh || member),
      },
      200,
      headers
    );
  } catch (err) {
    return errorResponse(err, request);
  }
}
