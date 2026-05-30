const express = require('express');
const pool = require('../config/database');

const router = express.Router();
const sse = require('../sse');
const { sendEmailNotification } = require('../utils/mailer');

// Helper to send targeted notifications
async function sendNotification(userId, role, title, message, type='info') {
  try {
    if (userId) {
      const uRes = await pool.query('SELECT email, role FROM users WHERE id = $1', [userId]);
      const user = uRes.rows[0];

      await pool.query(
        "INSERT INTO notifications (user_id, type, title, message) VALUES ($1, $2, $3, $4)",
        [userId, type, title, message]
      );
      sse.broadcast('notification', { title, message, type, time: new Date() }, userId);

      if (user && user.role === 'customer' && user.email) {
        await sendEmailNotification(user.email, title, message);
      }
    } else if (role) {
      const users = await pool.query("SELECT id, email FROM users WHERE role = $1", [role]);
      for (const u of users.rows) {
        await pool.query(
          "INSERT INTO notifications (user_id, type, title, message) VALUES ($1, $2, $3, $4)",
          [u.id, type, title, message]
        );
        if (role === 'customer' && u.email) {
          await sendEmailNotification(u.email, title, message);
        }
      }
      sse.broadcast('notification', { title, message, type, time: new Date() }, null, role);
    }
  } catch(e) {
    console.error('Failed to send notification:', e);
  }
}

// Detect which service request table exists and prepare mapping
let dbTableVariant = null; // 'new' for service_requests, 'legacy' for "ServiceRequest"
let tableReadyPromise = (async () => {
  try {
    // Check for lowercase table first
    const r1 = await pool.query("SELECT to_regclass('public.service_requests') as tbl");
    if (r1.rows[0] && r1.rows[0].tbl) {
      dbTableVariant = 'new';
      console.log('Using table: service_requests');
      return;
    }

    // Check for quoted PascalCase table
    const r2 = await pool.query("SELECT to_regclass('public." + '"ServiceRequest"' + "') as tbl");
    if (r2.rows[0] && r2.rows[0].tbl) {
      dbTableVariant = 'legacy';
      console.log('Using table: "ServiceRequest" (legacy)');
      return;
    }

    // No known table exists
    dbTableVariant = null;
    console.warn('No service request table detected (service_requests or "ServiceRequest").');
  } catch (err) {
    console.error('Error detecting service request table:', err && err.stack ? err.stack : err);
    dbTableVariant = null;
  }
})();

// Map legacy enum/status values (PascalCase) to frontend expected lowercase statuses
const mapLegacyStatus = (status) => {
  if (!status && status !== '') return status;
  const s = String(status).trim();
  const lower = s.toLowerCase();
  if (lower === 'pending') return 'pending';
  if (lower === 'validating') return 'under_review';
  if (lower === 'assigned') return 'approved'; // legacy Assigned -> frontend 'approved'
  if (lower === 'inprogress' || lower === 'in progress') return 'in_progress';
  if (lower === 'resolved' || lower === 'completed') return 'completed';
  if (lower === 'rejected') return 'rejected';
  return lower;
};

// Helper: fetch documents for a legacy service request
async function getDocumentsForLegacy(ticketId, originalTicketId) {
  try {
    // Try by numeric requestid first
    const docsById = await pool.query('SELECT documentid, filename, filetype, filepath, uploadDate FROM "Document" WHERE requestid = $1', [ticketId]);
    if (docsById.rows && docsById.rows.length > 0) return docsById.rows;

    // If not found, try by filepath pattern using originalTicketId
    if (originalTicketId) {
      const pattern = `%/uploads/${originalTicketId}/%`;
      // filepath stored like /uploads/<ticketId>/<filename>
      const docsByPath = await pool.query('SELECT documentid, filename, filetype, filepath, uploadDate FROM "Document" WHERE filepath LIKE $1', ["%/" + originalTicketId + "/%"]);
      return docsByPath.rows || [];
    }
    return [];
  } catch (err) {
    console.error('Error fetching documents for legacy request:', err && err.stack ? err.stack : err);
    return [];
  }
}

