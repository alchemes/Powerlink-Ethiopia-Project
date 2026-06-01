const { Pool } = require('pg');

// Force reload environment variables
delete require.cache[require.resolve('dotenv')];
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Determine if we're using Supabase pooler or direct connection
const dbHost = process.env.DB_HOST || '';
const dbUrl = process.env.DATABASE_URL || '';
const isSupabasePooler = dbHost.includes('pooler.supabase.com') || dbUrl.includes('pooler.supabase.com');
const isSupabaseDirect = (dbHost.includes('supabase.co') || dbUrl.includes('supabase.co')) && !isSupabasePooler;

// Connection configuration
const connectionConfig = process.env.DATABASE_URL ? {
  connectionString: process.env.DATABASE_URL,
  ssl: (isSupabaseDirect || isSupabasePooler || dbUrl.includes('supabase')) ? { rejectUnauthorized: false } : false
} : {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Pooler doesn't need SSL, direct connection does
  ssl: isSupabaseDirect ? { rejectUnauthorized: false } : false
};

const pool = new Pool({
  ...connectionConfig,
  max: 20,                  // max connections in pool (default 10 is too low under load)
  min: 2,                   // keep 2 connections warm at all times
  idleTimeoutMillis: 30000, // close idle connections after 30s
  connectionTimeoutMillis: 5000, // fail fast if no connection available within 5s
  statement_timeout: 30000, // kill queries running longer than 30s
});

// Test the connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Database connection error:', err);
});

module.exports = pool;