SELECT id, service_request_id, service_request_ticketid_int, service_request_ticketid, transaction_reference, chapa_reference, status, amount, created_at, updated_at
FROM public.payments
ORDER BY created_at DESC
LIMIT 20;