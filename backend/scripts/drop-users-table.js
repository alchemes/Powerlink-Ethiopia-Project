#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async () => {
  try {
    const ts = new Date().toISOString().replace(/[:.]/g,'-');
    const backupName = `users_backup_${ts.replace(/T/, '_').replace(/Z/,'')}`;
    console.log('Backing up public.users to public.' + backupName);
    await pool.query(`CREATE TABLE public."${backupName}" AS TABLE public.users`);
    console.log('Backup created. Dropping public.users table now.');
    await pool.query('DROP TABLE public.users');
    console.log('public.users dropped. Backup table:', backupName);
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error during backup/drop:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
