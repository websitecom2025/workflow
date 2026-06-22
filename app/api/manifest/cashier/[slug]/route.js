import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// ✅ DYNAMIC CASHIER MANIFEST GENERATOR
// Purpose: Generate PWA manifest.json yang unik per-slug dengan start_url menunjuk langsung
//          ke halaman kasir (/{slug}/cashier), bukan ke homepage (/).
//          Ini menyelesaikan masalah iOS "Add to Home Screen" yang selalu membuka homepage.
// Author : Flowra Enterprise Dev
// Safe   : Read-only (tidak mengubah data apapun), hanya SELECT studio_settings

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-url.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
);

export async function GET(request, { params }) {
  const slug = params?.slug;

  // ── Safeguard: Slug wajib ada ──────────────────────────────────────────────
  if (!slug || typeof slug !== 'string' || slug.trim() === '') {
    return new NextResponse(JSON.stringify({ error: 'Invalid slug' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const safeSlug = slug.trim().toLowerCase();

  // ── Ambil nama studio dari DB (opsional, fallback aman jika gagal) ─────────
  let studioName = 'Flowra Kasir';
  let themeColor = '#FFD700';
  let bgColor = '#050505';

  try {
    const { data: st } = await supabaseAdmin
      .from('studio_settings')
      .select('studio_name, theme_color, bg_color')
      .eq('business_slug', safeSlug)
      .maybeSingle();

    if (st?.studio_name) {
      studioName = st.studio_name;
    }
    if (st?.theme_color) themeColor = st.theme_color;
    if (st?.bg_color) bgColor = st.bg_color;
  } catch (_err) {
    // Fallback: gunakan nilai default jika DB tidak dapat diakses
    // Manifest tetap valid dan aman dikembalikan
  }

  const targetPath = `/${safeSlug}/cashier`;

  // ── Build Manifest Object ──────────────────────────────────────────────────
  const manifest = {
    name: `${studioName} — Kasir`,
    short_name: `Kasir`,
    description: `Aplikasi Kasir POS Enterprise untuk ${studioName}. Akses langsung ke terminal kasir tanpa browser.`,
    start_url: targetPath,
    scope: targetPath,
    display: 'standalone',
    background_color: bgColor || '#050505',
    theme_color: themeColor || '#FFD700',
    orientation: 'any',
    lang: 'id',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any maskable',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Buka Kasir',
        short_name: 'Kasir',
        description: `Akses langsung kasir ${studioName}`,
        url: targetPath,
        icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
      },
    ],
  };

  // ── Return JSON dengan Cache-Control optimal ───────────────────────────────
  // Cache 1 jam di browser, revalidate di background — aman untuk studio name changes
  return new NextResponse(JSON.stringify(manifest, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
