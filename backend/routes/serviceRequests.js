const express = require('express');
const pool = require('../config/database');
const router = express.Router();

// Get all service requests (for supervisor dashboard)
router.get('/', async (req, res) => {
  try {
    const { status, priority } = req.query;

    const query = `
      SELECT 
        sr.id,
        sr.ticket_id,
        sr.service_type,
        sr.full_name,
        sr.phone,
        sr.city,
        sr.woreda,
        sr.subcity AS subcity,
        sr.subcity AS kebele,
        sr.house_plot_number,
        sr.nearby_landmark,
        sr.full_address,
        sr.documents,
        sr.status,
        sr.priority,
        sr.supervisor_notes,
        sr.created_at,
        sr.updated_at,
        COALESCE(u1.username, u1.first_name, u1.firstname, u1."firstName") as created_by_username,
        COALESCE(u2.username, u2.first_name, u2.firstname, u2."firstName") as assigned_to_username
      FROM service_requests sr
      LEFT JOIN users u1 ON (sr.created_by = u1.id OR sr.created_by = u1."userID")
      LEFT JOIN users u2 ON (sr.assigned_to = u2.id OR sr.assigned_to = u2."userID")
      ORDER BY 
        CASE sr.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
        sr.created_at ASC
    `;

    const result = await pool.query(query);

    res.json({ success: true, requests: result.rows });
  } catch (error) {
    console.error('Error fetching service requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch service requests' });
  }
});

// Get pending service requests (for supervisor dashboard)
router.get('/pending', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        sr.id,
        sr.ticket_id,
        sr.service_type,
        sr.full_name,
        sr.phone,
        sr.city,
        sr.woreda,
        sr.subcity AS subcity,
        sr.subcity AS kebele,
        sr.full_address,
        sr.documents,
        sr.status,
        sr.priority,
        sr.created_at
      FROM service_requests sr
      WHERE sr.status IN ('pending', 'under_review')
      ORDER BY 
        CASE sr.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
        sr.created_at ASC
    `);

    res.json({ success: true, requests: result.rows });
  } catch (error) {
    console.error('Error fetching pending service requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch pending service requests' });
  }
});

// Create new service request (from customer)
router.post('/', async (req, res) => {
  try {
    const {
      ticketId,
      serviceType,
      fullName,
      phone,
      city,
      woreda,
      kebele,
      housePlotNumber,
      nearbyLandmark,
      fullAddress,
      documents,
      createdBy
    } = req.body;

    // Accept subCity (camelCase) or subcity/sniff kebele
    const subCity = req.body.subCity || req.body.subcity || kebele || null;
    // Accept bpNumber / pbNumber for services that require it
    const bpNumber = req.body.bpNumber || req.body.pbNumber || null;

    // Validate required fields
    if (!ticketId || !serviceType || !fullName || !phone || !city || !woreda || !subCity || !fullAddress) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    // Certain service types require a BP/PB number
    // Note: tariff-change no longer requires a BP/PB number
    const requiresBp = ['name-change', 'relocation', 'meter-separation'];
    if (requiresBp.includes(serviceType) && !bpNumber) {
      return res.status(400).json({ success: false, error: 'bpNumber is required for selected service type' });
    }

    // If createdBy is provided, validate submitted bpNumber matches registered pbNumber (if present)
    if (createdBy && bpNumber) {
      try {
        const r = await pool.query('SELECT cp."pbNumber" AS pb_number FROM public.customer_profiles cp WHERE cp."userID" = $1 LIMIT 1', [createdBy]);
        const registered = (r.rows[0] && r.rows[0].pb_number) ? r.rows[0].pb_number : null;
        if (registered && String(bpNumber).trim() !== String(registered).trim()) {
          return res.status(403).json({ success: false, error: 'Submitted bpNumber does not match your registered PB number' });
        }
      } catch (e) {
        console.warn('Failed to validate bpNumber against customer_profiles:', e && e.message ? e.message : e);
      }
    }

    // Validate documents are provided for services that require them
    // Tariff-change does not require uploaded documents
    if (serviceType !== 'tariff-change' && (!documents || !Array.isArray(documents) || documents.length === 0)) {
      return res.status(400).json({ success: false, error: 'At least one document is required' });
    }

    const result = await pool.query(`
      INSERT INTO service_requests (
        ticket_id,
        service_type,
        full_name,
        phone,
        city,
        woreda,
        subcity,
        house_plot_number,
        nearby_landmark,
        full_address,
        pb_number,
        documents,
        status,
        priority,
        created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending', 'medium', $12)
      RETURNING *
    `, [
        ticketId,
        serviceType,
        fullName,
        phone,
        city,
        woreda,
        subCity,
        housePlotNumber || null,
        nearbyLandmark || null,
        fullAddress,
        bpNumber || null,
        JSON.stringify(documents),
        createdBy || null
    ]);

    const created = result.rows[0];

    // If this was a tariff-change request, attempt to persist a row into tariff_change_requests table
    try {
      const tariffDetails = req.body.details || req.body.tariffChange || null;
      if ((serviceType === 'tariff-change' || serviceType === 'tariff_change') && tariffDetails) {
        try {
          await pool.query(
            `INSERT INTO tariff_change_requests (ticket_id, user_id, current_tariff, requested_tariff, details, status, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [created.ticket_id || created.ticketid || String(created.id || ''), created.created_by || created.userid || null, tariffDetails.currentTariff || tariffDetails.current_tariff || null, tariffDetails.requestedTariff || tariffDetails.requested_tariff || null, JSON.stringify(tariffDetails || {})]
          );
        } catch (e) {
          console.warn('Failed to insert into tariff_change_requests:', e && e.message ? e.message : e);
        }
      }
    } catch (e) {
      console.warn('tariff_change_requests persistence skipped due to error:', e && e.message ? e.message : e);
    }

    // Find supervisors responsible for this subCity (workZones array)
    let supervisorIds = [];
    try {
      const supQ = await pool.query(`SELECT sp."userID" FROM public.supervisor_profiles sp WHERE $1 = ANY(sp."workZones")`, [subCity]);
      supervisorIds = (supQ.rows || []).map(r => r.userid || r.userID).filter(Boolean);
    } catch (e) {
      console.warn('Failed to query supervisors for subCity routing:', e && e.message ? e.message : e);
    }

    // Broadcast to any subscribed supervisor clients that a new request arrived (include target supervisors)
    try {
      const sse = require('../sse');
      sse.broadcast('new-request', { request: created, supervisors: supervisorIds });
    } catch (ignore) {}

    res.status(201).json({ success: true, message: 'Service request created successfully and sent to supervisor for review', request: created, supervisors: supervisorIds });
  } catch (error) {
    console.error('Error creating service request:', error);

    // Handle duplicate ticket_id error
    if (error.code === '23505') {
      return res.status(400).json({ success: false, error: 'Ticket ID already exists' });
    }

    res.status(500).json({ success: false, error: 'Failed to create service request' });
  }
});

