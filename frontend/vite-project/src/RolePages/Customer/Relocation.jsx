import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, Send } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import SpinLoader from '../../components/SpinLoader';

const Relocation = ({ initialFormData = {} }) => {
  const navigate = useNavigate();
  const [mode, setMode] = useState('move-connection'); // move-connection | pole-relocation
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [ticketId, setTicketId] = useState('');

  const [form, setForm] = useState({
    // move-connection specific
    newCity: 'Addis Ababa',
    newSubCity: '',
    newWoreda: '',
    newHouseNumber: '',
    // pole-relocation specific
    nearbyLandmark: '',
    housePlotNumber: '',
    reason: '',
    otherReasonDetails: '',
    documents: []
  });

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    setForm(f => ({ ...f, documents: [...f.documents, ...files] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (mode === 'move-connection') {
      if (!form.newHouseNumber) newErrors.newHouseNumber = 'New house/plot number is required';
    } else {
        if (!form.reason) newErrors.reason = 'Reason is required';
        if (form.reason === 'other' && !form.otherReasonDetails) newErrors.otherReasonDetails = 'Please specify the reason';
      }

    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setSubmitting(true);
    try {
      const id = `SRV-2024-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`;
      setTicketId(id);

      // upload documents if any
      const uploadForm = new FormData();
      uploadForm.append('ticketId', id);
      form.documents.forEach(f => uploadForm.append('documents', f));
      const upRes = await fetch(API_ENDPOINTS.uploads.serviceDocuments, { method: 'POST', body: uploadForm });
      const upData = await upRes.json();
      if (!upData.success) throw new Error(upData.error || 'Upload failed');

      const documents = upData.documents;
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const userId = user?.id || user?.userID || user?.ID || null;
      const fullName = user?.firstName ? `${user.firstName} ${user.lastName}` : (user?.username || 'Customer');
      const phone = user?.phone || 'Unknown';
      const fullAddress = mode === 'move-connection' ? `${form.newCity}, ${form.newWoreda}` : form.nearbyLandmark;

      const payload = {
        ticketId: id,
        serviceType: 'relocation',
        relocationType: mode,
        createdBy: userId,
        fullName,
        phone,
        fullAddress,
        documents
      };

      if (mode === 'move-connection') {
        payload.newAddress = {
          city: form.newCity,
          subCity: form.newSubCity,
          woreda: form.newWoreda,
          houseNumber: form.newHouseNumber
        };
      } else {
        payload.nearbyLandmark = form.nearbyLandmark;
        payload.housePlotNumber = form.housePlotNumber || null;
        payload.reason = form.reason;
      }

      const res = await fetch(API_ENDPOINTS.serviceRequests.base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to submit relocation request');

      setSubmitted(true);
      setErrors({});
    } catch (err) {
      setErrors({ submit: err.message || 'Submission failed' });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-6 bg-white rounded-xl shadow text-center">
        <CheckCircle className="mx-auto text-green-500 mb-4" size={64} />
        <h3 className="text-xl font-bold">Relocation Request Submitted</h3>
        <p className="mt-2">Ticket #{ticketId}</p>
        <button onClick={() => navigate('/ticket')} className="mt-4 px-6 py-2 bg-blue-600 text-white rounded">Track Request</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {submitting && <SpinLoader message="Uploading documents & submitting relocation request..." />}
      <div className="bg-gray-50 p-4 rounded">
        <h3 className="text-lg font-bold mb-2">Moving an Existing Electricity Connection</h3>
        <p className="text-sm">This means transferring your electricity service/account from one address to another — like when you move house. Your meter moves to the new location and the service drop wire is reconnected.</p>
      </div>

      <div className="bg-gray-50 p-4 rounded">
        <h3 className="text-lg font-bold mb-2">Pole Relocation (Mazewawer)</h3>
        <p className="text-sm">This means physically moving an electric pole from one spot to another on the street or area — the pole stays in the same neighborhood but changes its physical position. No account changes.</p>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <div className="flex gap-4 mb-4">
          <label className={`p-3 border rounded cursor-pointer ${mode === 'move-connection' ? 'bg-blue-50 border-blue-400' : ''}`}>
            <input type="radio" name="relocationMode" checked={mode === 'move-connection'} onChange={() => setMode('move-connection')} className="mr-2" /> Move Existing Connection
          </label>
          <label className={`p-3 border rounded cursor-pointer ${mode === 'pole-relocation' ? 'bg-blue-50 border-blue-400' : ''}`}>
            <input type="radio" name="relocationMode" checked={mode === 'pole-relocation'} onChange={() => setMode('pole-relocation')} className="mr-2" /> Pole Relocation
          </label>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          

          {mode === 'move-connection' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block mb-2 font-medium">City</label>
                  <input className="w-full p-3 border rounded bg-gray-100" value={form.newCity} disabled />
                </div>
                <div>
                  <label className="block mb-2 font-medium">New Subcity / Kifle Ketema</label>
                  <input className="w-full p-3 border rounded" value={form.newSubCity} onChange={e => setForm({ ...form, newSubCity: e.target.value })} />
                </div>
                <div>
                  <label className="block mb-2 font-medium">New Woreda</label>
                  <input className="w-full p-3 border rounded" value={form.newWoreda} onChange={e => setForm({ ...form, newWoreda: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block mb-2 font-medium">House / Plot Number (new)</label>
                <input className="w-full p-3 border rounded" value={form.newHouseNumber} onChange={e => setForm({ ...form, newHouseNumber: e.target.value })} />
                {errors.newHouseNumber && <p className="text-red-500 text-sm mt-1">{errors.newHouseNumber}</p>}
              </div>

              
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block mb-2 font-medium">Nearby Landmark</label>
                <input className="w-full p-3 border rounded" value={form.nearbyLandmark} onChange={e => setForm({ ...form, nearbyLandmark: e.target.value })} placeholder="e.g. Near St. Michael Church" />
                {errors.nearbyLandmark && <p className="text-red-500 text-sm mt-1">{errors.nearbyLandmark}</p>}
              </div>

              <div>
                <label className="block mb-2 font-medium">House / Plot Number (if available)</label>
                <input className="w-full p-3 border rounded" value={form.housePlotNumber} onChange={e => setForm({ ...form, housePlotNumber: e.target.value })} />
              </div>

                      <div>
                        <label className="block mb-2 font-medium">Reason for Relocation</label>
                        <select className="w-full p-3 border rounded" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}>
                          <option value="">Select reason</option>
                          <option value="road_widening">Road widening</option>
                          <option value="construction">Construction nearby</option>
                          <option value="safety">Safety concern</option>
                          <option value="obstruction">Obstruction to property</option>
                          <option value="upgrade">Upgrade / Maintenance</option>
                          <option value="other">Other</option>
                        </select>
                        {form.reason === 'other' && (
                          <input className="w-full mt-2 p-3 border rounded" placeholder="Please specify" value={form.otherReasonDetails} onChange={e => setForm({ ...form, otherReasonDetails: e.target.value })} />
                        )}
                        {errors.reason && <p className="text-red-500 text-sm mt-1">{errors.reason}</p>}
                        {errors.otherReasonDetails && <p className="text-red-500 text-sm mt-1">{errors.otherReasonDetails}</p>}
                      </div>
            </div>
          )}

          <div>
            <label className="block mb-2 font-medium">Supporting Documents (photos, permits)</label>
            <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleFiles} />
            {form.documents.length > 0 && <p className="text-sm text-green-600 mt-1">{form.documents.length} file(s) selected</p>}
          </div>

          {errors.submit && (
            <div className="bg-red-50 border border-red-200 p-4 rounded-lg flex items-center">
              <AlertCircle className="text-red-500 mr-3" />
              <span className="text-red-600">{errors.submit}</span>
            </div>
          )}

          <div className="pt-2">
            <button type="submit" disabled={submitting} className={`w-full py-3 bg-blue-600 text-white rounded-lg flex items-center justify-center transition-all ${submitting ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'}`}>
              {submitting ? 'Uploading Documents & Submitting...' : <><Send size={20} className="mr-2" /> Submit Relocation Request</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Relocation;
