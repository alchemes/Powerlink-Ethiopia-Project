const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const sse = require('../sse');
const crypto = require('crypto');

const router = express.Router();

// Ensure fetch is available (Node 18+). If not, try to require node-fetch.
let fetchImpl = global.fetch || (globalThis && globalThis.fetch);
if (!fetchImpl) {
  try {
    // eslint-disable-next-line import/no-extraneous-dependencies, global-require
    fetchImpl = require('node-fetch');
  } catch (e) {
    console.warn('Fetch is not available. Install node-fetch for older Node versions to enable Chapa integration.');
  }
}

// Ensure uploads dir exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Storage for payment receipts (store under uploads/<ticketId>/payments)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const ticketId = req.body.ticketId || req.body.service_request_id || 'general';
    const ticketDir = path.join(uploadsDir, String(ticketId), 'payments');
    if (!fs.existsSync(ticketDir)) fs.mkdirSync(ticketDir, { recursive: true });
    cb(null, ticketDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `receipt-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Invalid file type for receipt.'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

// Create a payment record for a service request
router.post('/', async (req, res) => {
  try {
    const { service_request_id, bp_number, service_type, amount, payment_method, fee_breakdown, total_amount, due_date } = req.body;
    if (!service_request_id || !amount) return res.status(400).json({ success: false, error: 'Missing required fields' });

    const result = await pool.query(`
      INSERT INTO payments (service_request_id, bp_number, service_type, amount, payment_method, fee_breakdown, total_amount, due_date)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [service_request_id, bp_number || null, service_type || null, amount, payment_method || null, fee_breakdown ? JSON.stringify(fee_breakdown) : null, total_amount || amount, due_date || null]);

    const payment = result.rows[0];

    // notify supervisors of pending payment required for this request
    try { sse.broadcast('payment-created', payment); } catch (ignore) {}

    res.status(201).json({ success: true, payment });
  } catch (error) {
    console.error('Error creating payment:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to create payment' });
  }
});

// Upload receipt for a payment
router.post('/:id/receipt', upload.single('receipt'), async (req, res) => {
  try {
    const { id } = req.params;
    const paymentId = parseInt(id, 10);
    if (isNaN(paymentId)) return res.status(400).json({ success: false, error: 'Invalid payment id' });
    if (!req.file) return res.status(400).json({ success: false, error: 'No receipt uploaded' });

    const ticketId = req.body.service_request_id || req.body.ticketId || req.body.ticket_id || null;
    const receiptPath = `/uploads/${ticketId || 'general'}/payments/${req.file.filename}`;
    const { transaction_reference, amount_paid, paid_at } = req.body;

    // update payment record
    const upd = await pool.query(`
      UPDATE payments SET receipt_path = $1, transaction_reference = COALESCE($2, transaction_reference), status = 'pending_verification', paid_at = COALESCE($3, paid_at), updated_at = CURRENT_TIMESTAMP
      WHERE id = $4 RETURNING *
    `, [receiptPath, transaction_reference || null, paid_at || null, paymentId]);

    // save a Document record for consistency (if service_request_id present)
    try {
      const pay = upd.rows[0];
      const srId = pay.service_request_id && !isNaN(parseInt(pay.service_request_id, 10)) ? parseInt(pay.service_request_id, 10) : null;
      if (srId) {
        await pool.query('INSERT INTO "Document" (filename, filetype, filepath, requestid) VALUES ($1,$2,$3,$4)', [req.file.filename, req.file.mimetype, receiptPath, srId]);
      }
    } catch (e) { console.error('Failed to insert payment document metadata:', e && e.stack ? e.stack : e); }

    // notify supervisors of pending verification
    try { sse.broadcast('payment-received', upd.rows[0]); } catch (ignore) {}

    res.json({ success: true, payment: upd.rows[0], receipt: { path: receiptPath, filename: req.file.filename } });
  } catch (error) {
    console.error('Error uploading receipt:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to upload receipt' });
  }
});

