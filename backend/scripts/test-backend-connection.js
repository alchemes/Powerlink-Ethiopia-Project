#!/usr/bin/env node

/**
 * Backend Connection Test Script
 * Tests database connectivity and backend configuration
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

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

async function testConnection() {
    log.header('=== PowerLink Backend Connection Test ===\n');

    try {
        // 1. Check environment variables
        log.header('1. Checking Environment Variables');
        
        const requiredEnvVars = [
            'DB_HOST',
            'DB_PORT',
            'DB_NAME',
            'DB_USER',
            'DB_PASSWORD',
            'JWT_SECRET',
            'PORT'
        ];

        let envValid = true;
        requiredEnvVars.forEach(varName => {
            if (process.env[varName]) {
                const value = varName === 'DB_PASSWORD' ? '***' : process.env[varName];
                log.success(`${varName}: ${value}`);
            } else {
                log.error(`${varName}: NOT SET`);
                envValid = false;
            }
        });

        if (!envValid) {
            log.error('\nSome environment variables are missing!');
            log.info('Please check your backend/.env file');
            process.exit(1);
        }

        // 2. Test database connection
        log.header('2. Testing Database Connection');

        const testQuery = await pool.query('SELECT NOW() as current_time, version() as db_version');
        
        if (testQuery.rows.length > 0) {
            const { current_time, db_version } = testQuery.rows[0];
            log.success('Database connection successful!');
            log.info(`Current time: ${current_time}`);
            log.info(`PostgreSQL version: ${db_version.split(',')[0]}`);
        }

        // 3. Check tables
        log.header('3. Checking Database Tables');

        const tablesQuery = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

        const expectedTables = ['users', 'announcement1', 'outages', 'service_requests'];
        const existingTables = tablesQuery.rows.map(row => row.table_name);

        expectedTables.forEach(table => {
            if (existingTables.includes(table)) {
                log.success(`Table '${table}' exists`);
            } else {
                log.warn(`Table '${table}' NOT FOUND`);
            }
        });

        if (existingTables.length === 0) {
            log.error('No tables found in database!');
            log.info('Run: node scripts/create-all-supabase-tables.js');
        }

        // 4. Check users table
        log.header('4. Checking Users Table');

        const usersQuery = await pool.query('SELECT COUNT(*) as count FROM users');
        const userCount = usersQuery.rows[0].count;
        
        log.info(`Total users: ${userCount}`);

        const adminQuery = await pool.query(
            "SELECT id, email, username, role FROM users WHERE role = 'admin' LIMIT 1"
        );

        if (adminQuery.rows.length > 0) {
            const admin = adminQuery.rows[0];
            log.success(`Admin user found: ${admin.email} (${admin.username})`);
        } else {
            log.warn('No admin user found');
            log.info('Run: node scripts/create-admin-supabase.js');
        }

        // 5. Check data in other tables
        log.header('5. Checking Data in Tables');

        const announcementsQuery = await pool.query('SELECT COUNT(*) as count FROM announcement1');
        log.info(`Announcements: ${announcementsQuery.rows[0].count}`);

        const outagesQuery = await pool.query('SELECT COUNT(*) as count FROM outages');
        log.info(`Outages: ${outagesQuery.rows[0].count}`);

        const serviceRequestsQuery = await pool.query('SELECT COUNT(*) as count FROM service_requests');
        log.info(`Service requests: ${serviceRequestsQuery.rows[0].count}`);

        // 6. Test connection pooling
        log.header('6. Testing Connection Pool');

        const poolStats = {
            totalCount: pool.totalCount,
            idleCount: pool.idleCount,
            waitingCount: pool.waitingCount
        };

        log.info(`Total connections: ${poolStats.totalCount}`);
        log.info(`Idle connections: ${poolStats.idleCount}`);
        log.info(`Waiting requests: ${poolStats.waitingCount}`);

        // 7. Summary
        log.header('7. Connection Summary');
        log.success('All checks passed! Backend is correctly connected to the database.');
        log.info('\nYou can now:');
        log.info('1. Start the backend: npm start');
        log.info('2. Test API: curl http://localhost:5000/api/test');
        log.info('3. Start frontend: npm run dev (in frontend/vite-project)');

        process.exit(0);

    } catch (error) {
        log.header('ERROR');
        log.error(`Connection failed: ${error.message}`);
        
        if (error.code === 'ECONNREFUSED') {
            log.error('Cannot connect to database server');
            log.info('Check if:');
            log.info('- Supabase project is active');
            log.info('- DB_HOST is correct');
            log.info('- DB_PORT is correct');
            log.info('- Your IP is not blocked');
        } else if (error.code === 'ENOTFOUND') {
            log.error('Database host not found');
            log.info('Check if DB_HOST is correct in .env');
        } else if (error.code === '28P01') {
            log.error('Authentication failed');
            log.info('Check if DB_USER and DB_PASSWORD are correct');
        } else if (error.code === '3D000') {
            log.error('Database does not exist');
            log.info('Check if DB_NAME is correct');
        }

        console.error('\nFull error:', error);
        process.exit(1);
    }
}

// Run tests
testConnection();