// Get all service requests (for supervisor)
router.get('/', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });

    // Helper to normalize legacy row to new shape
    const normalizeLegacy = (row) => {
      let desc = {};
      try { desc = row.description ? JSON.parse(row.description) : {}; } catch (e) { desc = {}; }
      return {
        id: row.ticketid || row.ticket_id,
        ticket_id: row.ticketid || row.ticket_id,
        service_type: row.requesttype || row.request_type,
        full_name: desc.fullName || null,
        phone: desc.phone || null,
        city: desc.city || null,
        woreda: desc.woreda || null,
        subcity: desc.subCity || desc.subcity || desc.kebele || null,
        kebele: desc.subCity || desc.subcity || desc.kebele || null,
        full_address: desc.fullAddress || null,
        documents: desc.documents || [],
        status: mapLegacyStatus(row.status),
        priority: row.priority,
        assigned_to: row.technicianid || row.technicianID,
        supervisor_notes: null,
        created_at: row.submissiondate || row.created_at,
        updated_at: desc.updatedAt || row.submissiondate || row.created_at
      };
    };

    if (dbTableVariant === 'new') {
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
          sr.assigned_to,
          sr.supervisor_notes,
          sr.created_at,
          sr.updated_at,
          COALESCE(u.first_name, u.firstname, u."firstName", u.username) AS requested_by_name,
          u.email AS requested_by_email,
          u."userID" AS requested_by_id
        FROM service_requests sr
        LEFT JOIN public.users u ON (sr.created_by = u."userID" OR sr.created_by = u.id)
        ORDER BY 
          CASE status 
            WHEN 'pending' THEN 1 
            WHEN 'under_review' THEN 2 
            WHEN 'approved' THEN 3 
            WHEN 'assigned' THEN 4 
            WHEN 'in_progress' THEN 5 
            WHEN 'completed' THEN 6 
            WHEN 'rejected' THEN 7 
          END,
          CASE priority 
            WHEN 'high' THEN 1 
            WHEN 'medium' THEN 2 
            WHEN 'low' THEN 3 
          END,
          created_at DESC
      `);
      return res.json({ success: true, requests: result.rows, count: result.rows.length });
    }

    // legacy: query different table
    const legacyRows = await pool.query('SELECT ticketid as ticket_id, requesttype as request_type, status, priority, technicianid, userid, description, submissiondate as created_at FROM "ServiceRequest" ORDER BY submissiondate DESC');
    const mapped = await Promise.all(legacyRows.rows.map(async (row) => {
      let desc = {};
      try { desc = row.description ? JSON.parse(row.description) : {}; } catch (e) { desc = {}; }
      const originalTicket = desc.originalTicketId || null;
      const docs = await getDocumentsForLegacy(row.ticketid || row.ticket_id, originalTicket);
      // fetch requester info if userid present
      let requester = null;
      try {
        if (row.userid) {
          const ures = await pool.query(`
            SELECT u."userID" AS id, u.email, u.username, cp."firstName" AS first_name, cp."lastName" AS last_name
            FROM public.users u
            LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID"
            WHERE u."userID" = $1
          `, [row.userid]);
          if (ures.rows.length) requester = ures.rows[0];
        }
      } catch (e) { requester = null; }

      const mappedRow = {
        id: row.ticketid || row.ticket_id,
        ticket_id: row.ticketid || row.ticket_id,
        service_type: row.requesttype || row.request_type,
        full_name: desc.fullName || null,
        phone: desc.phone || null,
        city: desc.city || null,
        woreda: desc.woreda || null,
        subcity: desc.subCity || desc.subcity || desc.kebele || null,
        kebele: desc.subCity || desc.subcity || desc.kebele || null,
        full_address: desc.fullAddress || null,
        documents: (docs && docs.length) ? docs.map(d => ({ id: d.documentid, filename: d.filename, filetype: d.filetype, path: d.filepath, uploadedAt: d.uploaddate })) : (desc.documents || []),
        status: mapLegacyStatus(row.status),
        priority: row.priority,
        assigned_to: row.technicianid || row.technicianID,
        supervisor_notes: null,
        created_at: row.submissiondate || row.created_at,
        updated_at: desc.updatedAt || row.submissiondate || row.created_at
      };
      if (requester) {
        mappedRow.requested_by_id = requester.id;
        mappedRow.requested_by_email = requester.email;
        mappedRow.requested_by_name = requester.first_name ? (requester.first_name + (requester.last_name ? (' ' + requester.last_name) : '')) : (requester.username || requester.email);
      }
      return mappedRow;
    }));
    res.json({ success: true, requests: mapped, count: mapped.length });
  } catch (error) {
    console.error('Error fetching service requests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch service requests'
    });
  }
});

// Get pending service requests only
router.get('/pending', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });

    const normalizeLegacy = (row) => {
      let desc = {};
      try { desc = row.description ? JSON.parse(row.description) : {}; } catch (e) { desc = {}; }
      return {
        id: row.ticketid || row.ticketID,
        ticket_id: row.ticketid || row.ticketID,
        service_type: row.requesttype || row.requestType,
        full_name: desc.fullName || null,
        phone: desc.phone || null,
        city: desc.city || null,
        woreda: desc.woreda || null,
        subcity: desc.subCity || desc.subcity || desc.kebele || null,
        kebele: desc.subCity || desc.subcity || desc.kebele || null,
        full_address: desc.fullAddress || null,
        documents: desc.documents || [],
        status: mapLegacyStatus(row.status),
        priority: row.priority,
        created_at: row.submissiondate || row.submissionDate
      };
    };

    if (dbTableVariant === 'new') {
      // attach requester info via join
      const pendingWithRequester = await pool.query(`
        SELECT sr.*, COALESCE(u.first_name, u.firstname, u."firstName", u.username) AS requested_by_name, u.email AS requested_by_email, u."userID" AS requested_by_id
        FROM service_requests sr
        LEFT JOIN public.users u ON (sr.created_by = u."userID" OR sr.created_by = u.id)
        WHERE sr.status IN ('pending', 'under_review')
        ORDER BY 
          CASE sr.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
          sr.created_at ASC
      `);
      return res.json({ success: true, requests: pendingWithRequester.rows, count: pendingWithRequester.rows.length });
    }

    // legacy: consider legacy statuses
    const legacyRows = await pool.query(`SELECT ticketid as ticket_id, requesttype as request_type, status, priority, userid, description, submissiondate as created_at FROM "ServiceRequest" WHERE lower(status) IN ('pending','validating') ORDER BY submissiondate ASC`);
    const mapped = await Promise.all(legacyRows.rows.map(async (row) => {
      let desc = {};
      try { desc = row.description ? JSON.parse(row.description) : {}; } catch (e) { desc = {}; }
      const originalTicket = desc.originalTicketId || null;
      const docs = await getDocumentsForLegacy(row.ticketid || row.ticket_id, originalTicket);

      // fetch requester if userid present
      let requester = null;
      try {
        if (row.userid) {
          const ures = await pool.query(`
            SELECT u."userID" AS id, u.email, u.username, cp."firstName" AS first_name, cp."lastName" AS last_name
            FROM public.users u
            LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID"
            WHERE u."userID" = $1
          `, [row.userid]);
          if (ures.rows.length) requester = ures.rows[0];
        } else if (desc && desc.requestedById) {
          const ures = await pool.query(`SELECT u."userID" AS id, u.email, u.username, cp."firstName" AS first_name, cp."lastName" AS last_name FROM public.users u LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID" WHERE u."userID" = $1`, [desc.requestedById]);
          if (ures.rows.length) requester = ures.rows[0];
        }
      } catch (e) { requester = null; }

      const base = {
        id: row.ticketid || row.ticket_id,
        ticket_id: row.ticketid || row.ticket_id,
        service_type: row.requesttype || row.request_type,
        full_name: desc.fullName || null,
        phone: desc.phone || null,
        city: desc.city || null,
        woreda: desc.woreda || null,
        subcity: desc.subCity || desc.subcity || desc.kebele || null,
        kebele: desc.subCity || desc.subcity || desc.kebele || null,
        full_address: desc.fullAddress || null,
        documents: (docs && docs.length) ? docs.map(d => ({ id: d.documentid, filename: d.filename, filetype: d.filetype, path: d.filepath, uploadedAt: d.uploaddate })) : (desc.documents || []),
        status: row.status,
        priority: row.priority,
        created_at: row.submissiondate || row.created_at
      };
      if (requester) {
        base.requested_by_id = requester.id;
        base.requested_by_email = requester.email;
        base.requested_by_name = requester.first_name ? (requester.first_name + (requester.last_name ? (' ' + requester.last_name) : '')) : (requester.username || requester.email);
      }
      return base;
    }));
    res.json({ success: true, requests: mapped, count: mapped.length });
  } catch (error) {
    console.error('Error fetching pending requests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending requests'
    });
  }
});

