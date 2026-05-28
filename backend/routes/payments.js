const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const sse = require('../sse');

const router = express.Router();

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
        await pool.query(`UPDATE service_requests SET status = 'approved', supervisor_notes = COALESCE(supervisor_notes, supervisor_notes), updated_at = CURRENT_TIMESTAMP WHERE id = $1`, [payment.service_request_id]);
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

module.exports = router;
