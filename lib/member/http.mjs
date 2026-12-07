// Respons JSON + CORS untuk endpoint /api/member/*.
// Origin Capacitor bukan hanya http://localhost: capacitor://localhost dan
// https://localhost juga dipakai WebView. Origin yang tidak terdaftar tidak
// diberi header ACAO, sehingga browser memblokirnya.

const DEFAULT_ORIGINS = [
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  'http://localhost:5173',
];

export function allowedOrigins() {
  const raw = process.env.MEMBER_ALLOWED_ORIGINS;
  const list = raw ? String(raw).split(',') : DEFAULT_ORIGINS;
  return list.map((origin) => origin.trim()).filter(Boolean);
}

export function cors(req) {
  const origin = req?.headers?.get?.('origin') || '';
  const headers = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Access-Control-Max-Age': '86400',
  };

  if (origin && allowedOrigins().includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}

export function fail(code, message, status = 400, extraHeaders = {}) {
  return json({ ok: false, code, message }, status, extraHeaders);
}

export function preflight(req) {
  return new Response(null, { status: 204, headers: cors(req) });
}

// Pemetaan error satu tempat: error yang kita lempar sendiri membawa `code` +
// `status`; error tak dikenal (mis. PostgREST) tidak pernah bocor ke klien,
// hanya dicatat di log server.
export function errorResponse(err, req) {
  const headers = cors(req);

  if (err && typeof err.status === 'number' && typeof err.code === 'string' && err.code) {
    return fail(err.code, err.message || err.code, err.status, headers);
  }

  // PostgREST 42501 = GRANT tabel belum diberikan ke service_role.
  // Itu salah konfigurasi, bukan kesalahan pengguna: jawab 503 yang jelas.
  if (err?.code === '42501') {
    console.error('[member-api] 42501', err?.message || err);
    return fail(
      'SERVER_NOT_CONFIGURED',
      'Hak akses database belum diatur. Jalankan migrasi member di Supabase.',
      503,
      headers
    );
  }

  console.error('[member-api]', err?.code || err?.name || 'ERROR', err?.message || err);
  return fail('SERVER_ERROR', 'Terjadi kesalahan di server. Coba lagi.', 500, headers);
}

export function clientIp(req) {
  const forwarded = req?.headers?.get?.('x-forwarded-for') || '';
  const first = String(forwarded).split(',')[0].trim();
  return first || req?.headers?.get?.('x-real-ip') || '';
}

