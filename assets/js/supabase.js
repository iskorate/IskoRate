import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

function hasValue(value) {
  return typeof value === 'string' && value.length > 0 && !value.startsWith('YOUR_');
}

export const isConfigured = hasValue(SUPABASE_URL) && hasValue(SUPABASE_ANON_KEY);

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
