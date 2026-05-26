const express = require('express');
const router = express.Router();
const { fetchMessages, createMessage } = require('../helpers/chat');
const sse = require('../sse');
const pool = require('../config/database');

// GET /api/chat/:conversationId
router.get('/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const limit = parseInt(req.query.limit, 10) || 200;
    const rows = await fetchMessages(conversationId, limit);
    res.json(rows);
  } catch (err) {
    console.error('chat fetch error', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/send
router.post('/send', async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !payload.conversation_id || !payload.sender_id || !payload.message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const row = await createMessage(payload);

    // Broadcast via SSE to any connected clients
    try {
      sse.broadcast('chat_message', row);
    } catch (e) {
      console.warn('SSE broadcast failed', e.message || e);
    }

    res.status(201).json(row);
  } catch (err) {
    console.error('chat send error', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/:conversationId/mark-read
router.post('/:conversationId/mark-read', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { user_id } = req.body;
    if (!user_id) return res.status(400).json({ error: 'user_id required' });

    const sql = `UPDATE "ChatMessage" SET read_at = now() WHERE conversation_id = $1 AND (recipient_id = $2 OR recipient_id IS NULL) AND read_at IS NULL RETURNING *`;
    const { rows } = await pool.query(sql, [conversationId, user_id]);

    // broadcast read event with affected message ids
    const readEvent = { conversation_id: conversationId, user_id, message_ids: rows.map(r=>r.id) };
    try { sse.broadcast('chat_read', readEvent); } catch (e) { /* ignore */ }

    res.json({ updated: rows.length, rows });
  } catch (err) {
    console.error('mark-read error', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/chat/:conversationId/typing
router.post('/:conversationId/typing', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { user_id, is_typing } = req.body;
    if (!user_id) return res.status(400).json({ error: 'user_id required' });

    const payload = { conversation_id: conversationId, user_id, is_typing: !!is_typing };
    try { sse.broadcast('chat_typing', payload); } catch (e) { /* ignore */ }

    res.json({ ok: true });
  } catch (err) {
    console.error('typing error', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