// Update service request status (for supervisor)
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, supervisorNotes, assignedTo } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const updates = ['status = $1', 'updated_at = CURRENT_TIMESTAMP'];
    const params = [status];
    let paramCount = 2;

    if (supervisorNotes !== undefined) {
      updates.push(`supervisor_notes = $${paramCount}`);
      params.push(supervisorNotes);
      paramCount++;
    }

    if (assignedTo !== undefined) {
      // Require supervisorUserId in body to authorize assignment
      const supervisorUserId = req.body.supervisorUserId;
      if (!supervisorUserId) {
        return res.status(400).json({ success: false, error: 'supervisorUserId is required to assign a technician' });
      }

      // Check that the technician belongs to the supervisor by overlapping workZones
      try {
        const check = await pool.query(
          `SELECT 1 FROM public.technician_profiles tp
           WHERE tp."userID" = $1
             AND tp."workZones" && (
               SELECT sp."workZones" FROM public.supervisor_profiles sp WHERE sp."userID" = $2
             ) LIMIT 1`,
          [assignedTo, supervisorUserId]
        );
        if (check.rows.length === 0) {
          return res.status(403).json({ success: false, error: 'Technician not in your work zones' });
        }
      } catch (err) {
        console.error('Error checking technician workZones:', err);
        return res.status(500).json({ success: false, error: 'Failed to verify technician assignment' });
      }

      updates.push(`assigned_to = $${paramCount}`);
      params.push(assignedTo);
      paramCount++;
    }

    params.push(id);

    const result = await pool.query(`
      UPDATE service_requests 
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Service request not found' });
    }

    res.json({ success: true, message: 'Service request status updated successfully', request: result.rows[0] });
  } catch (error) {
    console.error('Error updating service request status:', error);
    res.status(500).json({ success: false, error: 'Failed to update service request status' });
  }
});

// Get service request by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        sr.*, 
        u1.username as created_by_username, 
        u2.username as assigned_to_username
      FROM service_requests sr
      LEFT JOIN users u1 ON sr.created_by = u1.id
      LEFT JOIN users u2 ON sr.assigned_to = u2.id
      WHERE sr.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Service request not found' });
    }

    res.json({ success: true, request: result.rows[0] });
  } catch (error) {
    console.error('Error fetching service request:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch service request' });
  }
});

module.exports = router;

