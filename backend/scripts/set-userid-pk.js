#!/usr/bin/env node
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const pool = require('../config/database');

(async function(){
  try {
    console.log('Starting: set userID as PRIMARY KEY on public.users');

    // 1. Ensure userID populated
    await pool.query('UPDATE public.users SET "userID" = id WHERE "userID" IS NULL');

    // 2. Check for NULLs
    const nullRes = await pool.query('SELECT COUNT(*) AS c FROM public.users WHERE "userID" IS NULL');
    if (parseInt(nullRes.rows[0].c,10) > 0) {
      throw new Error('There are still NULL userID values; aborting');
    }

    // 3. Check for duplicates
    const dupRes = await pool.query("SELECT \"userID\", COUNT(*) FROM public.users GROUP BY \"userID\" HAVING COUNT(*)>1");
    if (dupRes.rows.length > 0) {
      console.error('Duplicate userID values found. Duplicates:');
      console.error(dupRes.rows);
      throw new Error('Duplicate userID values exist; cannot create primary key');
    }

    // 4. Find existing primary key constraint name
    const pkRes = await pool.query("SELECT conname FROM pg_constraint WHERE conrelid = 'public.users'::regclass AND contype='p'");
    if (pkRes.rows.length > 0) {
      const pkName = pkRes.rows[0].conname;
      console.log('Dropping existing primary key constraint:', pkName);
      await pool.query(`ALTER TABLE public.users DROP CONSTRAINT IF EXISTS ${pkName}`);
    } else {
      console.log('No existing primary key constraint found on public.users');
    }

    // 5. Create sequence for userID and set default
    console.log('Ensuring sequence public.users_userid_seq exists and is synced');
    await pool.query("CREATE SEQUENCE IF NOT EXISTS public.users_userid_seq;");
    await pool.query("SELECT setval('public.users_userid_seq', COALESCE((SELECT MAX(\"userID\") FROM public.users), 1));");
    await pool.query("ALTER TABLE public.users ALTER COLUMN \"userID\" SET DEFAULT nextval('public.users_userid_seq');");

    // 6. Add primary key constraint
    console.log('Adding primary key on "userID"');
    await pool.query('ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY ("userID")');

    console.log('Success: userID is now the primary key on public.users');
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
    process.exit(1);
  }
})();