// (moved) Get single service request by ID - handler defined after user-specific route to avoid route conflicts

// Get service requests by user ID
router.get('/user/:userId', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });
    const { userId } = req.params;
    console.log('=== BACKEND: Fetching tickets for user ===');
    console.log('User ID:', userId);

    if (dbTableVariant === 'new') {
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
          sr.assigned_to,
          sr.supervisor_notes,
          sr.created_at,
          sr.updated_at,
          COALESCE(u.first_name, u.firstname, u."firstName", u.username) as assigned_to_username
          FROM service_requests sr
          LEFT JOIN users u ON (sr.assigned_to = u.id OR sr.assigned_to = u."userID")
          WHERE sr.created_by = $1
        ORDER BY sr.created_at DESC
      `, [userId]);
      return res.json({ success: true, tickets: result.rows, count: result.rows.length });
    }

    // legacy table: userID column and different fields
    const legacyRows = await pool.query('SELECT ticketid as ticket_id, requesttype as request_type, status, priority, technicianid, userid, description, submissiondate as created_at FROM "ServiceRequest" WHERE userid = $1 ORDER BY submissiondate DESC', [userId]);
    const mapped = await Promise.all(legacyRows.rows.map(async (r) => {
      let desc = {};
      try { desc = r.description ? JSON.parse(r.description) : {}; } catch (e) { desc = {}; }
      const originalTicket = desc.originalTicketId || null;
      const docs = await getDocumentsForLegacy(r.ticketid || r.ticket_id, originalTicket);
      return {
        id: r.ticket_id,
        ticket_id: r.ticket_id,
        service_type: r.request_type,
        full_name: desc.fullName || null,
        phone: desc.phone || null,
        city: desc.city || null,
        woreda: desc.woreda || null,
        subcity: desc.subCity || desc.subcity || desc.kebele || null,
        kebele: desc.subCity || desc.subcity || desc.kebele || null,
        full_address: desc.fullAddress || null,
        documents: (docs && docs.length) ? docs.map(d => ({ id: d.documentid, filename: d.filename, filetype: d.filetype, path: d.filepath, uploadedAt: d.uploaddate })) : (desc.documents || []),
        status: mapLegacyStatus(r.status),
        priority: r.priority,
        assigned_to: r.technicianid,
        supervisor_notes: null,
        created_at: r.created_at,
        updated_at: desc.updatedAt || r.created_at
      };
    }));
    console.log('Query result:', mapped.length, 'tickets found');
    res.json({ success: true, tickets: mapped, count: mapped.length });
  } catch (error) {
    console.error('Error fetching user tickets:', error && error.stack ? error.stack : error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user tickets',
      details: error && error.message ? error.message : String(error)
    });
  }
});

// Get single service request by ID
router.get('/:id', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });
    const { id } = req.params;

    if (dbTableVariant === 'new') {
      const result = await pool.query(`
        SELECT sr.*, COALESCE(u.first_name, u.firstname, u."firstName", u.username) AS requested_by_name, u.email AS requested_by_email, u."userID" AS requested_by_id
        FROM service_requests sr
        LEFT JOIN public.users u ON (sr.created_by = u."userID" OR sr.created_by = u.id)
        WHERE sr.id = $1
      `, [id]);
      if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
      return res.json({ success: true, request: result.rows[0] });
    }

    // legacy
    const legacy = await pool.query('SELECT ticketid as ticket_id, requesttype as request_type, status, priority, technicianid, userid, description, submissiondate as created_at FROM "ServiceRequest" WHERE ticketid = $1', [id]);
    if (legacy.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
    const row = legacy.rows[0];
    let desc = {};
    try { desc = row.description ? JSON.parse(row.description) : {}; } catch (e) { desc = {}; }
    const docs = await getDocumentsForLegacy(row.ticketid || row.ticket_id, desc.originalTicketId || null);
    // attach requester info for legacy single request
    let requester = null;
    try {
      if (row.userid) {
        const ures = await pool.query(`
          SELECT u."userID" AS id, u.email, u.username, cp."firstName" AS first_name, cp."lastName" AS last_name
          FROM public.users u
          LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID"
          WHERE u."userID" = $1
        `, [row.userid]);
        if (ures.rows.length) requester = ures.rows[0];
      } else if (desc && desc.requestedById) {
        const ures = await pool.query(`SELECT u."userID" AS id, u.email, u.username, cp."firstName" AS first_name, cp."lastName" AS last_name FROM public.users u LEFT JOIN public.customer_profiles cp ON cp."userID" = u."userID" WHERE u."userID" = $1`, [desc.requestedById]);
        if (ures.rows.length) requester = ures.rows[0];
      }
    } catch (e) { requester = null; }

    const mapped = {
      id: row.ticketid || row.ticket_id,
      ticket_id: row.ticketid || row.ticket_id,
      service_type: row.requesttype || row.request_type,
      full_name: desc.fullName || null,
      phone: desc.phone || null,
      city: desc.city || null,
      woreda: desc.woreda || null,
      subcity: desc.subCity || desc.subcity || desc.kebele || null,
      kebele: desc.subCity || desc.subcity || desc.kebele || null,
      full_address: desc.fullAddress || null,
      documents: (docs && docs.length) ? docs.map(d => ({ id: d.documentid, filename: d.filename, filetype: d.filetype, path: d.filepath, uploadedAt: d.uploaddate })) : (desc.documents || []),
      status: mapLegacyStatus(row.status),
      priority: row.priority,
      assigned_to: row.technicianid || row.technicianID,
      supervisor_notes: null,
      created_at: row.submissiondate || row.created_at
    };
    if (requester) {
      mapped.requested_by_id = requester.id;
      mapped.requested_by_email = requester.email;
      mapped.requested_by_name = requester.first_name ? (requester.first_name + (requester.last_name ? (' ' + requester.last_name) : '')) : (requester.username || requester.email);
    }
    res.json({ success: true, request: mapped });
  } catch (error) {
    console.error('Error fetching service request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch service request'
    });
  }
});

// Create new service request
router.post('/', async (req, res) => {
  try {
    // Ensure we know which table to use
    await tableReadyPromise;

    if (!dbTableVariant) {
      return res.status(500).json({ success: false, error: 'No service request table found in database' });
    }
    // Debug: log incoming body to help diagnose missing-field issues
    try { console.log('Incoming service-request body:', JSON.stringify(req.body)); } catch (e) { console.log('Incoming service-request body (raw):', req.body); }
    // Extra targeted logging for tariff-change debugging
    try {
      console.log('Headers Authorization:', req.headers && req.headers.authorization);
      console.log('Top-level fields: fullName=%s, phone=%s, fullAddress=%s', req.body.fullName, req.body.phone, req.body.fullAddress);
      console.log('Details object:', JSON.stringify(req.body.details || req.body.tariffChange || {}));
    } catch (e) {
      // ignore logging errors
    }
    // Support both camelCase (from frontend) and snake_case
    const {
      ticket_id,
      ticketId,
      service_type,
      serviceType,
      full_name,
      fullName,
      phone,
      city,
      woreda,
      kebele,
      house_plot_number,
      housePlotNumber,
      nearby_landmark,
      nearbyLandmark,
      full_address,
      fullAddress,
      documents,
      created_by,
      createdBy
    } = req.body;

    const subCity = req.body.subCity || req.body.subcity || kebele || null;

    // Use camelCase values if available, otherwise use snake_case
    let ticketIdValue = ticketId || ticket_id;
    const serviceTypeValue = serviceType || service_type;
    const fullNameValue = fullName || full_name;
    const housePlotNumberValue = housePlotNumber || house_plot_number;
    const nearbyLandmarkValue = nearbyLandmark || nearby_landmark;
    const fullAddressValue = fullAddress || full_address;
    const createdByValue = createdBy || created_by;

    // Accept bpNumber / pbNumber for services that require it
    const bpNumber = req.body.bpNumber || req.body.pbNumber || null;

    // If ticket id not provided by client, generate one so clients don't need to create it
    if (!ticketIdValue) {
      ticketIdValue = `SR-${(serviceTypeValue || 'REQ')}-${Date.now()}`;
    }

    // Validate required fields.
    // For relocation requests, `fullName`, `phone`, and `description` are optional.
    if (!serviceTypeValue) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const isRelocation = serviceTypeValue === 'relocation';
    const isTariffChange = serviceTypeValue === 'tariff-change' || serviceTypeValue === 'tariff_change';
    // Exempt relocation and tariff-change requests from requiring top-level fullName/phone/fullAddress
    if (!isRelocation && !isTariffChange) {
      if (!fullNameValue || !phone || !fullAddressValue) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
      }
    }

    // Certain service types require a BP/PB number (relocation is exempt)
    // Note: tariff-change no longer requires a BP/PB number
    const requiresBp = ['name-change', 'meter-separation'];
    if (requiresBp.includes(serviceTypeValue) && !bpNumber) {
      return res.status(400).json({ success: false, error: 'bpNumber is required for selected service type' });
    }

    // If createdByValue is provided, validate submitted bpNumber matches registered pbNumber (if present)
    if (createdByValue && bpNumber) {
      try {
        const r = await pool.query('SELECT cp."pbNumber" AS pb_number FROM public.customer_profiles cp WHERE cp."userID" = $1 LIMIT 1', [createdByValue]);
        const registered = (r.rows[0] && r.rows[0].pb_number) ? r.rows[0].pb_number : null;
        if (registered && String(bpNumber).trim() !== String(registered).trim()) {
          return res.status(403).json({ success: false, error: 'Submitted bpNumber does not match your registered PB number' });
        }
      } catch (e) {
        console.warn('Failed to validate bpNumber against customer_profiles:', e && e.message ? e.message : e);
      }
    }

    let result;

    if (dbTableVariant === 'new') {
      // original schema
      result = await pool.query(`
        INSERT INTO service_requests (
          ticket_id,
          service_type,
          full_name,
          phone,
          city,
          woreda,
          subcity,
          pb_number,
          house_plot_number,
          nearby_landmark,
          full_address,
          documents,
          created_by,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending')
        RETURNING *
      `, [
        ticketIdValue,
        serviceTypeValue,
        fullNameValue,
        phone,
        city,
        woreda,
        subCity,
        bpNumber || null,
        housePlotNumberValue,
        nearbyLandmarkValue,
        fullAddressValue,
        JSON.stringify(documents || []),
        createdByValue
      ]);
    } else {
      // legacy "ServiceRequest" schema: map fields conservatively
      // Map frontend service ids to enum values used in DB
      const serviceTypeMap = {
        'new-service': 'NewConnection',
        'relocation': 'Relocation',
        'name-change': 'NameChange',
        'tariff-change': 'TariffChange',
        'meter-separation': 'MeterSeparation',
        'outage': 'Outage'
      };

      const legacyRequestType = serviceTypeMap[serviceTypeValue] || serviceTypeMap[ticketIdValue] || 'NewConnection';

      // Build a description that preserves all incoming data
      const descriptionObj = {
        fullName: fullNameValue,
        phone,
        city,
        woreda,
        kebele,
        housePlotNumber: housePlotNumberValue,
        nearbyLandmark: nearbyLandmarkValue,
        fullAddress: fullAddressValue,
        documents: documents || [],
        originalTicketId: ticketIdValue,
        raw: req.body
      };

      // Use a fallback geography point (0,0) if no coordinates available
      const locationExpr = "ST_SetSRID(ST_MakePoint(0,0),4326)::geography";

      const insertQuery = `
        INSERT INTO "ServiceRequest" (
          requestType,
          location,
          status,
          priority,
          userID,
          description
        ) VALUES ($1, ${locationExpr}, 'Pending', 'Normal', $2, $3)
        RETURNING *
      `;

      result = await pool.query(insertQuery, [legacyRequestType, createdByValue, JSON.stringify(descriptionObj)]);
    }

    const created = result.rows[0];

    // If this was a tariff-change request, attempt to persist a row into tariff_change_requests table
    try {
      const tariffDetails = req.body.details || req.body.tariffChange || null;
      if ((serviceTypeValue === 'tariff-change' || serviceTypeValue === 'tariff_change') && tariffDetails) {
        if (dbTableVariant === 'new') {
          // service_requests uses numeric id
          try {
            await pool.query(
              `INSERT INTO tariff_change_requests (service_request_id, ticket_id, user_id, current_tariff, requested_tariff, details, status, created_at, updated_at)
               VALUES ($1,$2,$3,$4,$5,$6, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
              [created.id || null, created.ticket_id || created.ticketid || String(created.id || ''), created.created_by || created.createdBy || null, tariffDetails.currentTariff || tariffDetails.current_tariff || null, tariffDetails.requestedTariff || tariffDetails.requested_tariff || null, JSON.stringify(tariffDetails || {})]
            );
          } catch (e) {
            console.warn('Failed to insert into tariff_change_requests (new):', e && e.message ? e.message : e);
          }
        } else {
          // legacy table: use ticketid
          const ticket = created.ticketid || created.ticket_id || created.id;
          try {
            await pool.query(
              `INSERT INTO tariff_change_requests (service_request_ticketid, ticket_id, user_id, current_tariff, requested_tariff, details, status, created_at, updated_at)
               VALUES ($1,$2,$3,$4,$5,$6, 'pending', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
              [ticket, ticket, created.userid || created.userID || null, tariffDetails.currentTariff || tariffDetails.current_tariff || null, tariffDetails.requestedTariff || tariffDetails.requested_tariff || null, JSON.stringify(tariffDetails || {})]
            );
          } catch (e) {
            console.warn('Failed to insert into tariff_change_requests (legacy):', e && e.message ? e.message : e);
          }
        }
      }
    } catch (e) {
      console.warn('tariff_change_requests persistence skipped due to error:', e && e.message ? e.message : e);
    }

    // If the request includes name-change details, persist into name_change_requests table
    try {
      const nameChange = req.body.nameChange || null;
      if (nameChange) {
        // Try to insert depending on whether DB uses new or legacy service request table
        if (dbTableVariant === 'new') {
          // service_requests uses numeric id
          try {
            await pool.query(
              `INSERT INTO name_change_requests (service_request_id, scenario, old_customer_name, old_bp_number, old_phone, new_customer_name, new_bp_number, new_id_type, new_id_number, new_phone, new_email, documents, status, created_at, updated_at)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,COALESCE($13, 'pending'), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
              [created.id, nameChange.scenario || null, nameChange.oldCustomerName || null, nameChange.oldBpNumber || null, nameChange.oldPhone || null, nameChange.newCustomerName || null, nameChange.newBpNumber || null, nameChange.newIdType || null, nameChange.newIdNumber || null, nameChange.newPhone || null, nameChange.newEmail || null, JSON.stringify(nameChange.documents || []), nameChange.status || null]
            );
          } catch (e) {
            // If insert fails (table has legacy FK), fall back to ticketid insertion below
            console.warn('Failed to insert name_change_requests with service_request_id:', e.message);
            // continue to legacy attempt
            if (created.ticketid) {
              await pool.query(
                `INSERT INTO name_change_requests (service_request_ticketid, scenario, old_customer_name, old_bp_number, old_phone, new_customer_name, new_bp_number, new_id_type, new_id_number, new_phone, new_email, documents, status, created_at, updated_at)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,COALESCE($13,'pending'), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
                [created.ticketid, nameChange.scenario || null, nameChange.oldCustomerName || null, nameChange.oldBpNumber || null, nameChange.oldPhone || null, nameChange.newCustomerName || null, nameChange.newBpNumber || null, nameChange.newIdType || null, nameChange.newIdNumber || null, nameChange.newPhone || null, nameChange.newEmail || null, JSON.stringify(nameChange.documents || []), nameChange.status || null]
              );
            }
          }
        } else {
          // legacy: ServiceRequest uses ticketid (may be numeric or text)
          const ticket = created.ticketid || created.ticket_id || created.id;
          await pool.query(
            `INSERT INTO name_change_requests (service_request_ticketid, scenario, old_customer_name, old_bp_number, old_phone, new_customer_name, new_bp_number, new_id_type, new_id_number, new_phone, new_email, documents, status, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,COALESCE($13,'pending'), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [ticket, nameChange.scenario || null, nameChange.oldCustomerName || null, nameChange.oldBpNumber || null, nameChange.oldPhone || null, nameChange.newCustomerName || null, nameChange.newBpNumber || null, nameChange.newIdType || null, nameChange.newIdNumber || null, nameChange.newPhone || null, nameChange.newEmail || null, JSON.stringify(nameChange.documents || []), nameChange.status || null]
          );
        }
      }
    } catch (e) {
      console.error('Failed to persist name_change_requests:', e && e.stack ? e.stack : e);
      // don't fail the main request creation — log and continue
    }

    // If the request includes relocation details, persist into relocation_requests table
    try {
      const relocation = req.body.relocation || req.body.relocationDetails || null;
      if (relocation) {
        // Normalize values
        const newSubcity = relocation.newSubcity || relocation.new_subcity || relocation.kifle_ketema || null;
        const newHouse = relocation.newHousePlotNumber || relocation.new_house_plot_number || relocation.house_plot_number || null;
        const newWoreda = relocation.newWoreda || relocation.new_woreda || null;
        const nearby = relocation.nearbyLandmark || relocation.nearby_landmark || null;
        const reason = relocation.reason || relocation.relocation_reason || null;
        const supporting = JSON.stringify(relocation.supportingDocuments || relocation.supporting_documents || []);
        const docs = JSON.stringify(relocation.documents || []);
        const statusVal = relocation.status || 'pending';

        if (dbTableVariant === 'new') {
          const serviceRequestId = created.id || null;
          const ticketVal = created.ticketid || String(created.id || '') || null;
          const userId = created.created_by || created.userid || created.userID || null;

          await pool.query(
            `INSERT INTO relocation_requests (service_request_id, ticket_id, user_id, new_subcity, new_house_plot_number, new_woreda, nearby_landmark, relocation_reason, supporting_documents, documents, status, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [serviceRequestId, ticketVal, userId, newSubcity, newHouse, newWoreda, nearby, reason, supporting, docs, statusVal]
          );
        } else {
          // legacy: service_request_id may be unknown; store ticket_id instead
          const ticket = created.ticketid || created.ticket_id || created.id || null;
          const userId = created.userid || created.userID || null;

          await pool.query(
            `INSERT INTO relocation_requests (service_request_id, ticket_id, user_id, new_subcity, new_house_plot_number, new_woreda, nearby_landmark, relocation_reason, supporting_documents, documents, status, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
            [null, ticket, userId, newSubcity, newHouse, newWoreda, nearby, reason, supporting, docs, statusVal]
          );
        }
      }
    } catch (e) {
      console.error('Failed to persist relocation_requests:', e && e.stack ? e.stack : e);
      // continue without failing the main request
    }

    // Find supervisors responsible for this subCity (workZones array) so we can notify/route
    let supervisorIds = [];
    try {
      const supQ = await pool.query(
        `SELECT sp."userID" FROM public.supervisor_profiles sp WHERE $1 = ANY(sp."workZones")`,
        [subCity]
      );
      supervisorIds = (supQ.rows || []).map(r => r.userID).filter(Boolean);
    } catch (e) {
      console.warn('Failed to query supervisors for subCity routing:', e && e.message ? e.message : e);
    }

    // Broadcast to any subscribed supervisor clients that a new request arrived.
    try {
      sse.broadcast('new-request', { request: created, supervisors: supervisorIds });
      await sendNotification(null, 'supervisor', 'New Request', `New service request ${ticketIdValue} submitted.`, 'info');
      if (createdByValue) {
        await sendNotification(createdByValue, null, 'Request Submitted', `Your request ${ticketIdValue} has been submitted successfully.`, 'success');
      }
    } catch (ignore) {}

    res.status(201).json({
      success: true,
      message: 'Service request created successfully',
      request: created,
      supervisors: supervisorIds
    });
  } catch (error) {
    console.error('Error creating service request:', error && error.stack ? error.stack : error);
    res.status(500).json({
      success: false,
      error: 'Failed to create service request',
      details: error && error.message ? error.message : String(error)
    });
  }
});

