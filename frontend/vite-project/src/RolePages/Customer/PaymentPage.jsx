import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API_BASE_URL, { API_ENDPOINTS } from '../../config/api';
import SpinLoader from '../../components/SpinLoader';

const PaymentPage = () => {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('Chapa');
  const [transactionRef, setTransactionRef] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [bankName, setBankName] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const userId = user?.id;
        let ticketsRes;
        if (userId) {
          ticketsRes = await fetch(API_ENDPOINTS.serviceRequests.byUser(userId));
        } else {
          ticketsRes = await fetch(API_ENDPOINTS.serviceRequests.all);
        }
        const data = await ticketsRes.json();
        const list = data.tickets || data.requests || [];
        const found = list.find(t => String(t.ticket_id) === String(ticketId) || String(t.id) === String(ticketId));
        setTicket(found || null);
      } catch (err) {
        console.error('Failed to load ticket:', err);
        setTicket(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [ticketId]);

  const handleFileChange = (e) => setReceiptFile(e.target.files[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ticket) return alert('Ticket not loaded');
    setSubmitting(true);
    try {
      // Initialize Chapa transaction via backend
      const amount = Number(amountPaid || ticket.invoice_amount || ticket.total_amount || 0);
      const email = ticket.requested_by_email || ticket.email || (JSON.parse(localStorage.getItem('user') || 'null')?.email);

      if (!amount || amount <= 0) {
        alert('Please enter a valid amount to pay.');
        setSubmitting(false);
        return;
      }

      if (!email) {
        alert('No email available for the customer. Please ensure your account has an email and try again.');
        setSubmitting(false);
        return;
      }

      const initPayload = {
        amount,
        currency: 'ETB',
        email,
        first_name: ticket.requested_by_name || ticket.full_name || '',
        last_name: '',
        userId: JSON.parse(localStorage.getItem('user') || 'null')?.id,
        serviceRequestId: ticket.id || ticket.ticket_id
      };

      const r = await fetch(`${API_BASE_URL}/api/payments/chapa/init`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(initPayload)
      });

      let data;
      try {
        data = await r.json();
      } catch (parseErr) {
        const text = await r.text();
        throw new Error('Invalid response from server: ' + text);
      }

      if (!r.ok || !data.success) throw new Error(data.error || 'Failed to initialize Chapa payment');

      // Redirect user to Chapa checkout
      if (data.checkout_url) {
        // Store tx_ref in sessionStorage so we can verify it later if needed
        if (data.tx_ref) {
          sessionStorage.setItem('chapa_tx_ref', data.tx_ref);
          sessionStorage.setItem('chapa_payment_id', data.payment?.id);
        }
        window.location.href = data.checkout_url;
        return;
      }

      alert('Payment initiation failed: no checkout URL returned');
    } catch (err) {
      console.error(err);
      alert('Payment submission failed: ' + (err.message || err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPayment = () => {
    const tx_ref = sessionStorage.getItem('chapa_tx_ref');
    if (!tx_ref) {
      alert('No transaction reference found. Please complete payment first.');
      return;
    }
    navigate(`/payments/chapa/callback?tx_ref=${encodeURIComponent(tx_ref)}`);
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!ticket) return <div className="p-6">Ticket not found.</div>;

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded shadow relative">
      {submitting && <SpinLoader message="Redirecting to Chapa..." />}
      <h2 className="text-2xl font-bold mb-4">Make Payment for {ticket.ticket_id || ticket.id}</h2>
      <p className="text-gray-700 mb-2">Service: {ticket.service_type}</p>
      <p className="text-gray-700 mb-4">Customer: {ticket.full_name || ticket.requested_by_name}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Amount to Pay (ETB)</label>
          <input type="number" step="0.01" value={amountPaid || ticket.invoice_amount || ''} onChange={e => setAmountPaid(e.target.value)} className="mt-1 block w-full border rounded p-2" placeholder="0.00" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Payment Method</label>
          <div className="mt-1 p-2 border rounded bg-gray-50">Chapa</div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded p-4 mb-4">
          <p className="text-sm text-blue-800">
            <strong>Test Mode Instructions:</strong> After clicking "Pay with Chapa", you'll be redirected to the Chapa checkout. 
            Complete the test payment, then look for a "Return to Merchant" button or use the "Verify Payment" button below.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={handleVerifyPayment} className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700">Verify Payment</button>
          <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">{submitting ? 'Redirecting...' : 'Pay with Chapa'}</button>
        </div>
      </form>
    </div>
  );
};

export default PaymentPage;