// Get pending payments for verification (supervisor)
router.get('/pending', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, sr.ticket_id, sr.service_type, sr.full_name, sr.phone, sr.created_at as request_created_at
      FROM payments p
      LEFT JOIN service_requests sr ON sr.id = p.service_request_id
      WHERE p.status = 'pending_verification'
      ORDER BY p.created_at ASC
    `);
    res.json({ success: true, payments: result.rows });
  } catch (error) {
    console.error('Error fetching pending payments:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to fetch pending payments' });
  }
});

// Verify (confirm or reject) a payment by supervisor
router.post('/:id/verify', async (req, res) => {
  try {
    const { id } = req.params;
    const { action, supervisor_notes } = req.body; // action: 'confirm' or 'reject'
    const pid = parseInt(id, 10);
    if (isNaN(pid)) return res.status(400).json({ success: false, error: 'Invalid payment id' });

    if (action === 'confirm') {
      // mark payment confirmed and move service request forward
      const payRes = await pool.query(`UPDATE payments SET status = 'confirmed', updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`, [pid]);
      const payment = payRes.rows[0];
      if (payment && payment.service_request_id) {
        // Update service request status to 'paid' when payment is confirmed
        await pool.query(`UPDATE service_requests SET status = 'paid', supervisor_notes = COALESCE(supervisor_notes, supervisor_notes), payment_status = 'paid', payment_required = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
        try { sse.broadcast('payment-verified', payment); } catch (ignore) {}
      }
      return res.json({ success: true, payment: payment });
    }

    if (action === 'reject') {
      const payRes = await pool.query(`UPDATE payments SET status = 'rejected', updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`, [pid]);
      const payment = payRes.rows[0];
      try { sse.broadcast('payment-rejected', payment); } catch (ignore) {}
      return res.json({ success: true, payment: payment });
    }

    res.status(400).json({ success: false, error: 'Invalid action' });
  } catch (error) {
    console.error('Error verifying payment:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to verify payment' });
  }
});

