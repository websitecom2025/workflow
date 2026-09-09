import { createClient } from '@supabase/supabase-js';

const loyaltyUrl = process.env.NEXT_PUBLIC_SUPABASE_LOYALTY_URL || 'https://placeholder-loyalty.supabase.co';
const loyaltyKey = process.env.NEXT_PUBLIC_SUPABASE_LOYALTY_ANON_KEY || 'placeholder-loyalty-key';

export const supabaseLoyalty = createClient(
  loyaltyUrl,
  loyaltyKey
);

export async function getMemberLoyalty(businessSlug, customerPhone) {
  const { data, error } = await supabaseLoyalty
    .from('studio_members')
    .select('*')
    .eq('business_slug', businessSlug)
    .eq('phone', customerPhone)
    .maybeSingle();

  if (error) return null;
  if (!data) {
    try {
      const { data: mainData } = await supabase.from('studio_members')
        .select('*')
        .eq('business_slug', businessSlug)
        .eq('phone', customerPhone)
        .maybeSingle();
      if (mainData) await supabaseLoyalty.from('studio_members').insert([mainData]);
      return mainData;
    } catch (_) { return null; }
  }
  return data;
}

export async function updateMemberLoyalty(businessSlug, customerPhone, updates) {
  await supabaseLoyalty
    .from('studio_members')
    .update(updates)
    .eq('business_slug', businessSlug)
    .eq('phone', customerPhone);
}

export async function insertMemberLoyalty(memberData) {
  await supabaseLoyalty.from('studio_members').insert([memberData]);
}

export async function testLoyaltyConnection() {
  try {
    const { count } = await supabaseLoyalty
      .from('studio_members')
      .select('*', { count: 'exact', head: true });
    return { connected: count !== null, memberCount: count || 0 };
  } catch (e) {
    return { connected: false };
  }
}