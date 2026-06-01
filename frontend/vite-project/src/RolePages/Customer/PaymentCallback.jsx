import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../../config/api';

const PaymentCallback = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState('pending');
  const [message, setMessage] = useState('Verifying payment...');

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const txCandidates = ['tx_ref', 'txref', 'txref_id', 'transaction_reference', 'reference'];
    let tx_ref = null;
    for (const k of txCandidates) {
      if (q.get(k)) { tx_ref = q.get(k); break; }
    }

    // If no tx_ref in URL, try to get from sessionStorage (in case Chapa didn't redirect)
    if (!tx_ref) {
      tx_ref = sessionStorage.getItem('chapa_tx_ref');
    }

    if (!tx_ref) {
      // Some providers return data in hash or different key; show instruction
      setStatus('error');
      setMessage('No transaction reference found in the callback URL.');
      return;
    }

    (async () => {
      try {
        setStatus('pending');
        setMessage('Verifying payment with server...');
        const res = await fetch(`${API_BASE_URL}/api/payments/chapa/verify/${encodeURIComponent(tx_ref)}`);
        const data = await res.json();
        if (!data.success) {
          setStatus('error');
          setMessage(data.error || 'Verification failed');
          return;
        }

        if (data.verified || (data.payment && data.payment.status === 'confirmed')) {
          setStatus('success');
          setMessage('Payment confirmed. Thank you!');
          // Clear stored tx_ref
          sessionStorage.removeItem('chapa_tx_ref');
          sessionStorage.removeItem('chapa_payment_id');
          // Auto-redirect after 2 seconds
          setTimeout(() => navigate('/tickets'), 2000);
        } else {
          setStatus('failed');
          setMessage('Payment not successful. Please contact support.');
        }
      } catch (err) {
        console.error('Verification error:', err);
        setStatus('error');
        setMessage('Failed to verify payment. Try again later.');
      }
    })();
  }, [location.search, navigate]);

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded shadow text-center">
      <h2 className="text-2xl font-bold mb-4">Payment Status</h2>
      <p className="mb-4">{message}</p>

      {status === 'pending' && <div className="text-sm text-gray-600">This may take a few seconds...</div>}
      {status === 'success' && (
        <div>
          <div className="text-green-600 font-semibold mb-4">Payment successful</div>
          <button onClick={() => navigate('/notifications')} className="px-4 py-2 bg-blue-600 text-white rounded">Go to Notifications</button>
        </div>
      )}

      {status === 'failed' && (
        <div>
          <div className="text-red-600 font-semibold mb-4">Payment failed</div>
          <button onClick={() => navigate('/payments')} className="px-4 py-2 bg-gray-700 text-white rounded">Retry Payment</button>
        </div>
      )}

      {status === 'error' && (
        <div>
          <div className="text-red-600 font-semibold mb-4">Error</div>
          <div className="text-sm text-gray-600 mb-4">{message}</div>
          <button onClick={() => navigate('/payments')} className="px-4 py-2 bg-gray-700 text-white rounded">Back to Payments</button>
        </div>
      )}
    </div>
  );
};

export default PaymentCallback;