// Update service request status and notes
router.patch('/:id', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });
    const { id } = req.params;
    const { status, priority, supervisor_notes, assigned_to } = req.body;

    if (dbTableVariant === 'new') {
      const result = await pool.query(`
        UPDATE service_requests
        SET
          status = COALESCE($1, status),
          priority = COALESCE($2, priority),
          supervisor_notes = COALESCE($3, supervisor_notes),
          assigned_to = COALESCE($4, assigned_to),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $5
        RETURNING *
      `, [status, priority, supervisor_notes, assigned_to, id]);

      if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
      
      const updatedReq = result.rows[0];
      if (status === 'completed') {
        if (updatedReq.created_by) await sendNotification(updatedReq.created_by, null, 'Request Completed', `Your request ${updatedReq.ticket_id} has been completed.`, 'success');
      } else if (assigned_to && status === 'assigned') {
        await sendNotification(assigned_to, null, 'New Task Assigned', `You have been assigned to task ${updatedReq.ticket_id}.`, 'info');
        if (updatedReq.created_by) await sendNotification(updatedReq.created_by, null, 'Technician Assigned', `A technician has been assigned to your request ${updatedReq.ticket_id}.`, 'info');
      }
      return res.json({ success: true, message: 'Service request updated successfully', request: result.rows[0] });
    }

    // legacy: update ServiceRequest (ticketID)
    // If supervisor_notes provided, merge into description JSON
    let desc = {};
    const existing = await pool.query('SELECT description FROM "ServiceRequest" WHERE ticketid = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
    try { desc = existing.rows[0].description ? JSON.parse(existing.rows[0].description) : {}; } catch (e) { desc = {}; }
    if (supervisor_notes) desc.supervisorNotes = supervisor_notes;
    const updatedDescription = JSON.stringify(desc);

    const result = await pool.query(`
      UPDATE "ServiceRequest"
      SET
        status = COALESCE($1, status),
        priority = COALESCE($2, priority),
        technicianID = COALESCE($4, technicianID),
        description = $5,
        submissionDate = CURRENT_TIMESTAMP
      WHERE ticketid = $3
      RETURNING *
    `, [status, priority, id, assigned_to, updatedDescription]);

    res.json({ success: true, message: 'Service request updated successfully', request: result.rows[0] });
  } catch (error) {
    console.error('Error updating service request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update service request'
    });
  }
});

