-- Create payments table to record payment attempts and receipts
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    service_request_id INTEGER REFERENCES service_requests(id) ON DELETE CASCADE,
    bp_number VARCHAR(100),
    service_type VARCHAR(100),
    amount NUMERIC(12,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'ETB',
    payment_method VARCHAR(100),
    fee_breakdown JSONB,
    total_amount NUMERIC(12,2),
    due_date DATE,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending','pending_verification','confirmed','rejected','failed')),
    transaction_reference VARCHAR(200),
    receipt_path VARCHAR(1000),
    paid_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_service_request_id ON payments(service_request_id);
CREATE INDEX idx_payments_status ON payments(status);
