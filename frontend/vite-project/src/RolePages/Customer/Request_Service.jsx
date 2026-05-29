import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Home,
    User,
    DollarSign,
    Wrench,
    CheckCircle,
    AlertCircle,
    Send,
    X,
    Zap
} from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import NewConnection from './NewConnection';
import Relocation from './Relocation';
import MeterSeparation from './MeterSeparation';

const RequestService = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [selectedService, setSelectedService] = useState('');
    const [errors, setErrors] = useState({});
    const [submitted, setSubmitted] = useState(false);

    const [formData, setFormData] = useState({
        serviceType: '',
        
        city: 'Addis Ababa',
        woreda: '',
        subCity: '',
        housePlotNumber: '',
        nearbyLandmark: '',
        phone: '',
        documents: [],
        // Separate document fields for new-service
        idCopy: null,
        propertyProof: null,
        sitePlan: null,
        buildingPermit: null
        ,
        // Name-change specific fields
        nameChangeScenario: '', // sale | inheritance | rental | business | marriage_divorce | correction
        oldCustomerName: '',
        oldBpNumber: '',
        oldPhone: '',
        newCustomerName: '',
        newBpNumber: '',
        newIdType: 'national_id',
        newIdNumber: '',
        newPhone: '',
        newEmail: '',
        
        // Name-change documents
        noObjectionLetter: null,
        salesAgreement: null,
        inheritanceCertificate: null,
        rentalAgreement: null,
        marriageDivorceCertificate: null,
        courtOrder: null,
        newIdCopy: null,
        
        // Tariff-change specific fields
        currentTariff: '',
        requestedTariff: '',
        monthlyConsumption: '',
        tariffChangeReason: '',
        businessType: '',
        additionalNotes: ''
    });

    const services = [
        { id: 'new-service', icon: <Zap />, label: 'New Service', description: 'Request new electricity connection' },
        { id: 'relocation', icon: <Home />, label: 'Service Relocation', description: 'Move service to new address' },
        { id: 'name-change', icon: <User />, label: 'Name Change', description: 'Change account ownership' },
        { id: 'tariff-change', icon: <DollarSign />, label: 'Tariff Change', description: 'Modify billing plan' },
        { id: 'meter-separation', icon: <Wrench />, label: 'Meter Separation', description: 'Separate meter connections' }
    ];

    const requiredDocuments = {
        'new-service': ['Combined Document (ID Copy, Proof of Property Ownership/Lease, Site Plan, Building Permit)'],
        relocation: ['ID Copy', 'Proof of Address', 'Previous Bill'],
        'name-change': ['ID Copy', 'Legal Document', 'Authorization Letter'],
        'tariff-change': ['ID Copy', 'Application Form'],
        'meter-separation': ['ID Copy', 'Property Deed', 'Electrical Plan']
    };

    const [generatedTicketId, setGeneratedTicketId] = useState('');

    const [submitting, setSubmitting] = useState(false);

    // Prefill name-change old-account fields from logged-in user's profile in localStorage
    useEffect(() => {
        try {
            const user = JSON.parse(localStorage.getItem('user') || 'null');
            if (user) {
                const name = (user.firstName || user.firstname) ? `${user.firstName || user.firstname}${user.lastName ? ' ' + user.lastName : ''}`.trim() : (user.name || user.username || user.email || '');
                setFormData(f => ({
                        ...f,
                        oldCustomerName: f.oldCustomerName || name,
                        oldBpNumber: f.oldBpNumber || (user.pbNumber || user.bpNumber || user.pbnumber || ''),
                        // Prefer the `phoneNumber` column from the users table, fall back to other fields
                        oldPhone: f.oldPhone || (user.phoneNumber || user.phone || user.phonenumber || ''),
                        bpNumber: f.bpNumber || (user.pbNumber || user.bpNumber || '')
                    }));
            }
        } catch (e) {
            // ignore
        }
    }, []);

    // Fetch latest user profile from backend when Name Change form opens
    useEffect(() => {
        if (selectedService !== 'name-change') return;
        try {
            const user = JSON.parse(localStorage.getItem('user') || 'null');
            const userId = user?.id;
            if (!userId) return;

            const url = `${API_ENDPOINTS.users.base}/${userId}`;
            fetch(url)
                .then(res => res.json())
                .then(data => {
                    const userObj = data && data.user ? data.user : data;
                    const pb = userObj?.pbNumber || userObj?.bpNumber || userObj?.pb_number || userObj?.pbnumber || userObj?.pb || '';
                    // Explicitly take `phoneNumber` from the users table when available
                    const phone = userObj?.phoneNumber || userObj?.phone || userObj?.phone_number || userObj?.telephone || userObj?.mobile || '';
                    setFormData(f => ({ ...f, oldBpNumber: pb || f.oldBpNumber || '', oldPhone: phone || f.oldPhone || '' }));
                })
                .catch(() => {
                    // ignore fetch errors; fall back to localStorage values
                });
        } catch (e) {
            // ignore
        }
    }, [selectedService]);

    // Auto-fill New BP Number with Old BP Number when the Name Change form opens
    useEffect(() => {
        if (selectedService !== 'name-change') return;
        if (formData.oldBpNumber && !formData.newBpNumber) {
            setFormData(f => ({ ...f, newBpNumber: f.newBpNumber || f.oldBpNumber }));
        }
    }, [selectedService, formData.oldBpNumber]);

    const handleFileUpload = (e) => {
        const files = Array.from(e.target.files);
        setFormData({ ...formData, documents: [...formData.documents, ...files] });
    };

    const handleSeparateFileUpload = (fieldName, e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData({ ...formData, [fieldName]: file });
        }
    };

    const removeSeparateFile = (fieldName) => {
        setFormData({ ...formData, [fieldName]: null });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const newErrors = {};

        // No longer validating fullName (field removed)

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        // Name-change additional validations
        if (selectedService === 'name-change') {
            if (!formData.oldCustomerName) newErrors.oldCustomerName = 'Old customer name is required';
            if (!formData.oldBpNumber) newErrors.oldBpNumber = 'Old BP number is required';
            if (!formData.oldPhone) newErrors.oldPhone = 'Old phone number is required';
            if (!formData.newCustomerName) newErrors.newCustomerName = 'New customer name is required';
            if (!formData.newIdType) newErrors.newIdType = 'New ID type is required';
            if (!formData.newIdNumber) newErrors.newIdNumber = 'New ID number is required';
            if (!formData.newPhone) newErrors.newPhone = 'New phone number is required';
            if (!formData.newEmail) newErrors.newEmail = 'New email is required';

            // require new ID copy (old ID and BP proof removed per request)
            if (!formData.newIdCopy) newErrors.newIdCopy = 'New ID copy is required';

            // scenario specific
            const sc = formData.nameChangeScenario;
            if (sc === 'sale') {
                if (!formData.salesAgreement) newErrors.salesAgreement = 'Sales agreement is required for a sale';
                if (!formData.noObjectionLetter) newErrors.noObjectionLetter = 'No-objection letter is required for a sale';
            } else if (sc === 'inheritance') {
                if (!formData.inheritanceCertificate) newErrors.inheritanceCertificate = 'Inheritance certificate is required';
            } else if (sc === 'rental') {
                if (!formData.rentalAgreement) newErrors.rentalAgreement = 'Rental agreement is required';
            } else if (sc === 'business') {
                if (!formData.salesAgreement) newErrors.salesAgreement = 'Business document (sales/contract) is required';
            } else if (sc === 'marriage_divorce') {
                if (!formData.marriageDivorceCertificate) newErrors.marriageDivorceCertificate = 'Marriage/divorce certificate is required';
            }

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                return;
            }
        }

        // Tariff-change additional validations
        if (selectedService === 'tariff-change') {
            if (!formData.bpNumber) newErrors.bpNumber = 'BP/PB Number is required';
            if (!formData.currentTariff) newErrors.currentTariff = 'Current tariff is required';
            if (!formData.requestedTariff) newErrors.requestedTariff = 'Requested tariff is required';
            if (formData.currentTariff === formData.requestedTariff) {
                newErrors.requestedTariff = 'Requested tariff must be different from current';
            }
            if (!formData.tariffChangeReason) newErrors.tariffChangeReason = 'Reason is required';

            if (Object.keys(newErrors).length > 0) {
                setErrors(newErrors);
                return;
            }
        }

        setSubmitting(true);

        try {
            const ticketId = `SRV-2024-${Math.floor(Math.random() * 10000).toString().padStart(5, '0')}`;
            setGeneratedTicketId(ticketId);

            // Step 1: Upload files to server
            const uploadFormData = new FormData();
            uploadFormData.append('ticketId', ticketId);
            
            if (selectedService === 'new-service') {
                // Upload separate documents with specific field names
                if (formData.idCopy) uploadFormData.append('idCopy', formData.idCopy);
                if (formData.propertyProof) uploadFormData.append('propertyProof', formData.propertyProof);
                if (formData.sitePlan) uploadFormData.append('sitePlan', formData.sitePlan);
                if (formData.buildingPermit) uploadFormData.append('buildingPermit', formData.buildingPermit);
            } else if (selectedService === 'name-change') {
                // Multer.fields only accepts configured field names. To ensure uploads succeed,
                // append name-change documents into the `documents` array which the backend accepts.
                const nameFiles = [
                    formData.newIdCopy,
                    formData.noObjectionLetter,
                    formData.salesAgreement,
                    formData.inheritanceCertificate,
                    formData.rentalAgreement,
                    formData.marriageDivorceCertificate,
                    formData.courtOrder
                ];
                nameFiles.forEach((f) => { if (f) uploadFormData.append('documents', f); });
            } else {
                // Upload combined documents
                formData.documents.forEach((file) => {
                    uploadFormData.append('documents', file);
                });
            }

            const uploadResponse = await fetch(API_ENDPOINTS.uploads.serviceDocuments, {
                method: 'POST',
                body: uploadFormData
            });

            const uploadData = await uploadResponse.json();

            if (!uploadData.success) {
                throw new Error(uploadData.error || 'Failed to upload documents');
            }

            // Use the uploaded document metadata with file paths
            const documentMetadata = uploadData.documents;

            // Provide a sensible fullAddress and phone for backend validation
            const fullAddress = formData.fullAddress || [formData.city, formData.woreda, formData.subCity, formData.housePlotNumber, formData.nearbyLandmark].filter(Boolean).join(', ') || '';


            // Get user from localStorage if available
            const user = JSON.parse(localStorage.getItem('user') || 'null');
            const userId = user?.id || null;

            console.log('=== SERVICE REQUEST SUBMISSION DEBUG ===');
            console.log('User from localStorage:', user);
            console.log('User ID:', userId);

            // Step 2: Prepare request data with document paths - using camelCase to match backend API
            const requestData = {
                ticketId: ticketId,
                serviceType: selectedService,
                // Backend requires `phone` — prefer oldPhone for name-change or user's registered phone
                phone: formData.oldPhone || (user && (user.phoneNumber || user.phone || user.phonenumber)) || null,
                // Provide a fullName field required by backend; for name-change prefer newCustomerName, fallback to oldCustomerName
                fullName: selectedService === 'name-change' ? (formData.newCustomerName || formData.oldCustomerName || '') : null,
                city: null,
                woreda: null,
                subCity: null,
                housePlotNumber: null,
                nearbyLandmark: null,
                fullAddress: fullAddress,
                documents: documentMetadata,
                createdBy: userId
            };

            // Include bpNumber when provided (required for some service types)
            if (formData.bpNumber) requestData.bpNumber = formData.bpNumber;

            // Name-change specific payload
            if (selectedService === 'name-change') {
                requestData.nameChange = {
                    scenario: formData.nameChangeScenario || null,
                    oldCustomerName: formData.oldCustomerName || null,
                    oldBpNumber: formData.oldBpNumber || null,
                    oldPhone: formData.oldPhone || null,
                    newCustomerName: formData.newCustomerName || null,
                    // If the new BP number wasn't provided, default it to the old BP number
                    newBpNumber: formData.newBpNumber || formData.oldBpNumber || null,
                    newIdType: formData.newIdType || null,
                    newIdNumber: formData.newIdNumber || null,
                    newPhone: formData.newPhone || null,
                    newEmail: formData.newEmail || null,
                    
                };
                // ensure bpNumber field carries the old account BP number (for validation/storage)
                requestData.bpNumber = formData.oldBpNumber || formData.bpNumber || null;
            }

            // Tariff-change specific payload
            if (selectedService === 'tariff-change') {
                requestData.tariffChange = {
                    currentTariff: formData.currentTariff,
                    requestedTariff: formData.requestedTariff,
                    monthlyConsumption: formData.monthlyConsumption,
                    reason: formData.tariffChangeReason,
                    businessType: formData.businessType || null,
                    additionalNotes: formData.additionalNotes || null
                };
                requestData.bpNumber = formData.bpNumber;
            }

            console.log('Request data being sent:', requestData);

            // Step 3: Send service request to backend API
            const response = await fetch(API_ENDPOINTS.serviceRequests.base, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            const data = await response.json();
            console.log('Backend response:', data);

            if (data.success) {
                console.log('✅ Service request submitted successfully!');
                console.log('Ticket ID:', ticketId);
                console.log('Created by user ID:', userId);
                console.log('Request will be visible in Track Ticket page');

                setSubmitted(true);
                setErrors({});
                // Redirect to My Tickets so the new ticket is fetched and shown
                setTimeout(() => navigate('/ticket'), 800);
            } else {
                throw new Error(data.error || 'Failed to submit request');
            }
        } catch (error) {
            console.error('❌ Error submitting service request:', error);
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
                    <p className="text-gray-600 mb-4 font-semibold text-lg">Ticket #{generatedTicketId}</p>
                    <div className="bg-blue-50 p-6 rounded-xl mb-6 text-left border border-blue-100">
                        <ul className="space-y-2 text-sm text-blue-800">
                            <li className="flex items-center"><CheckCircle size={16} className="mr-2 text-blue-600" /> Ticket saved to your account</li>
                            <li className="flex items-center"><CheckCircle size={16} className="mr-2 text-blue-600" /> Sent to supervisor for validation</li>
                            <li className="flex items-center"><CheckCircle size={16} className="mr-2 text-blue-600" /> You can track status updates anytime</li>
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
        <div className="max-w-4xl mx-auto">
            {/* Header */}
                {step === 1 && (
                <div className="mb-8">
                    <h2 className="text-xl font-bold mb-6">Choose a Service</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {services.map((service) => (
                            <div
                                key={service.id}
                                onClick={() => {
                                    setSelectedService(service.id);
                                    setFormData({ ...formData, serviceType: service.id });
                                    setStep(2);
                                }}
                                className={`p-6 border-2 rounded-xl cursor-pointer transition ${selectedService === service.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
                                    }`}
                            >
                                <div className="flex items-center mb-3">
                                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg mr-3">
                                        {service.icon}
                                    </div>
                                    <div className="font-bold text-gray-800">{service.label}</div>
                                </div>
                                <p className="text-gray-600 text-sm">{service.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
                )}

            {/* Step 2: Service Form */}
            {step === 2 && (
                <div className="bg-white rounded-xl shadow p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold">
                            {services.find(s => s.id === selectedService)?.label} Request
                        </h2>
                        <button onClick={() => setStep(1)} className="text-gray-500">
                            <X size={20} />
                        </button>
                    </div>

                    {selectedService === 'new-service' ? (
                        <div>
                            <NewConnection />
                        </div>
                    ) : selectedService === 'relocation' ? (
                        <div>
                            <Relocation initialFormData={{ fullName: '', phone: '' }} />
                        </div>
                    ) : selectedService === 'meter-separation' ? (
                        <div>
                            <MeterSeparation />
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className="space-y-4 mb-6">
                                {/* Full Name field removed per request */}

                                {/* Name Change Specific Fields */}
                                {selectedService === 'name-change' && (
                                    <div className="border rounded p-4 bg-gray-50 mb-4">
                                        <h4 className="font-semibold mb-3">Name Change Details</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block mb-2 font-medium">Scenario</label>
                                                <select value={formData.nameChangeScenario} onChange={(e) => setFormData({ ...formData, nameChangeScenario: e.target.value })} className="w-full p-3 border rounded">
                                                    <option value="">Select scenario</option>
                                                    <option value="sale">Sale of Property</option>
                                                    <option value="inheritance">Inheritance</option>
                                                    <option value="rental">Rental/Tenancy</option>
                                                    <option value="business">Business Name Change</option>
                                                    <option value="marriage_divorce">Marriage/Divorce</option>
                                                    <option value="correction">Correction of Name</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">Old BP Number *</label>
                                                <input type="text" value={formData.oldBpNumber} readOnly className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" placeholder="Fetched from account" />
                                                {errors.oldBpNumber && <p className="text-red-500 text-sm mt-1">{errors.oldBpNumber}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">Old Customer Name *</label>
                                                <input type="text" value={formData.oldCustomerName} onChange={(e) => setFormData({ ...formData, oldCustomerName: e.target.value })} className="w-full p-3 border rounded" placeholder="Old account holder name" />
                                                {errors.oldCustomerName && <p className="text-red-500 text-sm mt-1">{errors.oldCustomerName}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">Old Phone Number *</label>
                                                <input type="tel" value={formData.oldPhone} readOnly className="w-full p-3 border rounded bg-gray-100 cursor-not-allowed" placeholder="Fetched from account" />
                                                {errors.oldPhone && <p className="text-red-500 text-sm mt-1">{errors.oldPhone}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">New Customer Full Name *</label>
                                                <input type="text" value={formData.newCustomerName} onChange={(e) => setFormData({ ...formData, newCustomerName: e.target.value })} className="w-full p-3 border rounded" placeholder="New owner full name" />
                                                {errors.newCustomerName && <p className="text-red-500 text-sm mt-1">{errors.newCustomerName}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">New BP Number *</label>
                                                <input type="text" value={formData.newBpNumber} onChange={(e) => setFormData({ ...formData, newBpNumber: e.target.value })} className="w-full p-3 border rounded" placeholder="New BP number (if exists)" />
                                                {errors.newBpNumber && <p className="text-red-500 text-sm mt-1">{errors.newBpNumber}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">New ID Type *</label>
                                                <select value={formData.newIdType} onChange={(e) => setFormData({ ...formData, newIdType: e.target.value })} className="w-full p-3 border rounded">
                                                    <option value="national_id">National ID</option>
                                                </select>
                                                {errors.newIdType && <p className="text-red-500 text-sm mt-1">{errors.newIdType}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">New ID Number *</label>
                                                <input type="text" value={formData.newIdNumber} onChange={(e) => setFormData({ ...formData, newIdNumber: e.target.value })} className="w-full p-3 border rounded" placeholder="ID document number" />
                                                {errors.newIdNumber && <p className="text-red-500 text-sm mt-1">{errors.newIdNumber}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">New Phone Number *</label>
                                                <input type="tel" value={formData.newPhone} onChange={(e) => setFormData({ ...formData, newPhone: e.target.value })} className="w-full p-3 border rounded" placeholder="New phone number" />
                                                {errors.newPhone && <p className="text-red-500 text-sm mt-1">{errors.newPhone}</p>}
                                            </div>

                                            <div>
                                                <label className="block mb-2 font-medium">New Email *</label>
                                                <input type="email" value={formData.newEmail} onChange={(e) => setFormData({ ...formData, newEmail: e.target.value })} className="w-full p-3 border rounded" placeholder="New email address" />
                                                {errors.newEmail && <p className="text-red-500 text-sm mt-1">{errors.newEmail}</p>}
                                            </div>

                                            {/* New Address removed per request */}
                                        </div>

                                        <div className="mt-4">
                                            <h5 className="font-medium mb-2">Upload Supporting Documents <span className="text-red-600">*</span></h5>
                                            <p className="text-sm text-gray-600 mb-2">Upload the documents required for the selected scenario. New ID copy is always required.</p>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block mb-2">New ID Copy *</label>
                                                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('newIdCopy', e)} />
                                                    {formData.newIdCopy && <p className="text-sm text-green-600 mt-1">{formData.newIdCopy.name}</p>}
                                                    {errors.newIdCopy && <p className="text-red-500 text-sm mt-1">{errors.newIdCopy}</p>}
                                                </div>
                                                

                                                {/* Scenario-specific uploads */}
                                                {formData.nameChangeScenario === 'sale' && (
                                                    <>
                                                        <div>
                                                            <label className="block mb-2">No-Objection Letter *</label>
                                                            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('noObjectionLetter', e)} />
                                                            {formData.noObjectionLetter && <p className="text-sm text-green-600 mt-1">{formData.noObjectionLetter.name}</p>}
                                                            {errors.noObjectionLetter && <p className="text-red-500 text-sm mt-1">{errors.noObjectionLetter}</p>}
                                                        </div>
                                                        <div>
                                                            <label className="block mb-2">Sales Agreement *</label>
                                                            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('salesAgreement', e)} />
                                                            {formData.salesAgreement && <p className="text-sm text-green-600 mt-1">{formData.salesAgreement.name}</p>}
                                                            {errors.salesAgreement && <p className="text-red-500 text-sm mt-1">{errors.salesAgreement}</p>}
                                                        </div>
                                                    </>
                                                )}

                                                {formData.nameChangeScenario === 'inheritance' && (
                                                    <div>
                                                        <label className="block mb-2">Inheritance Certificate *</label>
                                                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('inheritanceCertificate', e)} />
                                                        {formData.inheritanceCertificate && <p className="text-sm text-green-600 mt-1">{formData.inheritanceCertificate.name}</p>}
                                                        {errors.inheritanceCertificate && <p className="text-red-500 text-sm mt-1">{errors.inheritanceCertificate}</p>}
                                                    </div>
                                                )}

                                                {formData.nameChangeScenario === 'rental' && (
                                                    <div>
                                                        <label className="block mb-2">Rental Agreement *</label>
                                                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('rentalAgreement', e)} />
                                                        {formData.rentalAgreement && <p className="text-sm text-green-600 mt-1">{formData.rentalAgreement.name}</p>}
                                                        {errors.rentalAgreement && <p className="text-red-500 text-sm mt-1">{errors.rentalAgreement}</p>}
                                                    </div>
                                                )}

                                                {formData.nameChangeScenario === 'business' && (
                                                    <div>
                                                        <label className="block mb-2">Business Document (Sales/Contract) *</label>
                                                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('salesAgreement', e)} />
                                                        {formData.salesAgreement && <p className="text-sm text-green-600 mt-1">{formData.salesAgreement.name}</p>}
                                                        {errors.salesAgreement && <p className="text-red-500 text-sm mt-1">{errors.salesAgreement}</p>}
                                                    </div>
                                                )}

                                                {formData.nameChangeScenario === 'marriage_divorce' && (
                                                    <div>
                                                        <label className="block mb-2">Marriage/Divorce Certificate *</label>
                                                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('marriageDivorceCertificate', e)} />
                                                        {formData.marriageDivorceCertificate && <p className="text-sm text-green-600 mt-1">{formData.marriageDivorceCertificate.name}</p>}
                                                        {errors.marriageDivorceCertificate && <p className="text-red-500 text-sm mt-1">{errors.marriageDivorceCertificate}</p>}
                                                    </div>
                                                )}

                                                {formData.nameChangeScenario === 'correction' && (
                                                    <div>
                                                        <label className="block mb-2">Court Order (if applicable)</label>
                                                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleSeparateFileUpload('courtOrder', e)} />
                                                        {formData.courtOrder && <p className="text-sm text-green-600 mt-1">{formData.courtOrder.name}</p>}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Tariff Change Specific Fields */}
                                {selectedService === 'tariff-change' && (
                                    <div className="border rounded-lg p-6 bg-white mb-4">
                                        <h4 className="font-bold text-lg mb-4 text-gray-800 flex items-center">
                                            <DollarSign className="mr-2 text-blue-600" size={24} />
                                            Tariff Change Details
                                        </h4>
                                        
                                        <div className="space-y-4">
                                            {/* BP Number */}
                                            <div>
                                                <label className="block mb-2 font-medium text-gray-700">BP/PB Number *</label>
                                                <input 
                                                    type="text" 
                                                    value={formData.bpNumber} 
                                                    onChange={(e) => setFormData({ ...formData, bpNumber: e.target.value })} 
                                                    className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all" 
                                                    placeholder="Enter your BP/PB number" 
                                                />
                                                {errors.bpNumber && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.bpNumber}</p>}
                                            </div>

                                            {/* Current Tariff */}
                                            <div>
                                                <label className="block mb-2 font-medium text-gray-700">Current Tariff Plan *</label>
                                                <select 
                                                    value={formData.currentTariff} 
                                                    onChange={(e) => setFormData({ ...formData, currentTariff: e.target.value })} 
                                                    className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                                                >
                                                    <option value="">Select your current tariff</option>
                                                    <option value="residential-low">Residential - Low Usage (0-50 kWh/month) - 0.85 ETB/kWh</option>
                                                    <option value="residential-medium">Residential - Medium Usage (51-200 kWh/month) - 1.20 ETB/kWh</option>
                                                    <option value="residential-high">Residential - High Usage (200+ kWh/month) - 1.85 ETB/kWh</option>
                                                    <option value="commercial-small">Commercial - Small Business (0-500 kWh/month) - 2.10 ETB/kWh</option>
                                                    <option value="commercial-medium">Commercial - Medium Business (501-2000 kWh/month) - 2.45 ETB/kWh</option>
                                                    <option value="industrial">Industrial (2000+ kWh/month) - 2.80 ETB/kWh</option>
                                                </select>
                                                {errors.currentTariff && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.currentTariff}</p>}
                                            </div>

                                            {/* Requested Tariff */}
                                            <div>
                                                <label className="block mb-2 font-medium text-gray-700">Requested Tariff Plan *</label>
                                                <select 
                                                    value={formData.requestedTariff} 
                                                    onChange={(e) => setFormData({ ...formData, requestedTariff: e.target.value })} 
                                                    className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all"
                                                >
                                                    <option value="">Select requested tariff</option>
                                                    <option value="residential-low">Residential - Low Usage (0-50 kWh/month) - 0.85 ETB/kWh</option>
                                                    <option value="residential-medium">Residential - Medium Usage (51-200 kWh/month) - 1.20 ETB/kWh</option>
                                                    <option value="residential-high">Residential - High Usage (200+ kWh/month) - 1.85 ETB/kWh</option>
                                                    <option value="commercial-small">Commercial - Small Business (0-500 kWh/month) - 2.10 ETB/kWh</option>
                                                    <option value="commercial-medium">Commercial - Medium Business (501-2000 kWh/month) - 2.45 ETB/kWh</option>
                                                    <option value="industrial">Industrial (2000+ kWh/month) - 2.80 ETB/kWh</option>
                                                </select>
                                                {errors.requestedTariff && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.requestedTariff}</p>}
                                            </div>

                                            {/* Reason */}
                                            <div>
                                                <label className="block mb-2 font-medium text-gray-700">Reason for Change *</label>
                                                <select 
                                                    value={formData.tariffChangeReason} 
                                                    onChange={(e) => setFormData({ ...formData, tariffChangeReason: e.target.value })} 
                                                    className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                                                >
                                                    <option value="">Select a reason</option>
                                                    {/* Residential reasons */}
                                                    {(formData.requestedTariff?.includes('residential') || formData.currentTariff?.includes('residential')) && (
                                                        <>
                                                            <option value="Increased household size">Increased household size</option>
                                                            <option value="New appliances/equipment">New appliances/equipment</option>
                                                            <option value="Reduced consumption">Reduced consumption</option>
                                                            <option value="Cost optimization">Cost optimization</option>
                                                            <option value="Other">Other</option>
                                                        </>
                                                    )}
                                                    {/* Business reasons */}
                                                    {(formData.requestedTariff?.includes('commercial') || formData.requestedTariff?.includes('industrial') || 
                                                      formData.currentTariff?.includes('commercial') || formData.currentTariff?.includes('industrial')) && (
                                                        <>
                                                            <option value="Business expansion">Business expansion</option>
                                                            <option value="Change in business type">Change in business type</option>
                                                            <option value="New equipment">New equipment</option>
                                                            <option value="Reduced operations">Reduced operations</option>
                                                            <option value="Cost optimization">Cost optimization</option>
                                                            <option value="Other">Other</option>
                                                        </>
                                                    )}
                                                </select>
                                                {errors.tariffChangeReason && <p className="text-red-500 text-sm mt-1 flex items-center"><AlertCircle size={14} className="mr-1" />{errors.tariffChangeReason}</p>}
                                            </div>

                                            {/* Business Type (conditional) */}
                                            {(formData.requestedTariff?.includes('commercial') || formData.requestedTariff?.includes('industrial')) && (
                                                <div>
                                                    <label className="block mb-2 font-medium text-gray-700">Business Type</label>
                                                    <input 
                                                        type="text" 
                                                        value={formData.businessType} 
                                                        onChange={(e) => setFormData({ ...formData, businessType: e.target.value })} 
                                                        className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all" 
                                                        placeholder="e.g., Restaurant, Retail Store, Factory" 
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Address Information and Phone removed from form per request */}

                                {/* BP/PB Number input removed from UI - value remains in state for backend validation */}

                            </div>

                            {/* Document upload UI removed from form per request */}

                            {/* Error Message */}
                            {Object.keys(errors).length > 0 && (
                                <div className="bg-red-50 border border-red-200 p-4 rounded-lg mb-6 flex items-center">
                                    <AlertCircle className="text-red-500 mr-3" />
                                    <span className="text-red-600">
                                        {errors.submit || 'Please fix the errors above before submitting.'}
                                    </span>
                                </div>
                            )}

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {submitting ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        <Send className="mr-2" /> Submit Request
                                    </>
                                )}
                            </button>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
};

export default RequestService;
