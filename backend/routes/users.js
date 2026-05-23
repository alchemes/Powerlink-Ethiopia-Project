const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Get all users (for admin)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u."userID" AS id,
        u.email,
        u.username,
        cp.firstName AS first_name,
        cp.lastName AS last_name,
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

module.exports = router;