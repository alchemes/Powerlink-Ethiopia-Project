#!/usr/bin/env node

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function describe() {
  try {
    console.log('Querying information_schema for users table columns...');
    const res = await pool.query(
      `SELECT column_name, data_type
       FROM information_schema.columns
       WHERE table_name = 'users'
       ORDER BY ordinal_position;`
    );

    if (res.rows.length === 0) {
      console.log('No users table found.');
    } else {
      res.rows.forEach(r => console.log(`- ${r.column_name} (${r.data_type})`));
    }

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error describing users table:', err.message);
    await pool.end();
    process.exit(1);
  }
}

describe();
