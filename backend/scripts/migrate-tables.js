#!/usr/bin/env node

/**
 * Database Migration Script
 * Creates all required tables in Supabase PostgreSQL database
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { Pool } = require('pg');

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

// SQL statements to create tables
const migrations = [
    {
        name: 'Create users table',
        sql: `
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                username VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                first_name VARCHAR(100),
                last_name VARCHAR(100),
                role VARCHAR(50) DEFAULT 'customer',
                phone VARCHAR(20),
                address TEXT,
                is_active BOOLEAN DEFAULT true,
                email_verified BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `
    },
    {
        name: 'Create indexes for users table',
        sql: `
            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
            CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
            CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
            CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
        `
    },
    {
        name: 'Create announcement1 table',
        sql: `
            CREATE TABLE IF NOT EXISTS announcement1 (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                content TEXT NOT NULL,
                type VARCHAR(50) DEFAULT 'info',
                priority INTEGER DEFAULT 1,
                is_active BOOLEAN DEFAULT true,
                created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                start_at TIMESTAMP NULL,
                expires_at TIMESTAMP NULL
            );
        `
    },
    {
        name: 'Create indexes for announcement1 table',
        sql: `
            CREATE INDEX IF NOT EXISTS idx_announcement1_type ON announcement1(type);
            CREATE INDEX IF NOT EXISTS idx_announcement1_created_at ON announcement1(created_at);
            CREATE INDEX IF NOT EXISTS idx_announcement1_active ON announcement1(is_active);
            CREATE INDEX IF NOT EXISTS idx_announcement1_priority ON announcement1(priority);
        `
    },
    {
        name: 'Create outages table',
        sql: `
            CREATE TABLE IF NOT EXISTS outages (
                id SERIAL PRIMARY KEY,
                location VARCHAR(255) NOT NULL,
                coordinates JSONB,
                outage_type VARCHAR(100),
                reason VARCHAR(255),
                description TEXT,
                estimated_affected VARCHAR(50),
                urgency VARCHAR(50) DEFAULT 'medium',
                status VARCHAR(50) DEFAULT 'pending',
                reported_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `
    },
    {
        name: 'Create indexes for outages table',
        sql: `
            CREATE INDEX IF NOT EXISTS idx_outages_status ON outages(status);
            CREATE INDEX IF NOT EXISTS idx_outages_urgency ON outages(urgency);
            CREATE INDEX IF NOT EXISTS idx_outages_reported_by ON outages(reported_by);
            CREATE INDEX IF NOT EXISTS idx_outages_created_at ON outages(created_at);
        `
    },
    {
        name: 'Create service_requests table',
        sql: `
            CREATE TABLE IF NOT EXISTS service_requests (
                id SERIAL PRIMARY KEY,
                ticket_id VARCHAR(50) UNIQUE NOT NULL,
                service_type VARCHAR(100) NOT NULL,
                full_name VARCHAR(255) NOT NULL,
                phone VARCHAR(20) NOT NULL,
                city VARCHAR(100),
                woreda VARCHAR(100),
                subcity VARCHAR(100),
                house_plot_number VARCHAR(100),
                nearby_landmark VARCHAR(255),
                full_address TEXT NOT NULL,
                documents JSONB,
                status VARCHAR(50) DEFAULT 'pending',
                priority VARCHAR(50) DEFAULT 'medium',
                assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
                supervisor_notes TEXT,
                created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `
    },
    {
        name: 'Create indexes for service_requests table',
        sql: `
            CREATE INDEX IF NOT EXISTS idx_service_requests_ticket_id ON service_requests(ticket_id);
            CREATE INDEX IF NOT EXISTS idx_service_requests_status ON service_requests(status);
            CREATE INDEX IF NOT EXISTS idx_service_requests_priority ON service_requests(priority);
            CREATE INDEX IF NOT EXISTS idx_service_requests_service_type ON service_requests(service_type);
            CREATE INDEX IF NOT EXISTS idx_service_requests_created_by ON service_requests(created_by);
            CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_to ON service_requests(assigned_to);
            CREATE INDEX IF NOT EXISTS idx_service_requests_created_at ON service_requests(created_at);
        `
    }
];

async function runMigrations() {
    const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: false
    });

    log.header('=== PowerLink Database Migration ===\n');

    try {
        log.info('Connecting to database...');
        await pool.query('SELECT NOW()');
        log.success('Connected to database\n');

        log.header('Running Migrations');

        for (const migration of migrations) {
            try {
                log.info(`Running: ${migration.name}`);
                await pool.query(migration.sql);
                log.success(`Completed: ${migration.name}`);
            } catch (error) {
                log.error(`Failed: ${migration.name}`);
                console.error('Error:', error.message);
                throw error;
            }
        }

        // Verify tables were created
        log.header('Verifying Tables');

        const result = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

        const tables = result.rows.map(row => row.table_name);
        const expectedTables = ['announcement1', 'outages', 'service_requests', 'users'];

        log.info(`Found ${tables.length} tables:\n`);
        tables.forEach(table => {
            const isExpected = expectedTables.includes(table);
            const symbol = isExpected ? '✓' : '?';
            console.log(`  ${symbol} ${table}`);
        });

        // Check row counts
        log.header('Table Statistics');

        for (const table of tables) {
            const countResult = await pool.query(`SELECT COUNT(*) FROM ${table}`);
            const count = countResult.rows[0].count;
            console.log(`  ${table}: ${count} rows`);
        }

        log.header('Migration Summary');
        log.success('All tables created successfully!');
        log.info('\nNext steps:');
        log.info('1. Create admin user: node scripts/create-admin-supabase.js');
        log.info('2. Start backend: npm start');
        log.info('3. Test connection: curl http://localhost:5000/api/test');

        await pool.end();
        process.exit(0);

    } catch (error) {
        log.header('Migration Failed');
        log.error(`Error: ${error.message}`);
        console.error('\nFull error:', error);
        
        if (error.code === 'ECONNREFUSED') {
            log.error('Cannot connect to database');
            log.info('Check if:');
            log.info('- Supabase project is active');
            log.info('- DB_HOST is correct');
            log.info('- DB_PASSWORD is correct');
        }

        await pool.end();
        process.exit(1);
    }
}

// Run migrations
runMigrations();