// Approve service request
router.post('/:id/approve', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });
    const { id } = req.params;
    const { supervisor_notes } = req.body;

    if (dbTableVariant === 'new') {
      // validate id is numeric (primary key) and use integer param to avoid type issues
      const idInt = parseInt(id, 10);
      if (isNaN(idInt)) return res.status(400).json({ success: false, error: 'Invalid service request id for update' });
      const result = await pool.query(`
        UPDATE service_requests
        SET
          status = 'approved',
          supervisor_notes = COALESCE($1, supervisor_notes),
          payment_required = TRUE,
          payment_status = 'pending',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
      `, [supervisor_notes, idInt]);
      if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
      const approved = result.rows[0];

      // Create a pending payment record tied to this service request so it appears in the payments sidebar
      try {
        const tx_ref = `SR-${approved.id}-${Date.now()}`;
        // Prefer an explicit invoice amount on the service request when creating the initial payment
        const amt = approved.invoice_amount || approved.total_amount || 0;
        const ins = await pool.query(`
          INSERT INTO payments (service_request_id, amount, currency, payment_method, total_amount, status, transaction_reference, created_at, updated_at)
          VALUES ($1,$2,$3,$4,$5,'pending',$6,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING *
        `, [approved.id, amt, 'ETB', 'Chapa', amt, tx_ref]);
        const payment = ins.rows[0];
        try { sse.broadcast('payment-created', payment); } catch (ignore) {}
      } catch (e) {
        console.error('Failed to create initial payment after approval:', e && e.stack ? e.stack : e);
      }

      if (approved.created_by) {
        await sendNotification(approved.created_by, null, 'Request Approved', `Your request ${approved.ticket_id} has been approved. Payment required.`, 'success');
      }

      return res.json({ success: true, message: 'Service request approved', request: approved });
    }

    // legacy: merge supervisor_notes into description and set status
    const existing = await pool.query('SELECT description FROM "ServiceRequest" WHERE ticketid = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
    let desc = {};
    try { desc = existing.rows[0].description ? JSON.parse(existing.rows[0].description) : {}; } catch (e) { desc = {}; }
    if (supervisor_notes) desc.supervisorNotes = supervisor_notes;
    // store an explicit updated timestamp inside the description JSON so we don't overwrite submissionDate
    desc.updatedAt = new Date().toISOString();
    const updatedDescription = JSON.stringify(desc);
    const result = await pool.query(`
      UPDATE "ServiceRequest"
      SET status = 'Assigned', description = $1
      WHERE ticketid = $2
      RETURNING *
    `, [updatedDescription, id]);
    res.json({ success: true, message: 'Service request approved', request: result.rows[0] });
  } catch (error) {
    console.error('Error approving service request:', error && error.stack ? error.stack : error);
    res.status(500).json({
      success: false,
      error: error && error.message ? error.message : 'Failed to approve service request'
    });
  }
});

