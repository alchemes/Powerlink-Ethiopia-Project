#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async () => {
  try {
    const res = await pool.query('SELECT id, "userID", email, username, role, created_at, "createdAt" FROM public.users ORDER BY COALESCE("createdAt", created_at) DESC LIMIT 10');
    console.log('Sample rows (up to 10):');
    console.table(res.rows);
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
