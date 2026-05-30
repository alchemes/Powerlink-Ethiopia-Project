const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Get all active announcements (for home page)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id, 
        title, 
        content, 
        type, 
        priority,
        is_active,
        created_at,
        updated_at,
        start_at,
        expires_at
      FROM announcement1 
      WHERE is_active = true
        AND (start_at IS NULL OR start_at <= NOW())
        AND (expires_at IS NULL OR expires_at > NOW())
      ORDER BY priority DESC, created_at DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      announcement1: result.rows
    });
  } catch (error) {
    console.error('Error fetching announcements:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch announcements' 
    });
  }
});

// Get all announcements (for admin)
router.get('/admin', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.id, 
        a.title, 
        a.content, 
        a.type, 
        a.priority,
        a.is_active,
        a.created_at,
        a.updated_at,
        a.start_at,
        a.expires_at,
        u.username as created_by_username
      FROM announcement1 a
      LEFT JOIN users u ON a.created_by = u.id
      ORDER BY a.created_at DESC
    `);

    res.json({
      success: true,
      announcement1: result.rows
    });
  } catch (error) {
    console.error('Error fetching all announcements:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch announcements' 
    });
  }
});

// Create new announcement (admin only)
router.post('/', async (req, res) => {
  try {
    const { title, content, type = 'info', priority = 1, expires_at, created_by, start_date, start_time, start_at, is_active, target = 'all' } = req.body;

    // Validate required fields
    if (!title || !content) {
      return res.status(400).json({ 
        success: false, 
        error: 'Title and content are required' 
      });
    }

    // Construct start_at if start_date and start_time provided
    let startAtVal = null;
    if (start_at) startAtVal = start_at;
    else if (start_date && start_time) startAtVal = `${start_date}T${start_time}`;
    else if (start_date) startAtVal = `${start_date}T00:00:00`;

    const result = await pool.query(`
      INSERT INTO announcement1 (title, content, type, priority, start_at, expires_at, is_active, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, true), $8)
      RETURNING *
    `, [title, content, type, priority, startAtVal || null, expires_at || null, is_active, created_by || null]);

    const sse = require('../sse');
    const { sendEmailNotification } = require('../utils/mailer');
    
    // Create notifications for targeted users
    let userQuery = '';
    if (target === 'all') {
      userQuery = 'SELECT id, role, email FROM users';
    } else if (target === 'customers') {
      userQuery = "SELECT id, role, email FROM users WHERE role = 'customer'";
    } else if (target === 'special') {
      userQuery = "SELECT id, role, email FROM users WHERE role = 'business'";
    }

    if (userQuery) {
      const users = await pool.query(userQuery);
      for (const u of users.rows) {
        await pool.query(
          "INSERT INTO notifications (user_id, type, title, message) VALUES ($1, $2, $3, $4)",
          [u.id, type, title, content]
        );
        // Only send emails to customers
        if (u.role === 'customer' && u.email) {
            await sendEmailNotification(u.email, title, content);
        }
      }
    }

    // Broadcast via SSE
    let targetRole = null;
    if (target === 'customers') targetRole = 'customer';
    if (target === 'special') targetRole = 'business';
    
    sse.broadcast('notification', {
      type, title, message: content, time: new Date()
    }, null, targetRole);

    res.status(201).json({
      success: true,
      message: 'Announcement created successfully',
      announcement: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create announcement',
      details: error.message
    });
  }
});

// Update announcement (admin only)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, type, priority, is_active, expires_at, start_date, start_time, start_at } = req.body;

    let startAtVal = null;
    if (start_at) startAtVal = start_at;
    else if (start_date && start_time) startAtVal = `${start_date}T${start_time}`;
    else if (start_date) startAtVal = `${start_date}T00:00:00`;

    const result = await pool.query(`
      UPDATE announcement1 
      SET 
        title = COALESCE($1, title),
        content = COALESCE($2, content),
        type = COALESCE($3, type),
        priority = COALESCE($4, priority),
        is_active = COALESCE($5, is_active),
        start_at = COALESCE($6, start_at),
        expires_at = $7,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING *
    `, [title, content, type, priority, is_active, startAtVal, expires_at, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Announcement not found' 
      });
    }

    res.json({
      success: true,
      message: 'Announcement updated successfully',
      announcement: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating announcement:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update announcement' 
    });
  }
});

// Delete announcement (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM announcement1 WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Announcement not found' 
      });
    }

    res.json({
      success: true,
      message: 'Announcement deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting announcement:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete announcement' 
    });
  }
});

// Toggle announcement status (admin only)
router.patch('/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      UPDATE announcement1 
      SET 
        is_active = NOT is_active,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Announcement not found' 
      });
    }

    res.json({
      success: true,
      message: 'Announcement status updated successfully',
      announcement: result.rows[0]
    });
  } catch (error) {
    console.error('Error toggling announcement status:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update announcement status' 
    });
  }
});

module.exports = router;