// Reject service request
router.post('/:id/reject', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });
    const { id } = req.params;
    const { supervisor_notes } = req.body;

    if (dbTableVariant === 'new') {
      // validate id is numeric and use integer param
      const idInt = parseInt(id, 10);
      if (isNaN(idInt)) return res.status(400).json({ success: false, error: 'Invalid service request id for update' });
      const result = await pool.query(`
        UPDATE service_requests
        SET
          status = 'rejected',
          supervisor_notes = COALESCE($1, supervisor_notes),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
      `, [supervisor_notes, idInt]);
      if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
      return res.json({ success: true, message: 'Service request rejected', request: result.rows[0] });
    }

    // legacy: merge supervisor_notes into description and set status
    const existing = await pool.query('SELECT description FROM "ServiceRequest" WHERE ticketid = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
    let desc = {};
    try { desc = existing.rows[0].description ? JSON.parse(existing.rows[0].description) : {}; } catch (e) { desc = {}; }
    if (supervisor_notes) desc.supervisorNotes = supervisor_notes;
    // record updated timestamp in description JSON
    desc.updatedAt = new Date().toISOString();
    const updatedDescription = JSON.stringify(desc);
    const result = await pool.query(`
      UPDATE "ServiceRequest"
      SET status = 'Rejected', description = $1
      WHERE ticketid = $2
      RETURNING *
    `, [updatedDescription, id]);
    res.json({ success: true, message: 'Service request rejected', request: result.rows[0] });
  } catch (error) {
    console.error('Error rejecting service request:', error && error.stack ? error.stack : error);
    res.status(500).json({
      success: false,
      error: error && error.message ? error.message : 'Failed to reject service request'
    });
  }
});

