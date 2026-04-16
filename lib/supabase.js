import { createClient } from '@supabase/supabase-js';

// URL dan Kunci Supabase Mutlak Milik Ekosistem $10M Anda
const supabaseUrl = 'https://mvuvkwgxmyvhmjpokdxp.supabase.co';
const supabaseKey = 'sb_publishable_CMAaTGCWk8DSipvL4w6liw_9FOuPvf7';

export const supabase = createClient(supabaseUrl, supabaseKey);