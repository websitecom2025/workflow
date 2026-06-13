import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// ============================================================
// 🔐 SERVER-SIDE SUPABASE CLIENT — BYPASS RLS MUTLAK
// Menggunakan service_role key yang HANYA tersedia di server
// TIDAK PERNAH terekspos ke frontend/browser
// ============================================================
const getServiceClient = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || serviceKey === 'YOUR_SERVICE_ROLE_KEY_HERE') {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi. ' +
      'Dapatkan dari: Supabase Dashboard > Project Settings > API > service_role key, ' +
      'lalu isi di .env.local dan Vercel Environment Variables.'
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

// ============================================================
// 🛡️ SUPER ADMIN PIN GUARD
// Validasi token God Mode dari header request
// ============================================================
const validateSuperAdminToken = (request) => {
  const token = request.headers.get('x-super-admin-token');
  const actualPin = process.env.NEXT_PUBLIC_SUPER_ADMIN_PIN || 'CEO10M$';
  if (!token || token !== actualPin) {
    return false;
  }
  return true;
};

// ============================================================
// GET: Fetch semua tenant dari platform_tenants
// ============================================================
export async function GET(request) {
  try {
    if (!validateSuperAdminToken(request)) {
      return NextResponse.json({ error: 'AKSES DITOLAK: Token tidak valid.' }, { status: 401 });
    }

    const supabase = getServiceClient();
    const { data, error } = await supabase
      .from('platform_tenants')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json({ success: true, data: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}

// ============================================================
// POST: Insert tenant baru ke platform_tenants
// ============================================================
export async function POST(request) {
  try {
    if (!validateSuperAdminToken(request)) {
      return NextResponse.json({ error: 'AKSES DITOLAK: Token tidak valid.' }, { status: 401 });
    }

    const body = await request.json();
    const { payload } = body;

    if (!payload?.business_slug) {
      return NextResponse.json({ error: 'business_slug wajib diisi.' }, { status: 400 });
    }

    const supabase = getServiceClient();

    // Cek slug duplikat
    const { data: existing } = await supabase
      .from('platform_tenants')
      .select('id')
      .eq('business_slug', payload.business_slug)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: 'SLUG SUDAH DIGUNAKAN oleh tenant lain.' }, { status: 409 });
    }

    const { data: inserted, error } = await supabase
      .from('platform_tenants')
      .insert([payload])
      .select();

    if (error) throw error;
    if (!inserted || inserted.length === 0) {
      throw new Error('INSERT GAGAL: Data tidak tersimpan ke database.');
    }

    return NextResponse.json({ success: true, data: inserted[0] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}

// ============================================================
// PUT: Update tenant yang sudah ada di platform_tenants
// ============================================================
export async function PUT(request) {
  try {
    if (!validateSuperAdminToken(request)) {
      return NextResponse.json({ error: 'AKSES DITOLAK: Token tidak valid.' }, { status: 401 });
    }

    const body = await request.json();
    const { id, payload } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID tenant wajib disertakan.' }, { status: 400 });
    }

    const supabase = getServiceClient();

    const { data: updated, error } = await supabase
      .from('platform_tenants')
      .update(payload)
      .eq('id', id)
      .select();

    if (error) throw error;
    if (!updated || updated.length === 0) {
      throw new Error(
        'UPDATE GAGAL: 0 baris terpengaruh. ' +
        'Pastikan ID tenant valid dan data ada di database.'
      );
    }

    return NextResponse.json({ success: true, data: updated[0] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}
