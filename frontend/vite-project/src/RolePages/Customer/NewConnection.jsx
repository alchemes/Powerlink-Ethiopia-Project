import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, Send } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';

const NewConnection = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [generatedTicketId, setGeneratedTicketId] = useState('');

  const [formData, setFormData] = useState({
    fullName: '',
    idType: 'national_id',
    idNumber: '',
    city: 'Addis Ababa',
    subCity: '',
    woreda: '',
    houseNumber: '',
    phone: '',
    requestedLoad: '15A',
    proofOfOwnership: null,
    idCopy: null,
    buildingPermit: null
  });

  const handleFile = (field) => (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) setFormData(fd => ({ ...fd, [field]: f }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.fullName) newErrors.fullName = 'Full name is required';
    if (!formData.phone) newErrors.phone = 'Phone is required';
    if (!formData.idNumber) newErrors.idNumber = 'ID number is required';
    if (!formData.idCopy) newErrors.idCopy = 'ID copy is required';
    if (!formData.proofOfOwnership) newErrors.proofOfOwnership = 'Proof of ownership or lease is required';
    if (!formData.buildingPermit) newErrors.buildingPermit = 'Building permit is required';
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setSubmitting(true);
    try {
      const ticketId = `SRV-2024-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`;
      setGeneratedTicketId(ticketId);

      const uploadForm = new FormData();
      uploadForm.append('ticketId', ticketId);
      // match backend expectations: append documents (ID copy, proof of ownership, optional permit)
      [formData.idCopy, formData.proofOfOwnership, formData.buildingPermit].forEach(f => { if (f) uploadForm.append('documents', f); });

      const upRes = await fetch(API_ENDPOINTS.uploads.serviceDocuments, { method: 'POST', body: uploadForm });
      const upData = await upRes.json();
      if (!upData.success) throw new Error(upData.error || 'Upload failed');

      const documentMetadata = upData.documents;
      const fullAddress = [formData.city, formData.subCity, formData.woreda, formData.houseNumber].filter(Boolean).join(', ');

      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const userId = user?.id || null;

      const payload = {
        ticketId,
        serviceType: 'new-service',
        phone: formData.phone,
        fullName: formData.fullName,
        idType: formData.idType,
        idNumber: formData.idNumber,
        address: {
          city: formData.city,
          subCity: formData.subCity,
          woreda: formData.woreda,
          houseNumber: formData.houseNumber,
          fullAddress
        },
        requestedLoad: formData.requestedLoad,
        documents: documentMetadata,
        createdBy: userId
      };

      const res = await fetch(API_ENDPOINTS.serviceRequests.base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to create request');

      setSubmitted(true);
      setErrors({});
      setTimeout(() => navigate('/ticket'), 800);
    } catch (err) {
      setErrors({ submit: err.message || 'Submission failed' });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center justify-center p-6 bg-white min-h-[60vh] rounded-2xl">
        <div className="max-w-md text-center">
          <CheckCircle className="mx-auto text-green-500 mb-4" size={64} />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Request Submitted!</h2>
          <p className="text-gray-600 mb-4 font-semibold text-lg">Ticket #{generatedTicketId}</p>
          <button onClick={() => navigate('/ticket')} className="w-full py-4 bg-blue-600 text-white rounded-xl">Track Your Request</button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-6">
      <h1 className="text-2xl font-bold mb-4">New Electricity Connection</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-2 font-medium">Full Name</label>
          <input className="w-full p-3 border rounded" value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} />
          {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-2 font-medium">ID Type</label>
            <select className="w-full p-3 border rounded" value={formData.idType} onChange={e => setFormData({ ...formData, idType: e.target.value })}>
              <option value="national_id">National ID</option>
              <option value="passport">Passport</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block mb-2 font-medium">ID Number</label>
            <input className="w-full p-3 border rounded" value={formData.idNumber} onChange={e => setFormData({ ...formData, idNumber: e.target.value })} />
            {errors.idNumber && <p className="text-red-500 text-sm mt-1">{errors.idNumber}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block mb-2 font-medium">City</label>
            <input className="w-full p-3 border rounded" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
          </div>
          <div>
            <label className="block mb-2 font-medium">Subcity / Kifle Ketema</label>
            <input className="w-full p-3 border rounded" value={formData.subCity} onChange={e => setFormData({ ...formData, subCity: e.target.value })} />
          </div>
          <div>
            <label className="block mb-2 font-medium">Woreda</label>
            <input className="w-full p-3 border rounded" value={formData.woreda} onChange={e => setFormData({ ...formData, woreda: e.target.value })} />
          </div>
        </div>

        <div>
          <label className="block mb-2 font-medium">Phone Number</label>
          <input className="w-full p-3 border rounded" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
          {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          <div>
            <label className="block mb-2 font-medium">Requested Load</label>
            <select className="w-full p-3 border rounded" value={formData.requestedLoad} onChange={e => setFormData({ ...formData, requestedLoad: e.target.value })}>
              <option value="15A">15A</option>
              <option value="30A">30A</option>
              <option value="3-phase">3-Phase</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block mb-2 font-medium">Proof of House Ownership or Lease *</label>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile('proofOfOwnership')} />
          {formData.proofOfOwnership && <p className="text-sm text-green-600 mt-1">{formData.proofOfOwnership.name}</p>}
          {errors.proofOfOwnership && <p className="text-red-500 text-sm mt-1">{errors.proofOfOwnership}</p>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block mb-2">National ID <span className="text-red-600">*</span></label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile('idCopy')} />
            {formData.idCopy && <p className="text-sm text-green-600 mt-1">{formData.idCopy.name}</p>}
            {errors.idCopy && <p className="text-red-500 text-sm mt-1">{errors.idCopy}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          <div>
            <label className="block mb-2">Building Permit <span className="text-red-600">*</span></label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFile('buildingPermit')} />
            {formData.buildingPermit && <p className="text-sm text-green-600 mt-1">{formData.buildingPermit.name}</p>}
            {errors.buildingPermit && <p className="text-red-500 text-sm mt-1">{errors.buildingPermit}</p>}
          </div>
        </div>

        {errors.submit && (
          <div className="bg-red-50 border border-red-200 p-4 rounded-lg flex items-center">
            <AlertCircle className="text-red-500 mr-3" />
            <span className="text-red-600">{errors.submit}</span>
          </div>
        )}

        <button type="submit" disabled={submitting} className="w-full py-3 bg-blue-600 text-white rounded-lg flex items-center justify-center">
          {submitting ? 'Submitting...' : <><Send className="mr-2" /> Submit Request</>}
        </button>
      </form>
    </div>
  );
};

export default NewConnection;
