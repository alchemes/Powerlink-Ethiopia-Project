const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: false
});

async function checkTables() {
    try {
        console.log('Connecting to database...');
        
        const result = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

        console.log('\n=== Tables Found ===\n');
        
        if (result.rows.length === 0) {
            console.log('No tables found in database!');
            console.log('\nYou need to create tables by running:');
            console.log('1. Go to Supabase SQL Editor');
            console.log('2. Copy content from SUPABASE_TABLES.sql');
            console.log('3. Paste and click Run');
        } else {
            result.rows.forEach((row, index) => {
                console.log(`${index + 1}. ${row.table_name}`);
            });
            
            console.log(`\nTotal tables: ${result.rows.length}`);
            
            // Check row counts
            console.log('\n=== Row Counts ===\n');
            for (const row of result.rows) {
                const countResult = await pool.query(`SELECT COUNT(*) FROM ${row.table_name}`);
                console.log(`${row.table_name}: ${countResult.rows[0].count} rows`);
            }
        }
        
        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkTables();
