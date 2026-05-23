#!/usr/bin/env node

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function upsertSupervisor() {
  try {
    console.log('Connecting to database...');

    const email = 'technician@powerlink.com';
    const username = 'technician';
    const password = 'Technician@123';
    const firstName = null;
    const lastName = null;
    const role = 'supervisor';
    const phone = null;

    const passwordHash = await bcrypt.hash(password, 10);

    // Try update first
    const updateQuery = `
      UPDATE users
      SET password_hash = $2, role = $3, username = $4
      WHERE email = $1
    `;

    const updateRes = await pool.query(updateQuery, [email, passwordHash, role, username]);

    if (updateRes.rowCount > 0) {
      console.log(`✓ Updated existing user: ${email} (role: ${role})`);
    } else {
      const insertQuery = `
        INSERT INTO users (email, username, password_hash, role)
        VALUES ($1, $2, $3, $4)
      `;

      await pool.query(insertQuery, [email, username, passwordHash, role]);
      console.log(`✓ Inserted new user: ${email} (role: ${role})`);
    }
    console.log('\nCredentials to use:');
    console.log(`  Email: ${email}`);
    console.log(`  Password: ${password}`);

    await pool.end();
    process.exit(0);

  } catch (error) {
    console.error('Error upserting supervisor:', error.message);
    await pool.end();
    process.exit(1);
  }
}

upsertSupervisor();
