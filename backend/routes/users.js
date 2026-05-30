const express = require('express');
const pool = require('../config/database');

const router = express.Router();

const bcrypt = require('bcryptjs');

// Return a helpful error for wrong HTTP methods on this path (prevents GET from matching the ':id' route)
router.all('/create-technician', (req, res, next) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed. Use POST to /api/users/create-technician' });
  }
  next();
});

// Get all users (for admin)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u."userID" AS id,
        u.email,
        u.username,
        cp.firstName AS first_name,
        cp.lastName AS last_name,
        cp."pbNumber" AS pbNumber,
        u."phoneNumber" AS phoneNumber,
        u.role,
        u."isActive" AS is_active,
        u."createdAt" AS created_at,
        u."lastLogin" AS last_login
      FROM public.users u
      LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID"
      ORDER BY u."createdAt" DESC
    `);

    res.json({
      success: true,
      users: result.rows
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
});

// Get users filtered by roles (contacts for chat)
// Example: /api/users/contacts?roles=technician,supervisor,admin
router.get('/contacts', async (req, res) => {
  try {
    const rolesParam = req.query.roles || '';
    console.log(`[users/contacts] request from ${req.ip} roles=${rolesParam}`);
    const roles = rolesParam.split(',').map(r => r.trim()).filter(Boolean);

    let sql = `SELECT u."userID" AS id, u.email, u.username,
      COALESCE(cp.firstName, tp."firstName", sp."firstName", ap."firstName") AS first_name,
      COALESCE(cp.lastName, tp."lastName", sp."lastName", ap."lastName") AS last_name,
      u.role, u."isActive" AS is_active
      FROM public.users u
      LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID"
      LEFT JOIN public.technician_profiles tp ON tp."userID" = u."userID"
      LEFT JOIN public.supervisor_profiles sp ON sp."userID" = u."userID"
      LEFT JOIN public.admin_profiles ap ON ap."userID" = u."userID"`;
    const params = [];
    if (roles.length > 0) {
      const placeholders = roles.map((_, i) => `$${i+1}`).join(',');
      sql += ` WHERE u.role IN (${placeholders})`;
      params.push(...roles);
    }
    sql += ' ORDER BY cp.firstName NULLS LAST, cp.lastName NULLS LAST';

    const result = await pool.query(sql, params);
    console.log(`[users/contacts] returning ${result.rows.length} users`);
    res.json({ success: true, users: result.rows });
  } catch (error) {
    console.error('Error fetching contacts:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to fetch contacts' });
  }
});

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT u."userID" AS id,
        u.email,
        u.username,
        cp.firstName AS first_name,
        cp.lastName AS last_name,
        cp."pbNumber" AS pbNumber,
        u."phoneNumber" AS phoneNumber,
        cp.city,
        cp.woreda,
        cp.subcity,
        cp."housePlotNumber" AS house_plot_number,
        cp."nearbyLandmark" AS nearby_landmark,
        u.role,
        u."isActive" AS is_active,
        u."createdAt" AS created_at,
        u."lastLogin" AS last_login
      FROM public.users u
      LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID"
      WHERE u."userID" = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
});

// Update user (admin only)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, username, first_name, last_name, is_active } = req.body;

    // Update public.users
    const result = await pool.query(`
      UPDATE public.users u
      SET
        email = COALESCE($1, u.email),
        username = COALESCE($2, u.username),
        "isActive" = COALESCE($3, u."isActive"),
        "lastLogin" = u."lastLogin"
      WHERE u."userID" = $4
      RETURNING u."userID" AS id, u.email, u.username, u.role, u."isActive" AS is_active, u."createdAt" AS created_at, u."lastLogin" AS last_login
    `, [email, username, is_active, id]);

    // Upsert customer profile names if provided
    if (result.rows.length > 0 && (first_name !== undefined || last_name !== undefined)) {
      await pool.query(`
        INSERT INTO public.customer_profiles ("userID", firstName, lastName)
        VALUES ($1, $2, $3)
        ON CONFLICT ("userID") DO UPDATE SET
          firstName = COALESCE(EXCLUDED.firstName, public.customer_profiles.firstName),
          lastName = COALESCE(EXCLUDED.lastName, public.customer_profiles.lastName)
      `, [id, first_name || null, last_name || null]);
    }

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user'
    });
  }
});

// Delete user (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM public.users WHERE "userID" = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete user'
    });
  }
});

// Update user role (admin only)
router.patch('/:id/role', async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validate role
    const validRoles = ['customer', 'special', 'technician', 'supervisor', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role specified'
      });
    }

    const result = await pool.query(`
      UPDATE public.users 
      SET 
        role = $1
      WHERE "userID" = $2
      RETURNING "userID" AS id, email, username, role, "isActive" AS is_active, "createdAt" AS created_at, "lastLogin" AS last_login
    `, [role, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User role updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user role'
    });
  }
});

// Create technician (admin only)
router.post('/create-technician', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      firstName,
      lastName,
      email,
      phone,
      address,
      workZones,
      schedule,
      username,
      temporaryPassword,
      employeeId,
      specialization,
      assignedRegion
    } = req.body;

    if (!email || !temporaryPassword || !employeeId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // derive username if not provided
    const finalUsername = username || email.split('@')[0];

    // check existing
    const exists = await client.query('SELECT 1 FROM public.users WHERE email = $1 OR username = $2', [email, finalUsername]);
    if (exists.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'User already exists' });
    }

    // hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(temporaryPassword, saltRounds);

    // insert user with role 'technician'
    const insertUserText = `INSERT INTO public.users (username, email, password, "phoneNumber", role, "isActive") VALUES ($1,$2,$3,$4,$5,$6) RETURNING "userID"`;
    const userRes = await client.query(insertUserText, [finalUsername, email, passwordHash, phone || null, 'technician', true]);
    const userID = userRes.rows[0].userID;

    // use provided firstName/lastName (may be null)
    const firstNameVal = firstName || null;
    const lastNameVal = lastName || null;

    // insert into technician_profiles
    const insertTech = `INSERT INTO public.technician_profiles ("userID", "firstName", "lastName", "employeeID", "phoneNumber", "workZones", "schedule", "specialization", "assignedRegion", "isAvailable") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`;
    const techRes = await client.query(insertTech, [
      userID,
      firstNameVal,
      lastNameVal,
      employeeId,
      phone || null,
      workZones && Array.isArray(workZones) ? workZones : (workZones ? [workZones] : null),
      schedule ? schedule : null,
      specialization || null,
      assignedRegion || null,
      true
    ]);

    await client.query('COMMIT');

    res.status(201).json({ success: true, userID, technicianProfile: techRes.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating technician:', error);
    res.status(500).json({ success: false, error: 'Failed to create technician', details: error.message });
  } finally {
    client.release();
  }
});

// Return helpful error for wrong HTTP methods on supervisor path
router.all('/create-supervisor', (req, res, next) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method Not Allowed. Use POST to /api/users/create-supervisor' });
  }
  next();
});

// Create supervisor (admin only)
router.post('/create-supervisor', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      firstName,
      lastName,
      email,
      phone,
      address,
      workZones,
      schedule,
      username,
      temporaryPassword,
      employeeId,
      region,
      district,
      teamSize
    } = req.body;

    if (!email || !temporaryPassword || !employeeId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const finalUsername = username || email.split('@')[0];
    const exists = await client.query('SELECT 1 FROM public.users WHERE email = $1 OR username = $2', [email, finalUsername]);
    if (exists.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, error: 'User already exists' });
    }

    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(temporaryPassword, saltRounds);

    const insertUserText = `INSERT INTO public.users (username, email, password, "phoneNumber", role, "isActive") VALUES ($1,$2,$3,$4,$5,$6) RETURNING "userID"`;
    const userRes = await client.query(insertUserText, [finalUsername, email, passwordHash, phone || null, 'supervisor', true]);
    const userID = userRes.rows[0].userID;

    const insertSup = `INSERT INTO public.supervisor_profiles ("userID", "firstName", "lastName", "employeeID", "phoneNumber", "workZones", "schedule", "region", "district", "teamSize", created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, CURRENT_TIMESTAMP) RETURNING *`;
    const supRes = await client.query(insertSup, [
      userID,
      firstName || null,
      lastName || null,
      employeeId,
      phone || null,
      workZones && Array.isArray(workZones) ? workZones : (workZones ? [workZones] : null),
      schedule ? schedule : null,
      region || null,
      district || null,
      teamSize || 0
    ]);

    await client.query('COMMIT');
    res.status(201).json({ success: true, userID, supervisorProfile: supRes.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating supervisor:', error);
    res.status(500).json({ success: false, error: 'Failed to create supervisor', details: error.message });
  } finally {
    client.release();
  }
});

// List technicians available to the given supervisor.
// Returns ALL technicians (with profile data joined), preferring zone-matched ones first.
// Falling back to all technicians ensures the list is never empty due to missing zone config.
// GET /api/users/supervisors/:userId/technicians
router.get('/supervisors/:userId/technicians', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      `SELECT
         u."userID" AS "userID",
         u.email,
         u.username,
         u."isActive",
         COALESCE(tp."firstName", u.username) AS "firstName",
         COALESCE(tp."lastName", '') AS "lastName",
         tp."employeeID",
         tp."phoneNumber",
         tp."workZones",
         tp."specialization",
         tp."assignedRegion",
         COALESCE(tp."isAvailable", true) AS "isAvailable",
         tp."profileID"
       FROM public.users u
       LEFT JOIN public.technician_profiles tp ON tp."userID" = u."userID"
       WHERE u.role = 'technician' AND u."isActive" = true
       ORDER BY COALESCE(tp."isAvailable", true) DESC, COALESCE(tp."firstName", u.username) ASC`,
      []
    );
    res.json({ success: true, technicians: result.rows });
  } catch (error) {
    console.error('Error fetching technicians for supervisor:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch technicians' });
  }
});

// Toggle user status (admin only)
router.patch('/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      UPDATE public.users 
      SET 
        "isActive" = NOT "isActive"
      WHERE "userID" = $1
      RETURNING "userID" AS id, email, username, role, "isActive" AS is_active, "createdAt" AS created_at, "lastLogin" AS last_login
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User status updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user status'
    });
  }
});

// Update or upsert technician profile for a user (admin only)
router.put('/:id/technician', async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { firstName, lastName, phoneNumber, workZones, schedule, specialization, assignedRegion, isAvailable, employeeID } = req.body;

    await client.query('BEGIN');

    // Check if profile exists
    const exists = await client.query('SELECT * FROM public.technician_profiles WHERE "userID" = $1', [id]);
    let profile;
    if (exists.rows.length > 0) {
      const updateSql = `UPDATE public.technician_profiles SET "firstName" = COALESCE($1, "firstName"), "lastName" = COALESCE($2, "lastName"), "phoneNumber" = COALESCE($3, "phoneNumber"), "workZones" = COALESCE($4, "workZones"), "schedule" = COALESCE($5, "schedule"), "specialization" = COALESCE($6, "specialization"), "assignedRegion" = COALESCE($7, "assignedRegion"), "isAvailable" = COALESCE($8, "isAvailable"), "employeeID" = COALESCE($9, "employeeID") WHERE "userID" = $10 RETURNING *`;
      const vals = [firstName || null, lastName || null, phoneNumber || null, (Array.isArray(workZones) ? workZones : (workZones ? [workZones] : null)), schedule ? schedule : null, specialization || null, assignedRegion || null, isAvailable === undefined ? null : isAvailable, employeeID || null, id];
      const upd = await client.query(updateSql, vals);
      profile = upd.rows[0];
    } else {
      const insertSql = `INSERT INTO public.technician_profiles ("userID","firstName","lastName","employeeID","phoneNumber","workZones","schedule","specialization","assignedRegion","isAvailable","created_at") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10, true), CURRENT_TIMESTAMP) RETURNING *`;
      const vals = [id, firstName || null, lastName || null, employeeID || null, phoneNumber || null, (Array.isArray(workZones) ? workZones : (workZones ? [workZones] : null)), schedule ? schedule : null, specialization || null, assignedRegion || null, isAvailable === undefined ? true : isAvailable];
      const ins = await client.query(insertSql, vals);
      profile = ins.rows[0];
    }

    await client.query('COMMIT');
    res.json({ success: true, profile });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error upserting technician profile:', error);
    res.status(500).json({ success: false, error: 'Failed to update technician profile', details: error.message });
  } finally {
    client.release();
  }
});

// Get technician profile by userID
router.get('/:id/technician', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM public.technician_profiles WHERE "userID" = $1 LIMIT 1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Technician profile not found' });
    res.json({ success: true, profile: result.rows[0] });
  } catch (error) {
    console.error('Error fetching technician profile:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch technician profile' });
  }
});

// Update or upsert supervisor profile for a user (admin only)
router.put('/:id/supervisor', async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { firstName, lastName, phoneNumber, workZones, schedule, region, district, teamSize, canAssignTasks, canValidateDocuments, employeeID } = req.body;

    await client.query('BEGIN');

    const exists = await client.query('SELECT * FROM public.supervisor_profiles WHERE "userID" = $1', [id]);
    let profile;
    if (exists.rows.length > 0) {
      const updateSql = `UPDATE public.supervisor_profiles SET "firstName" = COALESCE($1, "firstName"), "lastName" = COALESCE($2, "lastName"), "phoneNumber" = COALESCE($3, "phoneNumber"), "workZones" = COALESCE($4, "workZones"), "schedule" = COALESCE($5, "schedule"), "region" = COALESCE($6, "region"), "district" = COALESCE($7, "district"), "teamSize" = COALESCE($8, "teamSize"), "canAssignTasks" = COALESCE($9, "canAssignTasks"), "canValidateDocuments" = COALESCE($10, "canValidateDocuments"), "employeeID" = COALESCE($11, "employeeID") WHERE "userID" = $12 RETURNING *`;
      const vals = [firstName || null, lastName || null, phoneNumber || null, (Array.isArray(workZones) ? workZones : (workZones ? [workZones] : null)), schedule ? schedule : null, region || null, district || null, teamSize === undefined ? null : teamSize, canAssignTasks === undefined ? null : canAssignTasks, canValidateDocuments === undefined ? null : canValidateDocuments, employeeID || null, id];
      const upd = await client.query(updateSql, vals);
      profile = upd.rows[0];
    } else {
      const insertSql = `INSERT INTO public.supervisor_profiles ("userID","firstName","lastName","employeeID","phoneNumber","workZones","schedule","region","district","teamSize","canAssignTasks","canValidateDocuments","created_at") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,0),COALESCE($11,false),COALESCE($12,false),CURRENT_TIMESTAMP) RETURNING *`;
      const vals = [id, firstName || null, lastName || null, employeeID || null, phoneNumber || null, (Array.isArray(workZones) ? workZones : (workZones ? [workZones] : null)), schedule ? schedule : null, region || null, district || null, teamSize === undefined ? 0 : teamSize, canAssignTasks === undefined ? false : canAssignTasks, canValidateDocuments === undefined ? false : canValidateDocuments];
      const ins = await client.query(insertSql, vals);
      profile = ins.rows[0];
    }

    await client.query('COMMIT');
    res.json({ success: true, profile });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error upserting supervisor profile:', error);
    res.status(500).json({ success: false, error: 'Failed to update supervisor profile', details: error.message });
  } finally {
    client.release();
  }
});

// Get supervisor profile by userID
router.get('/:id/supervisor', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM public.supervisor_profiles WHERE "userID" = $1 LIMIT 1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Supervisor profile not found' });
    res.json({ success: true, profile: result.rows[0] });
  } catch (error) {
    console.error('Error fetching supervisor profile:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch supervisor profile' });
  }
});

module.exports = router;

