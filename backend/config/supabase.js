const { createClient } = require('@supabase/supabase-js');

const rawUrl = (process.env.SUPABASE_URL || '').trim();
let supabaseUrl = 'https://placeholder.supabase.co';
if (rawUrl) {
  try {
    supabaseUrl = new URL(rawUrl).origin;
  } catch {
    supabaseUrl = rawUrl.replace(/\/+$/, '');
  }
}

const supabaseKey =
  (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env. Database requests will fail until configured.'
  );
}

const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key'
);

module.exports = supabase;
