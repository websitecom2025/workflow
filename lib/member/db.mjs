// Klien Supabase service-role. Hanya boleh diimpor route handler server.
// Bila kredensial belum diisi, permintaan gagal dengan 503 SERVER_NOT_CONFIGURED
// (tidak pernah turun ke anon key demi "biar jalan").

import { createClient } from '@supabase/supabase-js';

let cached = null;
let cachedKey = '';

export class ConfigError extends Error {
  constructor(message) {
    super(message || 'Kredensial server belum diisi');
    this.name = 'ConfigError';
    this.code = 'SERVER_NOT_CONFIGURED';
    this.status = 503;
  }
}

export function adminConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return { url, key, ready: Boolean(url && key) };
}

export function adminClient() {
  const { url, key, ready } = adminConfig();
  if (!ready) throw new ConfigError('SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local');

  const fingerprint = `${url}:${key.slice(-8)}`;
  if (cached && cachedKey === fingerprint) return cached;

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  cachedKey = fingerprint;
  return cached;
}