// Unapprove service request (move back to under review)
router.post('/:id/unapprove', async (req, res) => {
  try {
    await tableReadyPromise;
    if (!dbTableVariant) return res.status(500).json({ success: false, error: 'No service request table found' });
    const { id } = req.params;
    const { supervisor_notes } = req.body;

    if (dbTableVariant === 'new') {
      const idInt = parseInt(id, 10);
      if (isNaN(idInt)) return res.status(400).json({ success: false, error: 'Invalid service request id for update' });
      const result = await pool.query(`
        UPDATE service_requests
        SET
          status = 'under_review',
          supervisor_notes = COALESCE($1, supervisor_notes),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
      `, [supervisor_notes || 'Marked as under review by supervisor', idInt]);
      if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
      return res.json({ success: true, message: 'Service request unapproved (moved to under review)', request: result.rows[0] });
    }

    // legacy: merge supervisor_notes into description and set status back to Validating
    const existing = await pool.query('SELECT description FROM "ServiceRequest" WHERE ticketid = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ success: false, error: 'Service request not found' });
    let desc = {};
    try { desc = existing.rows[0].description ? JSON.parse(existing.rows[0].description) : {}; } catch (e) { desc = {}; }
    if (supervisor_notes) desc.supervisorNotes = supervisor_notes;
    desc.updatedAt = new Date().toISOString();
    const updatedDescription = JSON.stringify(desc);
    const result = await pool.query(`
      UPDATE "ServiceRequest"
      SET status = 'Validating', description = $1
      WHERE ticketid = $2
      RETURNING *
    `, [updatedDescription, id]);
    res.json({ success: true, message: 'Service request unapproved (legacy updated)', request: result.rows[0] });
  } catch (error) {
    console.error('Error unapproving service request:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: error && error.message ? error.message : 'Failed to unapprove service request' });
  }
});

module.exports = router;
