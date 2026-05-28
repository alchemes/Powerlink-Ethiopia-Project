const pool = require('../config/database');

(async () => {
  try {
    const res = await pool.query(`SELECT id, transaction_reference, chapa_reference, status, created_at FROM payments ORDER BY created_at DESC LIMIT 20`);
    console.log('Recent payments:');
    console.table(res.rows);
  } catch (e) {
    console.error('Query failed', e && e.stack ? e.stack : e);
    process.exit(1);
  } finally {
    process.exit(0);
  }
})();
