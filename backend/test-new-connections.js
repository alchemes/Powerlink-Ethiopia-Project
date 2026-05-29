// Test script to verify new_connection_requests table exists and is accessible
const pool = require('./config/database');

async function testNewConnectionsTable() {
  try {
    console.log('Testing new_connection_requests table...\n');

    // Check if table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'new_connection_requests'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.error('❌ Table new_connection_requests does NOT exist!');
      console.log('\n📝 Please run this SQL in your Supabase SQL Editor:');
      console.log('   backend/database/create_new_connection_requests.sql\n');
      process.exit(1);
    }

    console.log('✅ Table new_connection_requests exists');

    // Check table structure
    const columnsCheck = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public' 
      AND table_name = 'new_connection_requests'
      ORDER BY ordinal_position;
    `);

    console.log('\n📋 Table columns:');
    columnsCheck.rows.forEach(col => {
      console.log(`   - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });

    // Try to insert a test record
    console.log('\n🧪 Testing insert...');
    const testInsert = await pool.query(`
      INSERT INTO public.new_connection_requests (
        ticket_id,
        user_id,
        full_name,
        phone,
        city,
        subcity,
        woreda,
        house_number,
        tariff_plan,
        documents,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [
      'TEST-' + Date.now(),
      null,
      'Test User',
      '0911234567',
      'Addis Ababa',
      'Bole',
      '03',
      '123',
      'residential-low',
      JSON.stringify([]),
      'pending'
    ]);

    console.log('✅ Test insert successful!');
    console.log('   Record ID:', testInsert.rows[0].id);

    // Clean up test record
    await pool.query('DELETE FROM public.new_connection_requests WHERE id = $1', [testInsert.rows[0].id]);
    console.log('✅ Test record cleaned up');

    console.log('\n✅ All tests passed! The table is ready to use.\n');
    process.exit(0);

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

testNewConnectionsTable();
