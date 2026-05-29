import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Zap,
    TrendingUp,
    DollarSign,
    Clock,
    CheckCircle,
    XCircle,
    ArrowRight,
    FileText,
    AlertCircle,
    Info
} from 'lucide-react';
import axios from 'axios';
import { API_ENDPOINTS } from '../../config/api';

const TariffChangeRequest = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        bpNumber: '',
        currentTariff: '',
        requestedTariff: '',
        reason: '',
        monthlyConsumption: '',
        businessType: '',
        additionalNotes: ''
    });

    const tariffPlans = [
        {
            id: 'residential-low',
            name: 'Residential - Low Usage',
            category: 'residential',
            rate: '0.85 ETB/kWh',
            range: '0-50 kWh/month',
            features: ['Basic household needs', 'Single phase connection', 'Standard meter'],
            color: 'blue'
        },
        {
            id: 'residential-medium',
            name: 'Residential - Medium Usage',
            category: 'residential',
            rate: '1.20 ETB/kWh',
            range: '51-200 kWh/month',
            features: ['Average household', 'Multiple appliances', 'Priority support'],
            color: 'green'
        },
        {
            id: 'residential-high',
            name: 'Residential - High Usage',
            category: 'residential',
            rate: '1.85 ETB/kWh',
            range: '200+ kWh/month',
            features: ['Large households', 'Heavy appliance usage', 'Three phase option'],
            color: 'purple'
        },
        {
            id: 'commercial-small',
            name: 'Commercial - Small Business',
            category: 'commercial',
            rate: '2.10 ETB/kWh',
            range: '0-500 kWh/month',
            features: ['Small shops', 'Offices', 'Dedicated support'],
            color: 'amber'
        },
        {
            id: 'commercial-medium',
            name: 'Commercial - Medium Business',
            category: 'commercial',
            rate: '2.45 ETB/kWh',
            range: '501-2000 kWh/month',
            features: ['Restaurants', 'Retail stores', '24/7 support'],
            color: 'orange'
        },
        {
            id: 'industrial',
            name: 'Industrial',
            category: 'industrial',
            rate: '2.80 ETB/kWh',
            range: '2000+ kWh/month',
            features: ['Factories', 'Manufacturing', 'Three phase', 'Custom solutions'],
            color: 'red'
        }
    ];

    const reasonOptions = [
        'Increased household size',
        'New appliances/equipment',
        'Business expansion',
        'Change in business type',
        'Reduced consumption',
        'Cost optimization',
        'Other'
    ];

    useEffect(() => {
        // Load user's current tariff info
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        if (user.bp_number) {
            setFormData(prev => ({ ...prev, bpNumber: user.bp_number }));
        }
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.bpNumber) newErrors.bpNumber = 'BP/PB Number is required';
        if (!formData.currentTariff) newErrors.currentTariff = 'Please select your current tariff';
        if (!formData.requestedTariff) newErrors.requestedTariff = 'Please select requested tariff';
        if (formData.currentTariff === formData.requestedTariff) {
            newErrors.requestedTariff = 'Requested tariff must be different from current';
        }
        if (!formData.reason) newErrors.reason = 'Please select a reason';
        if (!formData.monthlyConsumption) newErrors.monthlyConsumption = 'Monthly consumption is required';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);

        try {
            const token = localStorage.getItem('token');
            const user = JSON.parse(localStorage.getItem('user') || '{}');

            const currentPlan = tariffPlans.find(t => t.id === formData.currentTariff);
            const requestedPlan = tariffPlans.find(t => t.id === formData.requestedTariff);

            const payload = {
                service_type: 'tariff-change',
                bp_number: formData.bpNumber,
                description: `Tariff change request from ${currentPlan?.name} to ${requestedPlan?.name}`,
                requested_by: user.id,
                priority: 'medium',
                details: {
                    currentTariff: formData.currentTariff,
                    currentTariffName: currentPlan?.name,
                    requestedTariff: formData.requestedTariff,
                    requestedTariffName: requestedPlan?.name,
                    reason: formData.reason,
                    monthlyConsumption: formData.monthlyConsumption,
                    businessType: formData.businessType,
                    additionalNotes: formData.additionalNotes
                }
            };

            const response = await axios.post(API_ENDPOINTS.serviceRequests.base, payload, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                setSubmitted(true);
                setTimeout(() => {
                    navigate('/ticket');
                }, 3000);
            }
        } catch (error) {
            console.error('Submit error:', error);
            setErrors({ submit: error.response?.data?.error || 'Failed to submit request' });
        } finally {
            setLoading(false);
        }
    };

    const getColorClasses = (color) => {
        const colors = {
            blue: 'bg-blue-50 border-blue-200 text-blue-700',
            green: 'bg-green-50 border-green-200 text-green-700',
            purple: 'bg-purple-50 border-purple-200 text-purple-700',
            amber: 'bg-amber-50 border-amber-200 text-amber-700',
            orange: 'bg-orange-50 border-orange-200 text-orange-700',
            red: 'bg-red-50 border-red-200 text-red-700'
        };
        return colors[color] || colors.blue;
    };

    if (submitted) {
        return (
            <div className="min-h-screen flex items-center justify-center p-6">
                <div className="bg-white rounded-[2.5rem] shadow-2xl p-12 max-w-md text-center border border-slate-100">
                    <div className="bg-green-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                        <CheckCircle className="text-green-500" size={48} />
                    </div>
                    <h3 className="text-3xl font-black text-slate-900 mb-3">REQUEST SUBMITTED</h3>
                    <p className="text-slate-500 font-medium mb-2">Your tariff change request has been received.</p>
                    <p className="text-slate-400 text-sm mb-6">Our team will review and contact you within 2-3 business days.</p>
                    <div className="text-xs text-slate-400 uppercase tracking-widest">Redirecting to tickets...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">TARIFF CHANGE REQUEST</h1>
                    <p className="text-slate-500 font-medium">Modify your electricity tariff plan to match your needs</p>
                </div>
                <button
                    onClick={() => navigate(-1)}
                    className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors"
                >
                    <XCircle className="text-slate-400" size={24} />
                </button>
            </div>

            {/* Info Banner */}
            <div className="bg-blue-50 border-2 border-blue-100 rounded-3xl p-6 flex items-start gap-4">
                <div className="bg-blue-100 p-3 rounded-2xl">
                    <Info className="text-blue-600" size={24} />
                </div>
                <div>
                    <h3 className="font-black text-blue-900 mb-1">Important Information</h3>
                    <p className="text-blue-700 text-sm font-medium">
                        Tariff changes typically take 5-7 business days to process. Your BP/PB number must be valid and active. 
                        Additional documentation may be required for commercial/industrial tariffs.
                    </p>
                </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Form Section */}
                <div className="lg:col-span-2">
                    <form onSubmit={handleSubmit} className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-8 space-y-6">
                        {/* BP Number */}
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                BP/PB Number *
                            </label>
                            <input
                                type="text"
                                name="bpNumber"
                                value={formData.bpNumber}
                                onChange={handleInputChange}
                                placeholder="Enter your BP/PB number"
                                className={`w-full p-4 bg-slate-50 border-2 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 text-sm font-medium ${
                                    errors.bpNumber ? 'border-red-300' : 'border-slate-100'
                                }`}
                            />
                            {errors.bpNumber && (
                                <p className="text-red-500 text-xs font-bold mt-2 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.bpNumber}
                                </p>
                            )}
                        </div>

                        {/* Current Tariff */}
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
                                Current Tariff Plan *
                            </label>
                            <div className="grid md:grid-cols-2 gap-3">
                                {tariffPlans.map(plan => (
                                    <label
                                        key={plan.id}
                                        className={`relative p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                                            formData.currentTariff === plan.id
                                                ? 'border-blue-500 bg-blue-50'
                                                : 'border-slate-100 hover:border-slate-200'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="currentTariff"
                                            value={plan.id}
                                            checked={formData.currentTariff === plan.id}
                                            onChange={handleInputChange}
                                            className="sr-only"
                                        />
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="font-bold text-slate-900 text-sm">{plan.name}</div>
                                            {formData.currentTariff === plan.id && (
                                                <CheckCircle className="text-blue-500" size={18} />
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-500 font-medium">{plan.range}</div>
                                        <div className="text-xs font-black text-blue-600 mt-1">{plan.rate}</div>
                                    </label>
                                ))}
                            </div>
                            {errors.currentTariff && (
                                <p className="text-red-500 text-xs font-bold mt-2 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.currentTariff}
                                </p>
                            )}
                        </div>

                        {/* Requested Tariff */}
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
                                Requested Tariff Plan *
                            </label>
                            <div className="grid md:grid-cols-2 gap-3">
                                {tariffPlans.map(plan => (
                                    <label
                                        key={plan.id}
                                        className={`relative p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                                            formData.requestedTariff === plan.id
                                                ? 'border-green-500 bg-green-50'
                                                : 'border-slate-100 hover:border-slate-200'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="requestedTariff"
                                            value={plan.id}
                                            checked={formData.requestedTariff === plan.id}
                                            onChange={handleInputChange}
                                            className="sr-only"
                                        />
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="font-bold text-slate-900 text-sm">{plan.name}</div>
                                            {formData.requestedTariff === plan.id && (
                                                <CheckCircle className="text-green-500" size={18} />
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-500 font-medium">{plan.range}</div>
                                        <div className="text-xs font-black text-green-600 mt-1">{plan.rate}</div>
                                    </label>
                                ))}
                            </div>
                            {errors.requestedTariff && (
                                <p className="text-red-500 text-xs font-bold mt-2 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.requestedTariff}
                                </p>
                            )}
                        </div>

                        {/* Monthly Consumption */}
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                Average Monthly Consumption (kWh) *
                            </label>
                            <input
                                type="number"
                                name="monthlyConsumption"
                                value={formData.monthlyConsumption}
                                onChange={handleInputChange}
                                placeholder="e.g., 150"
                                className={`w-full p-4 bg-slate-50 border-2 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 text-sm font-medium ${
                                    errors.monthlyConsumption ? 'border-red-300' : 'border-slate-100'
                                }`}
                            />
                            {errors.monthlyConsumption && (
                                <p className="text-red-500 text-xs font-bold mt-2 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.monthlyConsumption}
                                </p>
                            )}
                        </div>

                        {/* Reason */}
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                Reason for Change *
                            </label>
                            <select
                                name="reason"
                                value={formData.reason}
                                onChange={handleInputChange}
                                className={`w-full p-4 bg-slate-50 border-2 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 text-sm font-medium ${
                                    errors.reason ? 'border-red-300' : 'border-slate-100'
                                }`}
                            >
                                <option value="">Select a reason</option>
                                {reasonOptions.map(reason => (
                                    <option key={reason} value={reason}>{reason}</option>
                                ))}
                            </select>
                            {errors.reason && (
                                <p className="text-red-500 text-xs font-bold mt-2 flex items-center gap-1">
                                    <AlertCircle size={12} /> {errors.reason}
                                </p>
                            )}
                        </div>

                        {/* Business Type (conditional) */}
                        {(formData.requestedTariff?.includes('commercial') || formData.requestedTariff?.includes('industrial')) && (
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                    Business Type
                                </label>
                                <input
                                    type="text"
                                    name="businessType"
                                    value={formData.businessType}
                                    onChange={handleInputChange}
                                    placeholder="e.g., Restaurant, Retail Store, Factory"
                                    className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 text-sm font-medium"
                                />
                            </div>
                        )}

                        {/* Additional Notes */}
                        <div>
                            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                Additional Notes
                            </label>
                            <textarea
                                name="additionalNotes"
                                value={formData.additionalNotes}
                                onChange={handleInputChange}
                                rows="4"
                                placeholder="Any additional information that might help process your request..."
                                className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-blue-50 text-sm font-medium"
                            />
                        </div>

                        {/* Error Message */}
                        {errors.submit && (
                            <div className="bg-red-50 border-2 border-red-100 rounded-2xl p-4 flex items-center gap-3">
                                <AlertCircle className="text-red-500" size={20} />
                                <p className="text-red-700 text-sm font-bold">{errors.submit}</p>
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full py-5 rounded-2xl font-black text-lg uppercase tracking-widest shadow-xl transition-all flex items-center justify-center gap-3 ${
                                loading
                                    ? 'bg-slate-100 text-slate-400'
                                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100 active:scale-95'
                            }`}
                        >
                            {loading ? (
                                'SUBMITTING...'
                            ) : (
                                <>
                                    <FileText size={24} /> SUBMIT REQUEST
                                </>
                            )}
                        </button>
                    </form>
                </div>

                {/* Info Sidebar */}
                <div className="space-y-6">
                    {/* Processing Time */}
                    <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="bg-purple-50 p-3 rounded-2xl">
                                <Clock className="text-purple-600" size={24} />
                            </div>
                            <h3 className="font-black text-slate-900">Processing Time</h3>
                        </div>
                        <div className="space-y-3 text-sm">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                <span className="text-slate-600 font-medium">Review: 1-2 days</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                <span className="text-slate-600 font-medium">Approval: 2-3 days</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                <span className="text-slate-600 font-medium">Implementation: 1-2 days</span>
                            </div>
                        </div>
                    </div>

                    {/* Required Documents */}
                    <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="bg-amber-50 p-3 rounded-2xl">
                                <FileText className="text-amber-600" size={24} />
                            </div>
                            <h3 className="font-black text-slate-900">May Be Required</h3>
                        </div>
                        <ul className="space-y-2 text-sm text-slate-600 font-medium">
                            <li className="flex items-start gap-2">
                                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={16} />
                                <span>Valid ID copy</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={16} />
                                <span>Recent electricity bill</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={16} />
                                <span>Business license (commercial)</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <CheckCircle className="text-green-500 flex-shrink-0 mt-0.5" size={16} />
                                <span>Load calculation (industrial)</span>
                            </li>
                        </ul>
                    </div>

                    {/* Help */}
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[2rem] shadow-xl p-6 text-white">
                        <h3 className="font-black mb-2">Need Help?</h3>
                        <p className="text-blue-100 text-sm font-medium mb-4">
                            Contact our customer service team for assistance with tariff selection.
                        </p>
                        <button className="w-full py-3 bg-white/20 backdrop-blur-md rounded-xl font-bold hover:bg-white/30 transition-all border border-white/20">
                            Contact Support
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TariffChangeRequest;
