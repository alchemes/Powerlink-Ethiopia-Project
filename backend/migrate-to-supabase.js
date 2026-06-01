const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

// Force reload environment variables
delete require.cache[require.resolve('dotenv')];
require('dotenv').config({ path: path.join(__dirname, '.env') });

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
  console.error('❌ Error: DATABASE_URL environment variable is not defined in backend/.env');
  process.exit(1);
}

console.log('Connecting to database...');
const isSupabase = dbUrl.includes('supabase.co') || dbUrl.includes('supabase.com');

const pool = new Pool({
  connectionString: dbUrl,
  ssl: isSupabase ? { rejectUnauthorized: false } : false,
});

async function runMigration() {
  try {
    // Locate migrate_local.sql (in root directory of workspace)
    const sqlPath = path.join(__dirname, '..', 'migrate_local.sql');
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`Migration SQL file not found at ${sqlPath}`);
    }

    console.log(`Reading SQL file from ${sqlPath}...`);
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    console.log('Executing SQL migration script on Supabase database...');
    // We execute the migration SQL. 
    // Since it contains multiple statements, node-postgres pool.query() supports 
    // running multiple statements separated by semicolons in a single call.
    await pool.query(sqlContent);

    console.log('✅ Database migration completed successfully! All tables, enums, indexes, and seed data have been set up.');
  } catch (error) {
    console.error('❌ Database migration failed:', error.message);
    if (error.stack) {
      console.error(error.stack);
    }
  } finally {
    await pool.end();
  }
}

runMigration();
