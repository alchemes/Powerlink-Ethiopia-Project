#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

const queries = [
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS bp_number VARCHAR(50);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS city VARCHAR(100);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS woreda VARCHAR(100);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS subcity VARCHAR(100);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS house_plot_number VARCHAR(100);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS nearby_landmark VARCHAR(255);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS map_location JSONB;`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS language_preference VARCHAR(20) DEFAULT 'english';`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'individual';`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS organization_name VARCHAR(255);`,
  `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS organization_type VARCHAR(100);`
];

(async function(){
  try {
    console.log('Running migration: add missing users columns...');
    for (const q of queries) {
      await pool.query(q);
      console.log('Executed:', q.replace(/\s+/g,' ').trim().slice(0,80)+'...');
    }
    console.log('\nMigration complete.');
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
