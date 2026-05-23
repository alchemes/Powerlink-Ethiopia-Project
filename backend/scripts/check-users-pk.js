#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async function(){
  try {
    const res = await pool.query("SELECT conname, pg_get_constraintdef(oid) as def FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND contype='p'");
    if (res.rows.length === 0) {
      console.log('No primary key constraint found on public.users');
    } else {
      res.rows.forEach(r => console.log(r.conname + ': ' + r.def));
    }
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
