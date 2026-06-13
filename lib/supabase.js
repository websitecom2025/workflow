import { createClient } from '@supabase/supabase-js';

// ✅ KEAMANAN ENTERPRISE: Credential disimpan di Environment Variables
// Tidak pernah hardcode API key dalam source code (CWE-798)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('[ENTERPRISE SECURITY] Missing Supabase environment variables. Check .env.local or Vercel Project Settings.');
}

export const supabase = createClient(supabaseUrl, supabaseKey);
