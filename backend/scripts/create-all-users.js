#!/usr/bin/env node

/**
 * Create All Test Users Script
 * Creates admin, customer, supervisor, and technician users
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const pool = require('../config/database');

// Color codes for console output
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

// Test users to create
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

async function createUsers() {
    log.header('=== Creating Test Users ===\n');

    try {
        // Test database connection
        log.info('Testing database connection...');
        await pool.query('SELECT NOW()');
        log.success('Connected to database\n');

        log.header('Creating Users');

        const createdUsers = [];

        for (const user of testUsers) {
            try {
                // Check if user already exists
                const existingUser = await pool.query(
                    'SELECT id FROM users WHERE email = $1 OR username = $2',
                    [user.email, user.username]
                );

                if (existingUser.rows.length > 0) {
                    log.warn(`User already exists: ${user.email}`);
                    continue;
                }

                // Hash password
                const saltRounds = 10;
                const passwordHash = await bcrypt.hash(user.password, saltRounds);

                // Insert user
                const result = await pool.query(
                    `INSERT INTO users (email, username, password_hash, first_name, last_name, role, phone, is_active)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, true)
                     RETURNING id, email, username, first_name, last_name, role`,
                    [user.email, user.username, passwordHash, user.firstName, user.lastName, user.role, user.phone]
                );

                const createdUser = result.rows[0];
                createdUsers.push({
                    ...createdUser,
                    password: user.password
                });

                log.success(`Created ${user.role}: ${user.email}`);

            } catch (error) {
                log.error(`Failed to create ${user.role}: ${user.email}`);
                console.error('Error:', error.message);
            }
        }

        // Display created users
        log.header('Test Credentials');

        console.log('\nYou can now login with these credentials:\n');

        createdUsers.forEach(user => {
            const originalUser = testUsers.find(u => u.email === user.email);
            console.log(`${colors.cyan}${user.role.toUpperCase()}${colors.reset}`);
            console.log(`  Email:    ${user.email}`);
            console.log(`  Password: ${originalUser.password}`);
            console.log(`  Name:     ${user.first_name} ${user.last_name}\n`);
        });

        // Verify all users
        log.header('Verification');

        const allUsers = await pool.query(
            'SELECT id, email, username, role FROM users ORDER BY role'
        );

        log.info(`Total users in database: ${allUsers.rows.length}\n`);

        allUsers.rows.forEach(user => {
            console.log(`  ${user.role.padEnd(12)} | ${user.email.padEnd(30)} | ${user.username}`);
        });

        log.header('Next Steps');

        log.info('1. Start backend: npm start');
        log.info('2. Go to http://localhost:5173/login');
        log.info('3. Use any of the credentials above to login');
        log.info('4. Each role has different dashboard features');

        await pool.end();
        process.exit(0);

    } catch (error) {
        log.header('Error');
        log.error(`Failed to create users: ${error.message}`);
        console.error('\nFull error:', error);

        if (error.code === 'ECONNREFUSED') {
            log.error('Cannot connect to database');
            log.info('Check if:');
            log.info('- Supabase project is active');
            log.info('- DB credentials are correct');
            log.info('- Network connectivity is working');
        } else if (error.code === '42P01') {
            log.error('Users table does not exist');
            log.info('Run: node scripts/migrate-tables.js');
        }

        await pool.end();
        process.exit(1);
    }
}

// Run the script
createUsers();
