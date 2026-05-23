#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async function(){
  try {
    const res = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users' ORDER BY ordinal_position");
    console.log('Users table columns:');
    res.rows.forEach(r => console.log(`- ${r.column_name}: ${r.data_type}`));
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error querying columns:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
