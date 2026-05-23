#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async () => {
  try {
    const res = await pool.query("SELECT indexname, indexdef FROM pg_indexes WHERE schemaname='public' AND tablename='users' ORDER BY indexname");
    if (res.rows.length === 0) {
      console.log('No indexes found on public.users');
    } else {
      console.log('Indexes on public.users:');
      res.rows.forEach(r => console.log('- ' + r.indexname + ': ' + r.indexdef));
    }
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