// Initialize a Chapa transaction and return checkout URL
router.post('/chapa/init', async (req, res) => {
  try {
    const { amount, currency = 'ETB', email, first_name = '', last_name = '', userId, serviceRequestId } = req.body;
    if (!amount || !email) return res.status(400).json({ success: false, error: 'Missing amount or email' });

    const tx_ref = `SR-${serviceRequestId || userId || 'anon'}-${Date.now()}`;

    // determine which payments column to use (service_request_id or legacy variants)
    const colsRes = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='payments'");
    const cols = (colsRes.rows || []).map(r => r.column_name);

    let ins;
    if (cols.includes('service_request_id')) {
      ins = await pool.query(`
        INSERT INTO payments (service_request_id, amount, currency, payment_method, total_amount, status, transaction_reference, created_at, updated_at)
        VALUES ($1,$2,$3,$4,$5,'pending',$6,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING *
      `, [serviceRequestId || null, amount, currency, 'Chapa', amount, tx_ref]);
    } else if (cols.includes('service_request_ticketid_int')) {
      // legacy integer ticket id
      // if serviceRequestId is not numeric, leave null; if numeric, confirm it exists to avoid FK violation
      let srInt = serviceRequestId && !isNaN(parseInt(serviceRequestId, 10)) ? parseInt(serviceRequestId, 10) : null;
      if (srInt) {
        const check = await pool.query(`SELECT 1 FROM public."ServiceRequest" WHERE ticketid = $1 LIMIT 1`, [srInt]);
        if (!check.rows || check.rows.length === 0) {
          srInt = null; // don't attempt to insert invalid FK
        }
      }
      ins = await pool.query(`
        INSERT INTO payments (service_request_ticketid_int, amount, currency, payment_method, total_amount, status, transaction_reference, created_at, updated_at)
        VALUES ($1,$2,$3,$4,$5,'pending',$6,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING *
      `, [srInt, amount, currency, 'Chapa', amount, tx_ref]);
    } else if (cols.includes('service_request_ticketid')) {
      ins = await pool.query(`
        INSERT INTO payments (service_request_ticketid, amount, currency, payment_method, total_amount, status, transaction_reference, created_at, updated_at)
        VALUES ($1,$2,$3,$4,$5,'pending',$6,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING *
      `, [serviceRequestId ? String(serviceRequestId) : null, amount, currency, 'Chapa', amount, tx_ref]);
    } else {
      // fallback: insert without any service_request linkage
      ins = await pool.query(`
        INSERT INTO payments (amount, currency, payment_method, total_amount, status, transaction_reference, created_at, updated_at)
        VALUES ($1,$2,$3,$4,'pending',$5,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP) RETURNING *
      `, [amount, currency, 'Chapa', amount, tx_ref]);
    }

    // call Chapa initialize
    const chapaInitUrl = (process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1') + '/transaction/initialize';
    if (!fetchImpl) return res.status(500).json({ success: false, error: 'Server fetch not available. Install node-fetch or use Node 18+' });

    const payload = {
      amount,
      currency,
      email,
      first_name,
      last_name,
      tx_ref,
      // Use server-side callback so our backend can verify and update payment records reliably,
      // then redirect the user back to the frontend callback URL.
      callback_url: `${process.env.APP_URL || ''}/api/payments/chapa/callback`
    };

    const r = await fetchImpl(chapaInitUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.CHAPA_SECRET_KEY}`
      },
      body: JSON.stringify(payload)
    }).catch(err => {
      console.error('Fetch error details:', err.message, err.code);
      throw err;
    });

    const data = await r.json();
    console.log('Chapa initialize response:', JSON.stringify(data));
    if (!data) return res.status(500).json({ success: false, error: 'Empty response from Chapa' });

    // Chapa returns data.data.checkout_url
    const checkoutUrl = data?.data?.checkout_url || data?.data?.result?.checkout_url;
    if (!checkoutUrl) {
      console.error('Chapa init failed: no checkout_url in response', data);
      return res.status(500).json({ success: false, error: 'Failed to initialize Chapa', chapa: data });
    }

    return res.json({ success: true, checkout_url: checkoutUrl, tx_ref, payment: ins.rows[0] });
  } catch (error) {
    console.error('Error initializing Chapa:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to initialize Chapa' });
  }
});

// Verify a Chapa transaction by tx_ref
router.get('/chapa/verify/:tx_ref', async (req, res) => {
  try {
    const { tx_ref } = req.params;
    if (!tx_ref) return res.status(400).json({ success: false, error: 'Missing tx_ref' });

    const verifyUrl = (process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1') + `/transaction/verify/${encodeURIComponent(tx_ref)}`;
    if (!fetchImpl) return res.status(500).json({ success: false, error: 'Server fetch not available' });

    let r = await fetchImpl(verifyUrl, { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } });
    let data = await r.json().catch(() => null);
    console.log('Chapa verify response for', tx_ref, JSON.stringify(data));

    // If Chapa didn't recognize the provided identifier (e.g., frontend passed Chapa's `reference`),
    // try to find a local payment with chapa_reference = tx_ref and, if it has a stored transaction_reference,
    // re-run verification with that stored tx_ref.
    if (!data || !data.data) {
      try {
        const found = await pool.query(`SELECT * FROM payments WHERE chapa_reference = $1 OR transaction_reference = $1 LIMIT 1`, [tx_ref]);
        if (found.rows && found.rows.length > 0) {
          const local = found.rows[0];
          if (local.transaction_reference && local.transaction_reference !== tx_ref) {
            // re-run verify with the stored tx_ref
            const fallbackVerifyUrl = (process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1') + `/transaction/verify/${encodeURIComponent(local.transaction_reference)}`;
            r = await fetchImpl(fallbackVerifyUrl, { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } });
            data = await r.json().catch(() => null);
            console.log('Fallback Chapa verify response for', local.transaction_reference, JSON.stringify(data));
          } else {
            // No useful tx_ref to verify against; fall through so we can still attempt to update by chapa_reference later
            data = null;
          }
        }
      } catch (e) {
        console.error('Error during fallback lookup for chapa reference:', e && e.stack ? e.stack : e);
      }
    }
    if (!data) {
      // No verification data from Chapa; continue to attempt local updates below (match by chapa_reference)
      console.warn('Chapa verify returned no data for', tx_ref, '— will attempt local chapa_reference match');
    }

    // Determine success from response shape
    const chapaStatus = data?.data?.status || data?.status || (data?.data && data.data.tx_status);
    const success = chapaStatus === 'success' || chapaStatus === 'paid' || chapaStatus === 'authorized';

    // update local payment record matching tx_ref; store full response and chapa reference when present
    const chapaRef = data?.data?.reference || data?.data?.id || data?.data?.tx_ref || null;
    // Try update by our original tx_ref first
    let upd = await pool.query(`UPDATE payments SET status = $1, transaction_reference = COALESCE(transaction_reference,$2), chapa_reference = COALESCE(chapa_reference,$3), response = $4, updated_at = CURRENT_TIMESTAMP WHERE transaction_reference = $2 RETURNING *`, [success ? 'confirmed' : 'failed', tx_ref, chapaRef, data]);
    let payment = upd.rows[0];
    // If no payment found by transaction_reference, try matching by chapa_reference (Chapa's own reference) in case callback provided only that
    if (!payment && chapaRef) {
      upd = await pool.query(`UPDATE payments SET status = $1, chapa_reference = COALESCE(chapa_reference,$2), transaction_reference = COALESCE(transaction_reference,$3), response = $4, updated_at = CURRENT_TIMESTAMP WHERE chapa_reference = $2 RETURNING *`, [success ? 'confirmed' : 'failed', chapaRef, tx_ref, data]);
      payment = upd.rows[0];
      console.log('Chapa verify matched by chapa_reference for', chapaRef);
    }

    if (success && payment && payment.service_request_id) {
      // Update service request status to 'paid' when payment is confirmed
      await pool.query(`UPDATE service_requests SET status = 'paid', payment_status = 'paid', payment_required = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
      try { sse.broadcast('payment-verified', payment); } catch (ignore) {}
    }

    return res.json({ success: true, chapa: data, payment: payment || null, verified: success });
  } catch (error) {
    console.error('Error verifying Chapa tx:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to verify Chapa transaction' });
  }
});

