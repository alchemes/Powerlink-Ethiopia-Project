require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function checkColumns() {
  try {
    console.log('Checking users table columns...\n');

    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'users'
      ORDER BY ordinal_position;
    `);

    console.log('Current columns in users table:');
    console.log('=====================================');
    result.rows.forEach(row => {
      console.log(`${row.column_name.padEnd(25)} | ${row.data_type.padEnd(20)} | Nullable: ${row.is_nullable}`);
    });

    console.log('\n=====================================');
    console.log(`Total columns: ${result.rows.length}`);

    // Check for required new columns
    const requiredColumns = [
      'bp_number',
      'city',
      'woreda',
      'subcity',
      'house_plot_number',
      'nearby_landmark',
      'account_type',
      'organization_name',
      'organization_type'
    ];

    console.log('\n\nChecking for required registration columns:');
    console.log('=====================================');
    
    const existingColumns = result.rows.map(r => r.column_name);
    let missingColumns = [];

    requiredColumns.forEach(col => {
      const exists = existingColumns.includes(col);
      console.log(`${col.padEnd(25)} | ${exists ? '✓ EXISTS' : '✗ MISSING'}`);
      if (!exists) missingColumns.push(col);
    });

    if (missingColumns.length > 0) {
      console.log('\n⚠️  WARNING: Missing columns detected!');
      console.log('You need to run the migration SQL:');
      console.log('File: backend/database/add_registration_fields.sql');
      console.log('\nOr run this SQL in Supabase:');
      console.log('=====================================');
      console.log(`
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS bp_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS city VARCHAR(100),
ADD COLUMN IF NOT EXISTS woreda VARCHAR(100),
ADD COLUMN IF NOT EXISTS subcity VARCHAR(100),
ADD COLUMN IF NOT EXISTS house_plot_number VARCHAR(100),
ADD COLUMN IF NOT EXISTS nearby_landmark VARCHAR(255),
ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'individual',
ADD COLUMN IF NOT EXISTS organization_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS organization_type VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_users_bp_number ON users(bp_number);
CREATE INDEX IF NOT EXISTS idx_users_city ON users(city);
CREATE INDEX IF NOT EXISTS idx_users_woreda ON users(woreda);
CREATE INDEX IF NOT EXISTS idx_users_subcity ON users(subcity);
CREATE INDEX IF NOT EXISTS idx_users_account_type ON users(account_type);
      `);
    } else {
      console.log('\n✓ All required columns exist!');
    }

    await pool.end();
  } catch (error) {
    console.error('Error checking columns:', error.message);
    process.exit(1);
  }
}

checkColumns();
