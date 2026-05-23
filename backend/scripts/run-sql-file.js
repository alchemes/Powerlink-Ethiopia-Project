#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
if (process.argv.length < 3) {
  console.error('Usage: node run-sql-file.js <path-to-sql-file>');
  process.exit(1);
}
const filePath = path.resolve(process.argv[2]);
const sql = fs.readFileSync(filePath, 'utf8');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async () => {
  try {
    console.log('Running SQL file:', filePath);
    const res = await pool.query(sql);
    console.log('Query executed.');
    if (res.command) console.log('Command:', res.command);
    if (res.rowCount !== undefined) console.log('Row count:', res.rowCount);
    if (res.rows && res.rows.length > 0) {
      console.log('First 10 rows:');
      console.log(res.rows.slice(0,10));
    }
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error executing SQL file:', err.message);
    console.error(err);
    await pool.end();
    process.exit(1);
  }
})();
