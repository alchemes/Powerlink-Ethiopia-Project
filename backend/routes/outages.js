const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Get all outages (for map display)
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        id, 
        location AS address, 
        description, 
        outage_type, 
        urgency, 
        status,
        coordinates,
        estimated_affected,
        created_at,
        updated_at
      FROM outages 
      WHERE status != 'resolved'
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      outages: result.rows.map(r => {
          let lat = null, lng = null;
          try {
              if (r.coordinates) {
                  const coords = JSON.parse(r.coordinates);
                  lat = coords.lat || null;
                  lng = coords.lng || null;
              }
          } catch(e) {}
          return {
              ...r,
              title: r.description ? r.description.substring(0, 50) + '...' : 'Outage',
              latitude: lat,
              longitude: lng
          };
      })
    });
  } catch (error) {
    console.error('Error fetching outages:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch outages' 
    });
  }
});

// Get outages reported by a specific user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(`
      SELECT 
        id, 
        location AS address, 
        description, 
        outage_type, 
        urgency, 
        status,
        coordinates,
        estimated_affected,
        created_at,
        updated_at
      FROM outages 
      WHERE reported_by = $1
      ORDER BY created_at DESC
    `, [userId]);

    res.json({
      success: true,
      outages: result.rows.map(r => {
          let lat = null, lng = null;
          try {
              if (r.coordinates) {
                  const coords = JSON.parse(r.coordinates);
                  lat = coords.lat || null;
                  lng = coords.lng || null;
              }
          } catch(e) {}
          return {
              ...r,
              title: r.description ? r.description.substring(0, 50) + '...' : 'Outage',
              latitude: lat,
              longitude: lng
          };
      })
    });
  } catch (error) {
    console.error('Error fetching user outages:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch user outages' 
    });
  }
});

// Create new outage report
router.post('/', async (req, res) => {
  try {
    const { 
      title, 
      description, 
      outage_type, 
      urgency, 
      latitude, 
      longitude, 
      address, 
      estimated_affected,
      reason,
      reported_by 
    } = req.body;

    // Validate required fields
    if (!title || !description || !address) {
      return res.status(400).json({ 
        success: false, 
        error: 'Title, description, and address are required' 
      });
    }

    let overrideUrgency = urgency;
    if (reported_by) {
      try {
        const uRes = await pool.query('SELECT role FROM public.users WHERE "userID" = $1 LIMIT 1', [reported_by]);
        if (uRes.rows.length > 0 && uRes.rows[0].role === 'business') {
          overrideUrgency = 'high';
        }
      } catch (e) {
        console.warn('Failed to check user role for outage urgency mapping:', e.message);
      }
    }

    const result = await pool.query(`
      INSERT INTO outages (
        title, 
        description, 
        outage_type, 
        urgency, 
        latitude, 
        longitude, 
        address, 
        estimated_affected,
        reason,
        reported_by,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'pending')
      RETURNING *
    `, [
      title, 
      description, 
      outage_type, 
      overrideUrgency, 
      latitude, 
      longitude, 
      address, 
      estimated_affected,
      reason,
      reported_by
    ]);

    res.status(201).json({
      success: true,
      message: 'Outage report created successfully',
      outage: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating outage report:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create outage report' 
    });
  }
});

// Update outage status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, technician_notes } = req.body;

    const result = await pool.query(`
      UPDATE outages 
      SET 
        status = $1,
        technician_notes = COALESCE($2, technician_notes),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `, [status, technician_notes, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Outage report not found' 
      });
    }

    res.json({
      success: true,
      message: 'Outage status updated successfully',
      outage: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating outage status:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update outage status' 
    });
  }
});

module.exports = router;