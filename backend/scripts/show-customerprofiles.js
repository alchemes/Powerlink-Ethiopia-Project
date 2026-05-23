#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async () => {
  try {
    const cols = await pool.query("SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_schema='public' AND table_name='customer_profiles' ORDER BY ordinal_position");
    if (cols.rows.length === 0) {
      console.log('No customer_profiles table found in public schema');
    } else {
      console.log('Columns in public.customer_profiles:');
      cols.rows.forEach(r => console.log(`- ${r.column_name}: ${r.data_type} ${r.column_default ? (' default='+r.column_default) : ''}`));
    }

    const cons = await pool.query("SELECT conname, pg_get_constraintdef(oid) as def FROM pg_constraint WHERE conrelid = 'public.customer_profiles'::regclass");
    if (cons.rows.length === 0) {
      console.log('No constraints found on public.customer_profiles');
    } else {
      console.log('Constraints:');
      cons.rows.forEach(r => console.log('- ' + r.conname + ': ' + r.def));
    }

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
