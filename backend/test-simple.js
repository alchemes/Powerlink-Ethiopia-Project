const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

console.log('\n=== Backend Connection Test ===\n');

// Check environment variables
console.log('1. Environment Variables:');
console.log('   DB_HOST:', process.env.DB_HOST);
console.log('   DB_PORT:', process.env.DB_PORT);
console.log('   DB_NAME:', process.env.DB_NAME);
console.log('   DB_USER:', process.env.DB_USER);
console.log('   DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'NOT SET');
console.log('   PORT:', process.env.PORT);

// Test database connection
console.log('\n2. Testing Database Connection...');

const pool = require('./config/database');

pool.query('SELECT NOW() as current_time, version() as db_version', (err, result) => {
    if (err) {
        console.log('   ERROR:', err.message);
        console.log('\n   Troubleshooting:');
        if (err.code === 'ECONNREFUSED') {
            console.log('   - Check if Supabase project is active');
            console.log('   - Verify DB_HOST is correct');
        } else if (err.code === '28P01') {
            console.log('   - Check DB_USER and DB_PASSWORD');
        } else if (err.code === 'ENOTFOUND') {
            console.log('   - Check if DB_HOST is correct');
        }
        process.exit(1);
    } else {
        console.log('   SUCCESS: Connected to database!');
        console.log('   Current time:', result.rows[0].current_time);
        console.log('   DB Version:', result.rows[0].db_version.split(',')[0]);
        
        // Check tables
        console.log('\n3. Checking Tables...');
        pool.query(`
            SELECT table_name FROM information_schema.tables 
            WHERE table_schema = 'public' ORDER BY table_name
        `, (err, result) => {
            if (err) {
                console.log('   ERROR:', err.message);
            } else {
                const tables = result.rows.map(r => r.table_name);
                console.log('   Tables found:', tables.length);
                tables.forEach(t => console.log('   -', t));
                
                if (tables.length === 0) {
                    console.log('\n   WARNING: No tables found!');
                    console.log('   Run: node scripts/create-all-supabase-tables.js');
                }
            }
            
            // Check users
            console.log('\n4. Checking Users...');
            pool.query('SELECT COUNT(*) as count FROM users', (err, result) => {
                if (err) {
                    console.log('   ERROR:', err.message);
                } else {
                    console.log('   Total users:', result.rows[0].count);
                }
                
                pool.end();
                console.log('\n=== Test Complete ===\n');
                process.exit(0);
            });
        });
    }
});
