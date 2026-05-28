const pool = require('./config/database');

(async () => {
  try {
    const q = `SELECT 
      sr.id,
      sr.ticket_id,
      sr.service_type,
      sr.full_name,
      sr.phone,
      sr.city,
      sr.woreda,
      sr.subcity,
      sr.full_address,
      sr.documents,
      sr.status,
      sr.priority,
      sr.assigned_to,
      sr.supervisor_notes,
      sr.created_at,
      sr.updated_at,
      COALESCE(u.first_name, u.firstname, u."firstName", u.username) AS requested_by_name,
      u.email AS requested_by_email,
      u."userID" AS requested_by_id
    FROM service_requests sr
    LEFT JOIN public.users u ON (sr.created_by = u."userID" OR sr.created_by = u.id)
    ORDER BY created_at DESC
    LIMIT 5`;

    const res = await pool.query(q);
    console.log('rows:', res.rows.length);
    console.dir(res.rows, { depth: 2 });
    process.exit(0);
  } catch (err) {
    console.error('ERROR:', err && err.stack ? err.stack : err);
    process.exit(1);
  }
})();
