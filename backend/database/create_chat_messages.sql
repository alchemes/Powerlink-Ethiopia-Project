-- Create ChatMessage table used by backend
CREATE TABLE IF NOT EXISTS "ChatMessage" (
  id BIGSERIAL PRIMARY KEY,
  conversation_id TEXT,
  sender_id INTEGER NOT NULL,
  sender_role VARCHAR(50) NOT NULL,
  recipient_id INTEGER,
  parent_message_id BIGINT,
  service_request_id INTEGER,
  message TEXT NOT NULL,
  message_type VARCHAR(50) DEFAULT 'text',
  attachments JSONB,
  metadata JSONB,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_chatmessage_conversation_id ON "ChatMessage" (conversation_id);
CREATE INDEX IF NOT EXISTS idx_chatmessage_sender_id ON "ChatMessage" (sender_id);
CREATE INDEX IF NOT EXISTS idx_chatmessage_recipient_id ON "ChatMessage" (recipient_id);
CREATE INDEX IF NOT EXISTS idx_chatmessage_created_at ON "ChatMessage" (created_at);

-- End
