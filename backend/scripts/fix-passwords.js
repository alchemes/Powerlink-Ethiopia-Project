#!/usr/bin/env node

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const users = [
  { email: 'admin@powerlink.com', password: 'Admin@123' },
  { email: 'customer@powerlink.com', password: 'Customer@123' },
  { email: 'supervisor@powerlink.com', password: 'Supervisor@123' },
  { email: 'technician@powerlink.com', password: 'Technician@123' }
];

async function fixPasswords() {
  console.log('Fixing user passwords...\n');

  try {
    for (const user of users) {
      // Generate new hash
      const hash = await bcrypt.hash(user.password, 10);
      console.log(`${user.email}:`);
      console.log(`  Password: ${user.password}`);
      console.log(`  Hash: ${hash}`);

      // Update in database
      const result = await pool.query(
        'UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING email',
        [hash, user.email]
      );

      if (result.rows.length > 0) {
        console.log(`  ✓ Updated in database\n`);
      } else {
        console.log(`  ✗ User not found in database\n`);
      }
    }

    console.log('✓ All passwords updated!');
    console.log('\nYou can now login with:');
    users.forEach(u => {
      console.log(`  ${u.email} / ${u.password}`);
    });

    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

fixPasswords();
