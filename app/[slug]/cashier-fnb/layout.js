// ✅ FNB CASHIER PWA LAYOUT — SERVER COMPONENT
// Purpose : Override <link rel="manifest"> untuk Portal Kasir FnB khusus
//           sehingga iOS/Android bisa install PWA dengan start_url: /{slug}/cashier-fnb
//           Terpisah sepenuhnya dari cashier barbershop (/[slug]/cashier)
//
// Safe: Server Component murni, tidak ada state/side-effect, tidak menyentuh business logic

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-url.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
);

export async function generateMetadata({ params }) {
  const slug = params?.slug || '';
  const safeSlug = slug.trim().toLowerCase();

  let studioName = 'FnB POS';
  try {
    const { data: st } = await supabase
      .from('studio_settings')
      .select('studio_name')
      .eq('business_slug', safeSlug)
      .maybeSingle();
    if (st?.studio_name) studioName = st.studio_name;
  } catch (_) {}

  const appTitle = `${studioName} — FnB Kasir`;

  return {
    // ✅ FnB-specific manifest endpoint (terpisah dari barbershop cashier manifest)
    manifest: `/api/manifest/cashier-fnb/${safeSlug}`,
    title: appTitle,
    other: {
      'apple-mobile-web-app-title': appTitle,
      'application-name': appTitle,
    },
  };
}

export default function FnBCashierLayout({ children }) {
  return children;
}
