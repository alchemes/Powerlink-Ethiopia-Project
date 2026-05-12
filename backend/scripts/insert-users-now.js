#!/usr/bin/env node

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

const users = [
  {
    email: 'admin@powerlink.com',
    username: 'admin',
    password: 'Admin@123',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    phone: '+251911000001'
  },
  {
    email: 'customer@powerlink.com',
    username: 'customer',
    password: 'Customer@123',
    firstName: 'John',
    lastName: 'Doe',
    role: 'customer',
    phone: '+251911000002'
  },
  {
    email: 'supervisor@powerlink.com',
    username: 'supervisor',
    password: 'Supervisor@123',
    firstName: 'Jane',
    lastName: 'Smith',
    role: 'supervisor',
    phone: '+251911000003'
  },
  {
    email: 'technician@powerlink.com',
    username: 'technician',
    password: 'Technician@123',
    firstName: 'Mike',
    lastName: 'Johnson',
    role: 'technician',
    phone: '+251911000004'
  }
];

async function insertUsers() {
  try {
    console.log('Connecting to database...');
    
    for (const user of users) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      
      const query = `
        INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, true)
        ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
        RETURNING id, email, role;
      `;
      
      const result = await pool.query(query, [
        user.email,
        user.username,
        passwordHash,
        user.firstName,
        user.lastName,
        user.role,
        user.phone
      ]);
      
      console.log(`✓ ${user.role}: ${user.email}`);
    }
    
    console.log('\n✓ All users created/updated successfully!');
    console.log('\nTest Credentials:');
    users.forEach(u => {
      console.log(`${u.role}: ${u.email} / ${u.password}`);
    });
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

insertUsers();
