const pool = require('../config/database');

async function fetchMessages(conversationId, limit = 200) {
  const sql = `SELECT * FROM "ChatMessage" WHERE conversation_id = $1 ORDER BY created_at ASC LIMIT $2`;
  const { rows } = await pool.query(sql, [conversationId, limit]);
  return rows;
}

async function createMessage(payload) {
  const sql = `INSERT INTO "ChatMessage"(
    conversation_id, sender_id, sender_role, recipient_id, message, message_type, attachments, metadata, service_request_id
  ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`;

  const values = [
    payload.conversation_id,
    payload.sender_id,
    payload.sender_role,
    payload.recipient_id || null,
    payload.message,
    payload.message_type || 'text',
    payload.attachments ? JSON.stringify(payload.attachments) : null,
    payload.metadata ? JSON.stringify(payload.metadata) : null,
    payload.service_request_id || null
  ];

  const { rows } = await pool.query(sql, values);
  return rows[0];
}

module.exports = { fetchMessages, createMessage };
