import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API_BASE_URL, { API_ENDPOINTS } from '../../config/api';

const Payments = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [paymentsStatus, setPaymentsStatus] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const userId = user?.id;
        if (!userId) return setTickets([]);
        const res = await fetch(API_ENDPOINTS.serviceRequests.byUser(userId));
        const data = await res.json();
        const list = data.tickets || data.requests || [];

        // Filter tickets that likely require payment
        const candidates = list.filter(t => t.payment_required || t.payment_status === 'unpaid' || t.invoice_amount || t.total_amount);
        setTickets(candidates);

        // Fetch payment status for each candidate
        const statusMap = {};
        await Promise.all(candidates.map(async (t) => {
          try {
            const id = t.id || t.ticket_id;
            const res = await fetch(`${API_BASE_URL}/api/payments/by-ticket/${encodeURIComponent(id)}`);
            const data = await res.json();
            statusMap[id] = data.success && data.payment ? data.payment.status || 'pending' : 'unpaid';
          } catch (e) {
            statusMap[t.id || t.ticket_id] = 'unknown';
          }
        }));
        setPaymentsStatus(statusMap);
      } catch (err) {
        console.error('Failed to load payments list', err);
        setTickets([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  

  if (loading) return <div className="p-6">Loading payments...</div>;
  if (!tickets.length) return <div className="p-6">No payments found.</div>;

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded shadow">
      <h2 className="text-2xl font-bold mb-4">Payments</h2>
      <div className="space-y-4">
        {tickets.map(t => (
          <div key={t.id || t.ticket_id} className="p-4 border rounded flex justify-between items-center">
            <div>
              <div className="font-bold">{t.ticket_id || t.id}</div>
              <div className="text-sm text-gray-600">{t.service_type} • {t.full_name}</div>
              <div className="text-sm text-gray-700 mt-1">Amount: ETB {t.invoice_amount || t.total_amount || '0.00'}</div>
            </div>
            <div>
              <div className="text-sm text-gray-200 mb-1">Status: <span className={`font-semibold ${paymentsStatus[t.id || t.ticket_id] === 'confirmed' ? 'text-green-400' : 'text-yellow-300'}`}>{paymentsStatus[t.id || t.ticket_id] || 'unpaid'}</span></div>
              {paymentsStatus[t.id || t.ticket_id] === 'confirmed' ? (
                <button disabled className="px-4 py-2 bg-gray-400 text-white rounded">Paid</button>
              ) : (
                <Link to={`/payment/${t.id || t.ticket_id}`} className="px-4 py-2 bg-green-600 text-white rounded">Make Payment</Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Payments;
