#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async () => {
  try {
    const c = await pool.query('SELECT COUNT(*)::int AS cnt FROM public.users');
    console.log('Row count in public.users:', c.rows[0].cnt);
    if (c.rows[0].cnt > 0) {
      const res = await pool.query('SELECT "userID", username, email, role, "createdAt" FROM public.users ORDER BY "createdAt" DESC LIMIT 10');
      console.table(res.rows);
    }
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error querying public.users:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
