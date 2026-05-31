import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, Send } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import SpinLoader from '../../components/SpinLoader';

const NewConnection = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [generatedTicketId, setGeneratedTicketId] = useState('');
  const [loading, setLoading] = useState(true);

  // Debug: Log API endpoint on component mount
  console.log('New Connection API Endpoint:', API_ENDPOINTS.newConnections.base);

  const [formData, setFormData] = useState({
    fullName: '',
    city: 'Addis Ababa',
    subCity: '',
    woreda: '',
    houseNumber: '',
    phone: '',
    tariffPlan: 'residential-low',
    proofOfOwnership: null,
    idCopy: null,
    buildingPermit: null
  });

  // Fetch user data from database
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const user = JSON.parse(localStorage.getItem('user') || 'null');
        const userId = user?.id;
        
        if (!userId) {
          setLoading(false);
          return;
        }

        const token = localStorage.getItem('token');
        const response = await fetch(`${API_ENDPOINTS.users.base}/${userId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          const userData = data.user || data;

          // Construct full name from customer_profiles
          const fullName = userData.first_name 
            ? `${userData.first_name} ${userData.last_name || ''}`.trim()
            : userData.username || '';

          // Update form with fetched data from users and customer_profiles tables
          setFormData(prev => ({
            ...prev,
            fullName: fullName || prev.fullName,
            city: userData.city || prev.city,
            subCity: userData.subcity || prev.subCity,
            woreda: userData.woreda || prev.woreda,
            phone: userData.phonenumber || userData.phoneNumber || prev.phone
          }));
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const handleFile = (field) => (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) setFormData(fd => ({ ...fd, [field]: f }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.fullName) newErrors.fullName = 'Full name is required';
    if (!formData.phone)    newErrors.phone    = 'Phone is required';
    if (!formData.idCopy)   newErrors.idCopy   = 'ID copy is required';
    if (!formData.proofOfOwnership) newErrors.proofOfOwnership = 'Proof of ownership or lease is required';
    if (!formData.buildingPermit)   newErrors.buildingPermit   = 'Building permit is required';
    if (Object.keys(newErrors).length) { setErrors(newErrors); return; }

    setSubmitting(true);
    try {
      const user    = JSON.parse(localStorage.getItem('user') || 'null');
      const userId  = user?.id || user?.userID || null;
      const ticketId = `SR-new-service-${Date.now()}`;
      setGeneratedTicketId(ticketId);

      // --- Step 1: Upload documents ---
      const uploadForm = new FormData();
      uploadForm.append('ticketId', ticketId);
      [formData.idCopy, formData.proofOfOwnership, formData.buildingPermit].forEach(f => { if (f) uploadForm.append('documents', f); });

      const upRes  = await fetch(API_ENDPOINTS.uploads.serviceDocuments, { method: 'POST', body: uploadForm });
      const upData = await upRes.json();
      if (!upData.success) throw new Error(upData.error || 'Upload failed');

      const documentMetadata = upData.documents;
      const fullAddress = [formData.city, formData.subCity, formData.woreda, formData.houseNumber].filter(Boolean).join(', ');

      // --- Step 2: POST to the standard service-requests endpoint (same as relocation / meter-separation) ---
      // This ensures the ticket appears on the customer Ticket tracking page.
      const srPayload = {
        ticketId,
        serviceType: 'new-service',
        fullName:    formData.fullName,
        phone:       formData.phone,
        city:        formData.city,
        woreda:      formData.woreda,
        kebele:      formData.subCity,
        subCity:     formData.subCity,
        fullAddress,
        createdBy:   userId,
        documents:   documentMetadata,
        details: {
          tariffPlan:  formData.tariffPlan,
          houseNumber: formData.houseNumber,
        }
      };

      const srRes  = await fetch(API_ENDPOINTS.serviceRequests.base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(srPayload)
      });
      const srData = await srRes.json();
      if (!srData.success) throw new Error(srData.error || srData.details || 'Failed to create service request');

      // --- Step 3 (optional back-compat): also write to new-connections table ---
      try {
        await fetch(API_ENDPOINTS.newConnections.base, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticketId,
            userId,
            fullName:    formData.fullName,
            phone:       formData.phone,
            city:        formData.city,
            subCity:     formData.subCity,
            woreda:      formData.woreda,
            houseNumber: formData.houseNumber,
            tariffPlan:  formData.tariffPlan,
            documents:   documentMetadata
          })
        });
      } catch (_) { /* non-fatal */ }

      setSubmitted(true);
      setErrors({});
    } catch (err) {
      console.error('New connection submission error:', err);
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
      {submitting && <SpinLoader message="Uploading documents & submitting your request..." />}
      <h1 className="text-2xl font-bold mb-4">New Electricity Connection</h1>
      
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
          <p className="text-gray-600">Loading your information...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-2 font-medium">Full Name</label>
            <input 
              className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" 
              value={formData.fullName} 
              readOnly
              title="This field is auto-filled from your profile"
            />
            {errors.fullName && <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>}
            <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
          </div>

          

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block mb-2 font-medium">City</label>
              <input 
                className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" 
                value={formData.city} 
                readOnly
                title="This field is auto-filled from your profile"
              />
              <p className="text-xs text-gray-500 mt-1">Auto-filled</p>
            </div>
            <div>
              <label className="block mb-2 font-medium">Subcity / Kifle Ketema</label>
              <input 
                className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" 
                value={formData.subCity} 
                readOnly
                title="This field is auto-filled from your profile"
              />
              <p className="text-xs text-gray-500 mt-1">Auto-filled</p>
            </div>
            <div>
              <label className="block mb-2 font-medium">Woreda</label>
              <input 
                className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" 
                value={formData.woreda} 
                readOnly
                title="This field is auto-filled from your profile"
              />
              <p className="text-xs text-gray-500 mt-1">Auto-filled</p>
            </div>
          </div>

          <div>
            <label className="block mb-2 font-medium">Phone Number</label>
            <input 
              className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" 
              value={formData.phone} 
              readOnly
              title="This field is auto-filled from your profile"
            />
            {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
            <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
          </div>

        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          <div>
            <label className="block mb-2 font-medium">Tariff Plan</label>
            <select className="w-full p-3 border rounded" value={formData.tariffPlan} onChange={e => setFormData({ ...formData, tariffPlan: e.target.value })}>
              <option value="residential-low">Residential - Low Usage (0-50 kWh/month) - 0.85 ETB/kWh</option>
              <option value="residential-medium">Residential - Medium Usage (51-200 kWh/month) - 1.20 ETB/kWh</option>
              <option value="residential-high">Residential - High Usage (200+ kWh/month) - 1.85 ETB/kWh</option>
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

        <button type="submit" disabled={submitting} className={`w-full py-3 bg-blue-600 text-white rounded-lg flex items-center justify-center transition-all ${submitting ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'}`}>
          {submitting ? 'Uploading Documents & Submitting...' : <><Send size={20} className="mr-2" /> Submit Request</>}
        </button>
      </form>
      )}
    </div>
  );
};

export default NewConnection;
