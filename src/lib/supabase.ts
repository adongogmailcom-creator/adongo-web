import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://mcubepxttkjagtozjbds.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_aL9siRACSColDCEroBj9UQ_l3gTGG9D';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);