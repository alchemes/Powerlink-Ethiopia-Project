import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { API_ENDPOINTS } from '../../config/api';

const PaymentPage = () => {
  const { ticketId } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState('Bank Transfer');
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
      // Create payment record
      const payload = {
        service_request_id: ticket.id,
        bp_number: ticket.bp_number || null,
        service_type: ticket.service_type,
        amount: ticket.invoice_amount || (ticket.total_amount || 0) || amountPaid || 0,
        payment_method: method,
        fee_breakdown: null,
        total_amount: ticket.invoice_amount || amountPaid || 0,
        due_date: ticket.payment_due_date || null
      };

      const pRes = await fetch('/api/payments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const pData = await pRes.json();
      if (!pData.success) throw new Error(pData.error || 'Failed to create payment');
      const payment = pData.payment;

      // If receipt provided, upload it
      if (receiptFile) {
        const form = new FormData();
        form.append('receipt', receiptFile);
        form.append('service_request_id', ticket.id);
        form.append('transaction_reference', transactionRef);
        form.append('amount_paid', amountPaid || payload.total_amount);
        form.append('paid_at', new Date().toISOString());

        const up = await fetch(`/api/payments/${payment.id}/receipt`, { method: 'POST', body: form });
        const upData = await up.json();
        if (!upData.success) throw new Error(upData.error || 'Failed to upload receipt');
      }

      alert('Payment submission recorded. Awaiting verification.');
      navigate('/notifications');
    } catch (err) {
      console.error(err);
      alert('Payment submission failed: ' + (err.message || err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!ticket) return <div className="p-6">Ticket not found.</div>;

  return (
    <div className="max-w-3xl mx-auto p-6 bg-white rounded shadow">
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
          <select value={method} onChange={e => setMethod(e.target.value)} className="mt-1 block w-full border rounded p-2">
            <option>Bank Transfer</option>
            <option>Mobile Money</option>
            <option>In-Person at EEU Office</option>
            <option>Bank Branch</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Transaction / Reference ID</label>
          <input value={transactionRef} onChange={e => setTransactionRef(e.target.value)} className="mt-1 block w-full border rounded p-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Bank Name (if applicable)</label>
          <input value={bankName} onChange={e => setBankName(e.target.value)} className="mt-1 block w-full border rounded p-2" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Upload Payment Receipt (PDF, JPG, PNG)</label>
          <input type="file" accept="application/pdf,image/*" onChange={handleFileChange} className="mt-1" />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={submitting} className="px-4 py-2 bg-blue-600 text-white rounded">{submitting ? 'Submitting...' : 'Submit Payment Confirmation'}</button>
        </div>
      </form>
    </div>
  );
};

export default PaymentPage;
