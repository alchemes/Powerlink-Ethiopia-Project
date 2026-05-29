const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Create new connection request
router.post('/', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const {
      ticketId,
      userId,
      fullName,
      phone,
      city,
      subCity,
      woreda,
      houseNumber,
      tariffPlan,
      documents
    } = req.body;

    await client.query('BEGIN');

    // Step 1: Create ServiceRequest entry first
    // Save full request details as JSON in the legacy description column
    const descriptionObj = {
      fullName,
      phone,
      city,
      subCity,
      woreda,
      houseNumber,
      tariffPlan,
      documents: documents || []
    };

    // Use a default location (Addis Ababa coordinates) - can be updated later
    const serviceRequestResult = await client.query(`
      INSERT INTO public."ServiceRequest" (
        requesttype,
        location,
        status,
        priority,
        userid,
        description,
        submissiondate
      ) VALUES (
        'NewConnection',
        ST_SetSRID(ST_MakePoint(38.7578, 9.0320), 4326)::geography,
        'Pending',
        'Normal',
        $1,
        $2,
        NOW()
      )
      RETURNING ticketid
    `, [
      userId,
      JSON.stringify(descriptionObj)
    ]);

    const serviceRequestId = serviceRequestResult.rows[0].ticketID;

    // Step 2: Insert into new_connection_requests table
    const result = await client.query(`
      INSERT INTO public.new_connection_requests (
        service_request_id,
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
        status,
        created_at,
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
      RETURNING *
    `, [
      serviceRequestId,
      String(serviceRequestId),
      userId,
      fullName,
      phone,
      city,
      subCity,
      woreda,
      houseNumber,
      tariffPlan,
      JSON.stringify(documents || []),
      'pending'
    ]);

    const newConnectionId = result.rows[0].id;

    // Step 3: Save each document to the Document table
    // Use the ServiceRequest ticketID as the requestID
    if (documents && Array.isArray(documents) && documents.length > 0) {
      for (const doc of documents) {
        // Extract file info from document metadata
        const fileName = doc.storedName || doc.originalName || doc.filename || 'unknown';
        const fileType = doc.type || doc.mimetype || doc.fileType || 'application/octet-stream';
        const filePath = doc.path || doc.filepath || '';

        await client.query(
          `INSERT INTO public."Document" (
              filename,
              filetype,
              filepath,
              requestid,
              validationstatus,
              uploaddate
            ) VALUES ($1, $2, $3, $4, $5, NOW())`,
            [fileName, fileType, filePath, serviceRequestId, 'Pending']
        );
      }
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'New connection request created successfully',
      data: {
        ...result.rows[0],
        serviceRequestId: serviceRequestId
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating new connection request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create new connection request',
      details: error.message
    });
  } finally {
    client.release();
  }
});

// Get all new connection requests
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        ncr.*,
        u.email,
        u.username,
        sr."ticketID" as service_request_ticket_id,
        sr.status as service_request_status,
        sr."submissionDate"
      FROM public.new_connection_requests ncr
      LEFT JOIN public.users u ON ncr.user_id = u."userID"
      LEFT JOIN public."ServiceRequest" sr ON ncr.service_request_id = sr."ticketID"
      ORDER BY ncr.created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching new connection requests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch new connection requests'
    });
  }
});

// Get new connection request by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        ncr.*,
        u.email,
        u.username,
        sr."ticketID" as service_request_ticket_id,
        sr.status as service_request_status,
        sr."submissionDate",
        sr.priority
      FROM public.new_connection_requests ncr
      LEFT JOIN public.users u ON ncr.user_id = u."userID"
      LEFT JOIN public."ServiceRequest" sr ON ncr.service_request_id = sr."ticketID"
      WHERE ncr.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'New connection request not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching new connection request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch new connection request'
    });
  }
});

// Get new connection requests by user ID
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(`
      SELECT *
      FROM public.new_connection_requests
      WHERE user_id = $1
      ORDER BY created_at DESC
    `, [userId]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching user new connection requests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user new connection requests'
    });
  }
});

// Update new connection request status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(`
      UPDATE public.new_connection_requests
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `, [status, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'New connection request not found'
      });
    }

    res.json({
      success: true,
      message: 'Status updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating new connection request status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update status'
    });
  }
});

module.exports = router;
