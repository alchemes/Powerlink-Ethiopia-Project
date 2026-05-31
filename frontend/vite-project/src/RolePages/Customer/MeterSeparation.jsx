import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, Send, Wrench, Info } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import SpinLoader from '../../components/SpinLoader';

const MeterSeparation = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});
  const [ticketId, setTicketId] = useState('');

  const [formData, setFormData] = useState({
    bpNumber: '',
    currentMeterNumber: '',
    separationType: 'residential-split', // residential-split | commercial-split | tenant-separation
    numberOfNewMeters: '2',
    reason: '',
    
    // Address for new meter(s)
    newMeterCity: 'Addis Ababa',
    newMeterSubCity: '',
    newMeterWoreda: '',
    newMeterHouseNumber: '',
    
    // Documents
    propertyDeed: null,
    electricalPlan: null,
    idCopy: null,
    tenantAgreement: null
  });

  // Prefill BP number from user profile
  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      if (user && (user.pbNumber || user.bpNumber)) {
        setFormData(prev => ({ ...prev, bpNumber: user.pbNumber || user.bpNumber }));
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const separationTypes = [
    { 
      value: 'residential-split', 
      label: 'Residential Split', 
      description: 'Separate one meter into multiple for different units in the same building (e.g., apartments)' 
    },
    { 
      value: 'commercial-split', 
      label: 'Commercial Split', 
      description: 'Separate business premises into multiple metered units' 
    },
    { 
      value: 'tenant-separation', 
      label: 'Tenant Separation', 
      description: 'Create separate meters for tenants/renters in your property' 
    }
  ];

  const reasonOptions = [
    'Property subdivision',
    'Rental units creation',
    'Building renovation/expansion',
    'Tenant request',
    'Fair billing distribution',
    'Property sale/transfer',
    'Other'
  ];

  const handleFileUpload = (fieldName, e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, [fieldName]: file });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    // Validation
    if (!formData.bpNumber) newErrors.bpNumber = 'BP/PB Number is required';
    if (!formData.currentMeterNumber) newErrors.currentMeterNumber = 'Current meter number is required';
    if (!formData.separationType) newErrors.separationType = 'Separation type is required';
    if (!formData.numberOfNewMeters) newErrors.numberOfNewMeters = 'Number of new meters is required';
    if (!formData.reason) newErrors.reason = 'Reason is required';
    if (!formData.newMeterHouseNumber) newErrors.newMeterHouseNumber = 'House/Plot number is required';
    
    // Document validation
    if (!formData.propertyDeed) newErrors.propertyDeed = 'Property deed is required';
    if (!formData.electricalPlan) newErrors.electricalPlan = 'Electrical plan is required';
    if (!formData.idCopy) newErrors.idCopy = 'ID copy is required';
    if (formData.separationType === 'tenant-separation' && !formData.tenantAgreement) {
      newErrors.tenantAgreement = 'Tenant agreement is required for tenant separation';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmitting(true);
    try {
      const id = `SRV-2024-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`;
      setTicketId(id);

      // Upload documents
      const uploadForm = new FormData();
      uploadForm.append('ticketId', id);
      
      [formData.propertyDeed, formData.electricalPlan, formData.idCopy, formData.tenantAgreement]
        .forEach(file => { if (file) uploadForm.append('documents', file); });

      const uploadRes = await fetch(API_ENDPOINTS.uploads.serviceDocuments, {
        method: 'POST',
        body: uploadForm
      });

      const uploadData = await uploadRes.json();
      if (!uploadData.success) throw new Error(uploadData.error || 'Failed to upload documents');

      const documentMetadata = uploadData.documents;
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const userId = user?.id || null;

      const fullAddress = [
        formData.newMeterCity,
        formData.newMeterSubCity,
        formData.newMeterWoreda,
        formData.newMeterHouseNumber
      ].filter(Boolean).join(', ');

      // Prepare request payload
      const payload = {
        ticketId: id,
        serviceType: 'meter-separation',
        bpNumber: formData.bpNumber,
        phone: user?.phoneNumber || user?.phone || 'Unknown',
        fullName: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : (user?.name || user?.username || 'Customer'),
        fullAddress: fullAddress,
        createdBy: userId,
        documents: documentMetadata,
        meterSeparation: {
          currentMeterNumber: formData.currentMeterNumber,
          separationType: formData.separationType,
          numberOfNewMeters: parseInt(formData.numberOfNewMeters),
          reason: formData.reason,
          newMeterAddress: {
            city: formData.newMeterCity,
            subCity: formData.newMeterSubCity,
            woreda: formData.newMeterWoreda,
            houseNumber: formData.newMeterHouseNumber,
            fullAddress: fullAddress
          }
        }
      };

      const response = await fetch(API_ENDPOINTS.serviceRequests.base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to submit request');

      setSubmitted(true);
      setErrors({});
    } catch (error) {
      console.error('Submission error:', error);
      setErrors({ submit: error.message || 'Failed to submit request. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex items-center justify-center p-6 bg-white min-h-[60vh] rounded-2xl">
        <div className="max-w-md text-center">
          <CheckCircle className="mx-auto text-green-500 mb-4 animate-bounce" size={64} />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Request Submitted!</h2>
          <p className="text-gray-600 mb-4 font-semibold text-lg">Ticket #{ticketId}</p>
          <div className="bg-blue-50 p-6 rounded-xl mb-6 text-left border border-blue-100">
            <ul className="space-y-2 text-sm text-blue-800">
              <li className="flex items-center"><CheckCircle size={16} className="mr-2 text-blue-600" /> Request saved to your account</li>
              <li className="flex items-center"><CheckCircle size={16} className="mr-2 text-blue-600" /> Sent for technical review</li>
              <li className="flex items-center"><CheckCircle size={16} className="mr-2 text-blue-600" /> Site inspection will be scheduled</li>
            </ul>
          </div>
          <button
            onClick={() => navigate('/ticket')}
            className="w-full py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold shadow-lg transform hover:scale-105 transition-all"
          >
            Track Your Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl shadow p-6">
      {submitting && <SpinLoader message="Uploading documents & submitting request..." />}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-orange-100 rounded-xl">
          <Wrench className="text-orange-600" size={28} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Meter Separation Request</h1>
          <p className="text-gray-600 text-sm">Split your existing meter into multiple separate meters</p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded mb-6">
        <div className="flex items-start">
          <Info className="text-blue-600 mr-3 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">What is Meter Separation?</p>
            <p>Meter separation allows you to divide one electricity meter into multiple independent meters. This is useful for landlords with multiple tenants, property subdivisions, or creating separate billing for different units.</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Current Meter Information */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h3 className="font-bold text-lg mb-4 text-gray-800">Current Meter Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 font-medium text-gray-700">BP/PB Number *</label>
              <input
                type="text"
                value={formData.bpNumber}
                onChange={(e) => setFormData({ ...formData, bpNumber: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                placeholder="Enter your BP/PB number"
              />
              {errors.bpNumber && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.bpNumber}</p>}
            </div>

            <div>
              <label className="block mb-2 font-medium text-gray-700">Current Meter Number *</label>
              <input
                type="text"
                value={formData.currentMeterNumber}
                onChange={(e) => setFormData({ ...formData, currentMeterNumber: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                placeholder="Enter current meter number"
              />
              {errors.currentMeterNumber && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.currentMeterNumber}</p>}
            </div>
          </div>
        </div>

        {/* Separation Details */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h3 className="font-bold text-lg mb-4 text-gray-800">Separation Details</h3>
          
          <div className="mb-4">
            <label className="block mb-2 font-medium text-gray-700">Type of Separation *</label>
            <div className="space-y-2">
              {separationTypes.map(type => (
                <label
                  key={type.value}
                  className={`flex items-start p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    formData.separationType === type.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="separationType"
                    value={type.value}
                    checked={formData.separationType === type.value}
                    onChange={(e) => setFormData({ ...formData, separationType: e.target.value })}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <div className="font-bold text-gray-900">{type.label}</div>
                    <div className="text-sm text-gray-600">{type.description}</div>
                  </div>
                </label>
              ))}
            </div>
            {errors.separationType && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.separationType}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 font-medium text-gray-700">Number of New Meters *</label>
              <select
                value={formData.numberOfNewMeters}
                onChange={(e) => setFormData({ ...formData, numberOfNewMeters: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="2">2 Meters</option>
                <option value="3">3 Meters</option>
                <option value="4">4 Meters</option>
                <option value="5">5 Meters</option>
                <option value="6">6 Meters</option>
                <option value="more">More than 6</option>
              </select>
              {errors.numberOfNewMeters && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.numberOfNewMeters}</p>}
            </div>

            <div>
              <label className="block mb-2 font-medium text-gray-700">Reason for Separation *</label>
              <select
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              >
                <option value="">Select a reason</option>
                {reasonOptions.map(reason => (
                  <option key={reason} value={reason}>{reason}</option>
                ))}
              </select>
              {errors.reason && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.reason}</p>}
            </div>
          </div>
        </div>

        {/* New Meter Location */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h3 className="font-bold text-lg mb-4 text-gray-800">New Meter Location</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block mb-2 font-medium text-gray-700">City</label>
              <input
                type="text"
                value={formData.newMeterCity}
                onChange={(e) => setFormData({ ...formData, newMeterCity: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg bg-gray-100"
                disabled
              />
            </div>
            <div>
              <label className="block mb-2 font-medium text-gray-700">Subcity / Kifle Ketema</label>
              <input
                type="text"
                value={formData.newMeterSubCity}
                onChange={(e) => setFormData({ ...formData, newMeterSubCity: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                placeholder="Enter subcity"
              />
            </div>
            <div>
              <label className="block mb-2 font-medium text-gray-700">Woreda</label>
              <input
                type="text"
                value={formData.newMeterWoreda}
                onChange={(e) => setFormData({ ...formData, newMeterWoreda: e.target.value })}
                className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                placeholder="Enter woreda"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className="block mb-2 font-medium text-gray-700">House / Plot Number *</label>
            <input
              type="text"
              value={formData.newMeterHouseNumber}
              onChange={(e) => setFormData({ ...formData, newMeterHouseNumber: e.target.value })}
              className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              placeholder="Enter house/plot number"
            />
            {errors.newMeterHouseNumber && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.newMeterHouseNumber}</p>}
          </div>
        </div>

        {/* Required Documents */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h3 className="font-bold text-lg mb-4 text-gray-800">Required Documents</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block mb-2 font-medium text-gray-700">Property Deed *</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload('propertyDeed', e)}
                className="w-full"
              />
              {formData.propertyDeed && <p className="text-sm text-green-600 mt-1">{formData.propertyDeed.name}</p>}
              {errors.propertyDeed && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.propertyDeed}</p>}
            </div>

            <div>
              <label className="block mb-2 font-medium text-gray-700">Electrical Plan *</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload('electricalPlan', e)}
                className="w-full"
              />
              {formData.electricalPlan && <p className="text-sm text-green-600 mt-1">{formData.electricalPlan.name}</p>}
              {errors.electricalPlan && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.electricalPlan}</p>}
            </div>

            <div>
              <label className="block mb-2 font-medium text-gray-700">ID Copy *</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileUpload('idCopy', e)}
                className="w-full"
              />
              {formData.idCopy && <p className="text-sm text-green-600 mt-1">{formData.idCopy.name}</p>}
              {errors.idCopy && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.idCopy}</p>}
            </div>

            {formData.separationType === 'tenant-separation' && (
              <div>
                <label className="block mb-2 font-medium text-gray-700">Tenant Agreement *</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleFileUpload('tenantAgreement', e)}
                  className="w-full"
                />
                {formData.tenantAgreement && <p className="text-sm text-green-600 mt-1">{formData.tenantAgreement.name}</p>}
                {errors.tenantAgreement && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.tenantAgreement}</p>}
              </div>
            )}
          </div>
        </div>

        {/* Error Message */}
        {errors.submit && (
          <div className="bg-red-50 border border-red-200 p-4 rounded-lg flex items-center">
            <AlertCircle className="text-red-500 mr-3" />
            <span className="text-red-600">{errors.submit}</span>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all"
        >
          {submitting ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Uploading Documents & Submitting...
            </>
          ) : (
            <>
              <Send className="mr-2" size={20} /> Submit Meter Separation Request
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default MeterSeparation;
