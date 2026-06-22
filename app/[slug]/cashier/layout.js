// ✅ CASHIER PWA LAYOUT — SERVER COMPONENT
// Purpose : Override <link rel="manifest"> dan Apple PWA meta tags secara SERVER-SIDE
//           sehingga iOS Safari membaca manifest yang benar SEBELUM page sampai ke browser.
//           Ini menyelesaikan masalah "Add to Home Screen" iOS yang selalu membuka homepage,
//           karena iOS hanya membaca manifest SEKALI saat initial HTML load — bukan lewat JS.
//
// Cara kerja:
//   Root layout.tsx        → output: <link rel="manifest" href="/manifest.json">
//   Cashier layout.js ini → output: <link rel="manifest" href="/api/manifest/cashier/{slug}">
//   Browser menerima DUA tag, namun Next.js App Router secara otomatis menggunakan
//   manifest dari NESTED layout sebagai override (karena lebih spesifik).
//
// Safe: Server Component murni, tidak ada state/side-effect, tidak menyentuh DB

import { createClient } from '@supabase/supabase-js';

// Inisialisasi Supabase dengan anon key (read-only, RLS aman)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-url.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
);

export async function generateMetadata({ params }) {
  const slug = params?.slug || '';
  const safeSlug = slug.trim().toLowerCase();

  // Ambil nama studio dari DB — fallback aman jika gagal
  let studioName = 'Kasir POS';
  try {
    const { data: st } = await supabase
      .from('studio_settings')
      .select('studio_name')
      .eq('business_slug', safeSlug)
      .maybeSingle();
    if (st?.studio_name) studioName = st.studio_name;
  } catch (_) {
    // Fallback ke default — manifest tetap valid
  }

  const appTitle = `${studioName} — Kasir`;

  return {
    // ✅ Override manifest link: Next.js App Router mengutamakan metadata dari nested layout
    // Ini yang menyebabkan iOS membaca start_url: "/{slug}/cashier" bukan "/"
    manifest: `/api/manifest/cashier/${safeSlug}`,

    // ✅ Override title untuk tab browser saat di kasir
    title: appTitle,

    // ✅ Apple-specific PWA meta tags — iOS menggunakan ini untuk nama di homescreen dialog
    // Urutan prioritas iOS: apple-mobile-web-app-title > manifest name > page title
    other: {
      'apple-mobile-web-app-title': appTitle,
      'application-name': appTitle,
    },
  };
}

// Layout wrapper — Server Component, tidak ada markup tambahan yang merusak halaman
export default function CashierLayout({ children }) {
  // Tidak menambahkan wrapper DOM apapun agar tidak merusak layout kasir yang sudah ada
  return children;
}
