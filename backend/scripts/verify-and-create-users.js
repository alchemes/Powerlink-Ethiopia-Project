#!/usr/bin/env node

/**
 * Verify and Create Users Script
 * Checks if users exist, creates them if missing
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const pool = require('../config/database');

const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m'
};

const log = {
    success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
    error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    warn: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
    header: (msg) => console.log(`\n${colors.cyan}${msg}${colors.reset}`)
};

const testUsers = [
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

async function verifyAndCreateUsers() {
    log.header('=== Verify and Create Users ===\n');

    try {
        log.info('Connecting to database...');
        await pool.query('SELECT NOW()');
        log.success('Connected to database\n');

        log.header('Checking Existing Users');

        const existingUsers = await pool.query('SELECT email, role FROM users ORDER BY role');
        
        if (existingUsers.rows.length > 0) {
            log.info(`Found ${existingUsers.rows.length} existing users:\n`);
            existingUsers.rows.forEach(user => {
                console.log(`  ${user.role.padEnd(12)} | ${user.email}`);
            });
        } else {
            log.warn('No users found in database\n');
        }

        log.header('Creating Missing Users');

        let createdCount = 0;

        for (const user of testUsers) {
            try {
                // Check if user exists
                const existing = await pool.query(
                    'SELECT id FROM users WHERE email = $1',
                    [user.email]
                );

                if (existing.rows.length > 0) {
                    log.warn(`User already exists: ${user.email}`);
                    continue;
                }

                // Hash password
                const saltRounds = 10;
                const passwordHash = await bcrypt.hash(user.password, saltRounds);

                // Insert user
                await pool.query(
                    `INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
                    [user.email, user.username, passwordHash, user.firstName, user.lastName, user.role, user.phone]
                );

                log.success(`Created ${user.role}: ${user.email}`);
                createdCount++;

            } catch (error) {
                log.error(`Failed to create ${user.email}: ${error.message}`);
            }
        }

        log.header('Final Verification');

        const allUsers = await pool.query(
            'SELECT id, email, username, role, phone FROM users ORDER BY role'
        );

        log.info(`Total users in database: ${allUsers.rows.length}\n`);

        allUsers.rows.forEach(user => {
            console.log(`  ${user.role.padEnd(12)} | ${user.email.padEnd(30)} | ${user.username}`);
        });

        log.header('Test Credentials');

        console.log('\nYou can now login with:\n');
        testUsers.forEach(user => {
            console.log(`${colors.cyan}${user.role.toUpperCase()}${colors.reset}`);
            console.log(`  Email:    ${user.email}`);
            console.log(`  Password: ${user.password}\n`);
        });

        log.header('Next Steps');

        if (createdCount > 0) {
            log.success(`Created ${createdCount} new users`);
        } else {
            log.info('All users already exist');
        }

        log.info('1. Start backend: npm start');
        log.info('2. Go to http://localhost:5173/login');
        log.info('3. Try logging in with the credentials above');

        await pool.end();
        process.exit(0);

    } catch (error) {
        log.header('Error');
        log.error(`Failed: ${error.message}`);
        console.error('\nFull error:', error);

        if (error.code === 'ECONNREFUSED') {
            log.error('Cannot connect to database');
            log.info('Make sure:');
            log.info('- Supabase project is active');
            log.info('- DB credentials are correct in backend/.env');
            log.info('- Network connectivity is working');
        } else if (error.code === '42P01') {
            log.error('Users table does not exist');
            log.info('Create tables first:');
            log.info('1. Go to https://app.supabase.com');
            log.info('2. SQL Editor → New Query');
            log.info('3. Copy content from SUPABASE_TABLES.sql');
            log.info('4. Paste and click Run');
        }

        await pool.end();
        process.exit(1);
    }
}

verifyAndCreateUsers();