// Server-side callback endpoint that Chapa will redirect to after payment.
// This verifies the transaction on the server, updates records, then redirects
// the user back to the frontend callback URL with the tx_ref and a simple result flag.
router.get('/chapa/callback', async (req, res) => {
  try {
    const q = req.query || {};
    console.log('Chapa callback received with query params:', JSON.stringify(q));
    console.log('Full URL:', req.originalUrl);
    
    const txCandidates = ['tx_ref', 'txref', 'trx_ref', 'txref_id', 'transaction_reference', 'reference'];
    let tx_ref = null;
    for (const k of txCandidates) {
      if (q[k]) { tx_ref = q[k]; break; }
    }
    // If no tx_ref in query, attempt to read from body (rare for GET)
    if (!tx_ref && req.body) {
      for (const k of txCandidates) {
        if (req.body[k]) { tx_ref = req.body[k]; break; }
      }
    }

    if (!tx_ref) {
      console.warn('No tx_ref found in callback. Query params:', Object.keys(q));
      // Redirect back to frontend with an error indicator
      const frontend = process.env.CHAPA_CALLBACK_URL || (process.env.FRONTEND_URL || 'http://localhost:5173') + '/payments/chapa/callback';
      const dest = `${frontend}?verified=false&error=no_tx_ref`;
      return res.redirect(dest);
    }
    
    console.log('Found tx_ref:', tx_ref);

    // Reuse the verify logic: call Chapa verify endpoint
    const verifyUrl = (process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1') + `/transaction/verify/${encodeURIComponent(tx_ref)}`;
    if (!fetchImpl) return res.status(500).json({ success: false, error: 'Server fetch not available' });

    let r = await fetchImpl(verifyUrl, { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } });
    let data = await r.json().catch(() => null);
    console.log('Chapa callback verify response for', tx_ref, JSON.stringify(data));

    // Determine success
    const chapaStatus = data?.data?.status || data?.status || (data?.data && data.data.tx_status);
    const success = chapaStatus === 'success' || chapaStatus === 'paid' || chapaStatus === 'authorized';

    const chapaRef = data?.data?.reference || data?.data?.id || data?.data?.tx_ref || null;
    // Try update by our original tx_ref first
    let upd = await pool.query(`UPDATE payments SET status = $1, transaction_reference = COALESCE(transaction_reference,$2), chapa_reference = COALESCE(chapa_reference,$3), response = $4, updated_at = CURRENT_TIMESTAMP WHERE transaction_reference = $2 RETURNING *`, [success ? 'confirmed' : 'failed', tx_ref, chapaRef, data]);
    let payment = upd.rows[0];
    if (!payment && chapaRef) {
      upd = await pool.query(`UPDATE payments SET status = $1, chapa_reference = COALESCE(chapa_reference,$2), transaction_reference = COALESCE(transaction_reference,$3), response = $4, updated_at = CURRENT_TIMESTAMP WHERE chapa_reference = $2 RETURNING *`, [success ? 'confirmed' : 'failed', chapaRef, tx_ref, data]);
      payment = upd.rows[0];
    }

    if (success && payment && payment.service_request_id) {
      await pool.query(`UPDATE service_requests SET status = 'paid', payment_status = 'paid', payment_required = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
      try { sse.broadcast('payment-verified', payment); } catch (ignore) {}
    }

    // Redirect back to the frontend callback page so the user sees a friendly UI.
    const frontend = process.env.CHAPA_CALLBACK_URL || (process.env.FRONTEND_URL || 'http://localhost:5173') + '/payments/chapa/callback';
    const dest = `${frontend}?tx_ref=${encodeURIComponent(tx_ref)}&verified=${success ? 'true' : 'false'}`;
    console.log('Redirecting to:', dest);
    
    // Note: Chapa calls this from their server, not the user's browser, so redirect won't work.
    // Instead, we'll respond with success and let the frontend detect the payment status change via SSE or polling.
    return res.json({ success: true, verified: success, tx_ref, payment });
  } catch (error) {
    console.error('Error handling server-side chapa callback:', error && error.stack ? error.stack : error);
    const frontend = process.env.CHAPA_CALLBACK_URL || (process.env.FRONTEND_URL || 'http://localhost:5173') + '/payments/chapa/callback';
    return res.redirect(`${frontend}?verified=false&error=server_error`);
  }
});

// Webhook endpoint (Chapa) - verifies tx_ref and updates records
router.post('/chapa/webhook', async (req, res) => {
  try {
    // Verify webhook signature if secret is configured
    const secret = process.env.CHAPA_WEBHOOK_SECRET;
    if (secret) {
      const sigHeader = req.headers['x-chapa-signature'] || req.headers['x-signature'] || req.headers['x-chapa-sign'] || '';
      if (!sigHeader) {
        console.warn('Missing Chapa webhook signature header');
        return res.status(400).json({ success: false, error: 'Missing signature header' });
      }
      const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
      const expected = crypto.createHmac('sha256', secret).update(raw).digest('hex');
      if (sigHeader !== expected) {
        console.warn('Invalid Chapa webhook signature', { got: sigHeader, expected });
        return res.status(400).json({ success: false, error: 'Invalid signature' });
      }
    }

    const body = req.body || {};
    console.log('Incoming Chapa webhook payload:', JSON.stringify(body));
    
    // Try to extract our tx_ref first; fallback to Chapa's own reference
    const tx_ref = body?.data?.tx_ref || body?.data?.txRef || body?.data?.trx_ref || body?.tx_ref || body?.txRef || body?.trx_ref || null;
    const chapaRefFromBody = body?.data?.reference || body?.data?.reference_id || body?.data?.id || body?.reference || body?.id || null;
    const statusFromBody = body?.data?.status || body?.status || body?.event || null;

    if (tx_ref) {
      // Prefer server-side verification when we have tx_ref
      const verifyUrl = (process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1') + `/transaction/verify/${encodeURIComponent(tx_ref)}`;
      if (!fetchImpl) {
        console.warn('Fetch not available, using webhook payload status');
        const success = statusFromBody === 'success' || statusFromBody === 'charge.success';
        const upd = await pool.query(`UPDATE payments SET status = $1, response = $2, updated_at = CURRENT_TIMESTAMP WHERE transaction_reference = $3 RETURNING *`, [success ? 'confirmed' : 'failed', body, tx_ref]);
        const payment = upd.rows[0];
        if (success && payment && payment.service_request_id) {
          await pool.query(`UPDATE service_requests SET status = 'paid', payment_status = 'paid', payment_required = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
          try { sse.broadcast('payment-verified', payment); } catch (ignore) {}
        }
        return res.json({ success: true });
      }
      
      try {
        const r = await fetchImpl(verifyUrl, { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } });
        const data = await r.json();
        console.log('Chapa webhook verify response for', tx_ref, JSON.stringify(data));
        const chapaStatus = data?.data?.status || data?.status;
        const success = chapaStatus === 'success' || chapaStatus === 'paid' || chapaStatus === 'authorized';

        const chapaRef = data?.data?.reference || data?.data?.id || data?.data?.tx_ref || null;
        const upd = await pool.query(`UPDATE payments SET status = $1, chapa_reference = COALESCE(chapa_reference,$2), response = $3, updated_at = CURRENT_TIMESTAMP WHERE transaction_reference = $4 RETURNING *`, [success ? 'confirmed' : 'failed', chapaRef, data, tx_ref]);
        const payment = upd.rows[0];
        if (success && payment && payment.service_request_id) {
          await pool.query(`UPDATE service_requests SET status = 'paid', payment_status = 'paid', payment_required = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
          try { sse.broadcast('payment-verified', payment); } catch (ignore) {}
        }
        return res.json({ success: true });
      } catch (verifyErr) {
        console.error('Error verifying transaction in webhook:', verifyErr && verifyErr.stack ? verifyErr.stack : verifyErr);
        // Fall through to try chapaRefFromBody
      }
    }

    // If no tx_ref or verification failed, try matching by chapa_reference
    if (chapaRefFromBody) {
      const success = statusFromBody === 'success' || statusFromBody === 'charge.success';
      const upd = await pool.query(`UPDATE payments SET status = $1, chapa_reference = COALESCE(chapa_reference,$2), response = $3, updated_at = CURRENT_TIMESTAMP WHERE chapa_reference = $2 RETURNING *`, [success ? 'confirmed' : 'failed', chapaRefFromBody, body]);
      const payment = upd.rows[0];
      if (success && payment && payment.service_request_id) {
        await pool.query(`UPDATE service_requests SET status = 'paid', payment_status = 'paid', payment_required = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
        try { sse.broadcast('payment-verified', payment); } catch (ignore) {}
      }
      return res.json({ success: true });
    }

    return res.status(400).json({ success: false, error: 'Missing tx_ref or chapa reference in webhook' });
  } catch (error) {
    console.error('Error handling Chapa webhook:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Webhook processing failed' });
  }
});

// Get latest payment for a given service request / ticket id
router.get('/by-ticket/:ticketId', async (req, res) => {
  try {
    const { ticketId } = req.params;
    if (!ticketId) return res.status(400).json({ success: false, error: 'Missing ticketId' });

    // Try numeric matches first
    const maybeInt = !isNaN(parseInt(ticketId, 10)) ? parseInt(ticketId, 10) : null;
    let result;
    if (maybeInt) {
      result = await pool.query(`SELECT * FROM payments WHERE service_request_ticketid_int = $1 OR service_request_id = $1 ORDER BY created_at DESC LIMIT 1`, [maybeInt]);
      if (result.rows && result.rows.length > 0) return res.json({ success: true, payment: result.rows[0] });
    }

    // Fallback to text ticket id
    result = await pool.query(`SELECT * FROM payments WHERE service_request_ticketid = $1 ORDER BY created_at DESC LIMIT 1`, [String(ticketId)]);
    return res.json({ success: true, payment: result.rows[0] || null });
  } catch (error) {
    console.error('Error fetching payment by ticket:', error && error.stack ? error.stack : error);
    res.status(500).json({ success: false, error: 'Failed to fetch payment' });
  }
});

module.exports = router;

