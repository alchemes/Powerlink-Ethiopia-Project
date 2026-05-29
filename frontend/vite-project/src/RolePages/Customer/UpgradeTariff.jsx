import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const UpgradeTariff = () => {
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const navigate = useNavigate();

  const [currentTariff, setCurrentTariff] = useState('Loading...');
  const [newTariff, setNewTariff] = useState('silver');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const tariff = localStorage.getItem('currentTariff');
    if (tariff) setCurrentTariff(tariff);
    else setCurrentTariff('basic');
  }, []);

  const submitRequest = async (e) => {
    e && e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      if (!user) throw new Error('Not authenticated');

      const body = {
        service_type: 'tariff-change',
        description: `Upgrade tariff from ${currentTariff} to ${newTariff}`,
        requested_by: user.id,
        details: { from: currentTariff, to: newTariff, reason }
      };

      const res = await fetch(`${API_URL}/api/service-requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify(body)
      });

      const data = await res.json().catch(() => ({}));
      if (data && data.success) {
        setMessage({ type: 'success', text: 'Upgrade request submitted.' });
        localStorage.setItem('currentTariff', newTariff);
        setCurrentTariff(newTariff);
        setTimeout(() => navigate('/dashboard'), 1200);
      } else {
        setMessage({ type: 'error', text: data.message || 'Failed to submit request' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 bg-transparent">
      <div className="w-full max-w-3xl mx-auto bg-[#0b1220] rounded-2xl p-6 border border-[#172033] shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Tariff Change Request</h2>
          <button aria-label="close" onClick={() => navigate(-1)} className="text-gray-300 hover:text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={submitRequest} className="space-y-4">
          <div className="bg-[#07101a] p-4 rounded-lg border border-[#11202b]">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-300">Current tariff: <span className="font-medium text-white ml-2">{currentTariff}</span></div>
              <div className="text-sm text-gray-400">Choose upgrade</div>
            </div>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              <select aria-label="Select new tariff" value={newTariff} onChange={(e) => setNewTariff(e.target.value)} className="col-span-2 p-3 rounded-md bg-[#06111a] border border-[#123143] text-white">
                <option value="basic">Basic</option>
                <option value="silver">Silver</option>
                <option value="gold">Gold</option>
                <option value="premium">Premium</option>
              </select>
              <input aria-label="Optional reason" type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional reason" className="p-3 rounded-md bg-[#06111a] border border-[#123143] text-white" />
            </div>
          </div>

          {message && (
            <div className={`p-3 rounded ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {message.text}
            </div>
          )}

          <div>
            <button disabled={loading} type="submit" className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 rounded-lg bg-gradient-to-r from-teal-400 to-teal-500 hover:from-teal-500 hover:to-teal-600 text-white shadow-md">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9-7-9-7-2 2 6 5H3v2h13l-6 5 2 2z" />
              </svg>
              <span className="font-semibold">{loading ? 'Submitting...' : 'Submit Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpgradeTariff;
