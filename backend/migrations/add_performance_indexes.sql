-- ============================================================
-- Performance Indexes for Powerlink Ethiopia
-- Run once: psql -U postgres -d power -f add_performance_indexes.sql
-- ============================================================

-- service_requests: most-used filters
CREATE INDEX IF NOT EXISTS idx_sr_created_by    ON service_requests (created_by);
CREATE INDEX IF NOT EXISTS idx_sr_status        ON service_requests (status);
CREATE INDEX IF NOT EXISTS idx_sr_assigned_to   ON service_requests (assigned_to);
CREATE INDEX IF NOT EXISTS idx_sr_ticket_id     ON service_requests (ticket_id);
CREATE INDEX IF NOT EXISTS idx_sr_service_type  ON service_requests (service_type);
CREATE INDEX IF NOT EXISTS idx_sr_created_at    ON service_requests (created_at DESC);

-- Composite: supervisor dashboard (status + priority + created_at ordering)
CREATE INDEX IF NOT EXISTS idx_sr_status_priority_created
  ON service_requests (status, priority, created_at DESC);

-- notifications table
CREATE INDEX IF NOT EXISTS idx_notif_user_id    ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notif_created_at ON notifications (created_at DESC);

-- users table (JOIN on userID and id)
CREATE INDEX IF NOT EXISTS idx_users_role       ON public.users (role);

-- tariff / name-change / relocation sub-tables
CREATE INDEX IF NOT EXISTS idx_tariff_sr_id     ON tariff_change_requests (service_request_id);
CREATE INDEX IF NOT EXISTS idx_namechange_sr_id ON name_change_requests (service_request_id);
CREATE INDEX IF NOT EXISTS idx_relocation_sr_id ON relocation_requests (service_request_id);

-- payments
CREATE INDEX IF NOT EXISTS idx_payments_sr_id   ON payments (service_request_id);

ANALYZE service_requests;
ANALYZE notifications;
ANALYZE public.users;
