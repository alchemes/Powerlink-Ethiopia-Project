import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  // don't call createClient with undefined values — log and export a null client
  console.warn('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set');
}

export const supabase = (SUPABASE_URL && SUPABASE_KEY) ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

export default supabase;

export const ensureClient = () => {
  if (!supabase) throw new Error('Supabase client not initialized. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  return supabase;
};

// Convenience wrappers used elsewhere in the app — they will throw if client is missing
export const insertOutage = async (outageData) => {
  const client = ensureClient();
  const { data, error } = await client.from('outages').insert([outageData]).select();
  if (error) throw error;
  return data;
};

export const getOutages = async (filters = {}) => {
  const client = ensureClient();
  let query = client.from('outages').select('*');
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.urgency) query = query.eq('urgency', filters.urgency);
  if (filters.limit) query = query.limit(filters.limit);
  const { data, error } = await query;
  if (error) throw error;
  return data;
};
