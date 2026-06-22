import { createClient } from '@supabase/supabase-js';

// ✅ KEAMANAN ENTERPRISE: Credential disimpan di Environment Variables
// Tidak pernah hardcode API key dalam source code (CWE-798)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn('[WARNING] Missing Supabase environment variables. Using placeholder for build compile.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder-url.supabase.co',
  supabaseKey || 'placeholder-key'
);
