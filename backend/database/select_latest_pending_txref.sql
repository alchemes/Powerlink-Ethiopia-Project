SELECT transaction_reference
FROM public.payments
WHERE status = 'pending' AND transaction_reference IS NOT NULL
ORDER BY created_at DESC
LIMIT 1;