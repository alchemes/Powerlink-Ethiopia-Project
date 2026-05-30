import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    User, Mail, Phone, MapPin, Edit2, Save, X,
    Camera, Briefcase, Shield, CheckCircle, Wrench, Zap
} from 'lucide-react';
import API_BASE_URL from '../../config/api';

const TechnicianProfile = () => {
    const { darkMode } = useOutletContext() || { darkMode: true };
    const [isEditing, setIsEditing] = useState(false);
    const [profilePhoto, setProfilePhoto] = useState(localStorage.getItem('techProfilePhoto') || null);
    const [showPhotoUpload, setShowPhotoUpload] = useState(false);
    const [saving, setSaving] = useState(false);
    const [stats, setStats] = useState({ total: 0, completed: 0, inProgress: 0 });

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const [formData, setFormData] = useState({
        firstName: user.firstName || user.first_name || 'Technician',
        lastName: user.lastName || user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || 'Addis Ababa, Ethiopia',
        employeeId: user.employeeID || user.employeeId || 'TECH-001',
        specialization: user.specialization || 'General Electrical',
        workZone: (user.workZones && user.workZones[0]) || user.assignedRegion || 'Unassigned',
        status: 'Active',
    });

    // Fetch real task stats
    useEffect(() => {
        const loadStats = async () => {
            try {
                const userId = user?.id || user?.userID;
                if (!userId) return;
                const [srRes, outRes] = await Promise.all([
                    fetch(`${API_BASE_URL}/api/service-requests`),
                    fetch(`${API_BASE_URL}/api/outages`),
                ]);
                const [srData, outData] = await Promise.all([srRes.json(), outRes.json()]);

                let total = 0, completed = 0, inProgress = 0;
                if (srData.success) {
                    const mine = srData.requests.filter(r => String(r.assigned_to) === String(userId));
                    total += mine.length;
                    completed += mine.filter(r => r.status === 'completed' || r.status === 'resolved').length;
                    inProgress += mine.filter(r => r.status === 'in_progress').length;
                }
                if (outData.success) {
                    const mine = outData.outages.filter(o => String(o.assigned_to) === String(userId));
                    total += mine.length;
                    completed += mine.filter(o => o.status === 'completed' || o.status === 'resolved').length;
                    inProgress += mine.filter(o => o.status === 'in_progress').length;
                }
                setStats({ total, completed, inProgress });
            } catch (e) {
                console.error('Failed to load tech stats:', e);
            }
        };
        loadStats();
    }, []);

    const handlePhotoUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfilePhoto(reader.result);
                localStorage.setItem('techProfilePhoto', reader.result);
                setShowPhotoUpload(false);
            };
            reader.readAsDataURL(file);
        }
    };

    const removePhoto = () => {
        setProfilePhoto(null);
        localStorage.removeItem('techProfilePhoto');
        setShowPhotoUpload(false);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Persist locally (extend later to API call when backend supports it)
            const updated = { ...user, ...formData };
            localStorage.setItem('user', JSON.stringify(updated));
            setIsEditing(false);
            alert('Profile saved successfully!');
        } catch (e) {
            alert('Failed to save profile.');
        } finally {
            setSaving(false);
        }
    };

    const inputClass = (editing) =>
        `w-full p-3 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
            editing
                ? darkMode ? 'bg-[#141b2d] border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900'
                : darkMode ? 'bg-[#141b2d] border-gray-700 text-gray-400 cursor-default' : 'bg-gray-50 border-gray-200 text-gray-600 cursor-default'
        }`;

    const sectionTitle = (text) => (
        <h3 className={`text-sm font-bold uppercase tracking-wider mb-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{text}</h3>
    );

    return (
        <div className={`min-h-screen ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-1`}>My Profile</h1>
                    <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>Manage your account information and field preferences</p>
                </div>

                {/* Profile Card */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-2xl p-8 border mb-6 shadow-sm`}>

                    {/* Photo + Name Header */}
                    <div className={`flex items-start justify-between mb-8 pb-8 border-b ${darkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                        <div className="flex items-center gap-5">
                            <div className="relative group">
                                {profilePhoto ? (
                                    <img src={profilePhoto} alt="Profile" className="w-20 h-20 rounded-full object-cover border-4 border-cyan-500/30" />
                                ) : (
                                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-3xl font-bold text-white shadow-lg">
                                        {(formData.firstName || 'T').charAt(0).toUpperCase()}
                                    </div>
                                )}
                                <button
                                    onClick={() => setShowPhotoUpload(true)}
                                    className="absolute bottom-0 right-0 w-7 h-7 bg-cyan-500 rounded-full flex items-center justify-center hover:bg-cyan-600 transition shadow-md opacity-0 group-hover:opacity-100"
                                >
                                    <Camera size={13} className="text-white" />
                                </button>
                            </div>
                            <div>
                                <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {formData.firstName} {formData.lastName}
                                </h2>
                                <p className={`text-sm ${darkMode ? 'text-cyan-400' : 'text-blue-600'} font-medium`}>
                                    Field Technician • {formData.employeeId}
                                </p>
                                <div className="flex items-center gap-1 mt-1">
                                    <span className="w-2 h-2 bg-green-400 rounded-full" />
                                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{formData.status}</span>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsEditing(!isEditing)}
                            className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition ${
                                isEditing
                                    ? darkMode ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-red-100 text-red-700 hover:bg-red-200'
                                    : darkMode ? 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                            }`}
                        >
                            {isEditing ? <><X size={15} /> Cancel</> : <><Edit2 size={15} /> Edit Profile</>}
                        </button>
                    </div>

                    {/* Photo Upload Modal */}
                    {showPhotoUpload && (
                        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowPhotoUpload(false)}>
                            <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 max-w-sm w-full mx-4 border shadow-xl`} onClick={e => e.stopPropagation()}>
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Update Profile Photo</h3>
                                    <button onClick={() => setShowPhotoUpload(false)} className="text-gray-400 hover:text-white"><X size={18} /></button>
                                </div>
                                <label className="block mb-3">
                                    <div className={`border-2 border-dashed ${darkMode ? 'border-gray-600 hover:border-cyan-400' : 'border-gray-300 hover:border-blue-400'} rounded-lg p-6 text-center cursor-pointer transition`}>
                                        <Camera className={`mx-auto mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} size={28} />
                                        <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Click to upload photo</p>
                                        <p className={`text-xs mt-1 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>JPG, PNG (max 2MB)</p>
                                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                                    </div>
                                </label>
                                {profilePhoto && (
                                    <button onClick={removePhoto} className="w-full py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 border border-red-500/30 text-sm">
                                        Remove Photo
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="space-y-8">
                        {/* Personal Info */}
                        <div>
                            {sectionTitle('Personal Information')}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { label: 'First Name', name: 'firstName', icon: <User size={15} /> },
                                    { label: 'Last Name', name: 'lastName', icon: <User size={15} /> },
                                ].map(field => (
                                    <div key={field.name}>
                                        <label className={`flex items-center gap-1.5 text-xs font-medium mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            {field.icon} {field.label}
                                        </label>
                                        <input
                                            type="text"
                                            name={field.name}
                                            value={formData[field.name]}
                                            onChange={handleInputChange}
                                            disabled={!isEditing}
                                            className={inputClass(isEditing)}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Contact Info */}
                        <div>
                            {sectionTitle('Contact Information')}
                            <div className="space-y-4">
                                {[
                                    { label: 'Email Address', name: 'email', type: 'email', icon: <Mail size={15} /> },
                                    { label: 'Phone Number', name: 'phone', type: 'tel', icon: <Phone size={15} /> },
                                    { label: 'Home Address', name: 'address', type: 'text', icon: <MapPin size={15} /> },
                                ].map(field => (
                                    <div key={field.name}>
                                        <label className={`flex items-center gap-1.5 text-xs font-medium mb-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            {field.icon} {field.label}
                                        </label>
                                        <input
                                            type={field.type}
                                            name={field.name}
                                            value={formData[field.name]}
                                            onChange={handleInputChange}
                                            disabled={!isEditing}
                                            className={inputClass(isEditing)}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Work Info (read-only) */}
                        <div>
                            {sectionTitle('Field Assignment')}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {[
                                    { label: 'Employee ID', value: formData.employeeId, icon: <Shield size={14} /> },
                                    { label: 'Specialization', value: formData.specialization, icon: <Wrench size={14} /> },
                                    { label: 'Work Zone', value: formData.workZone, icon: <MapPin size={14} /> },
                                ].map(f => (
                                    <div key={f.label} className={`p-4 rounded-xl ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
                                        <div className={`flex items-center gap-1.5 text-xs mb-1 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                                            {f.icon} {f.label}
                                        </div>
                                        <p className={`font-semibold text-sm ${darkMode ? 'text-white' : 'text-gray-800'}`}>{f.value || '—'}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Stats */}
                        <div>
                            {sectionTitle('Task Statistics')}
                            <div className="grid grid-cols-3 gap-4">
                                <div className={`p-4 rounded-xl text-center ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
                                    <p className={`text-2xl font-bold ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>{stats.total}</p>
                                    <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Assigned</p>
                                </div>
                                <div className={`p-4 rounded-xl text-center ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
                                    <p className={`text-2xl font-bold text-green-500`}>{stats.completed}</p>
                                    <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>Completed</p>
                                </div>
                                <div className={`p-4 rounded-xl text-center ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
                                    <p className={`text-2xl font-bold text-purple-500`}>{stats.inProgress}</p>
                                    <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>In Progress</p>
                                </div>
                            </div>
                        </div>

                        {/* Save */}
                        {isEditing && (
                            <div className="flex gap-4 pt-2">
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex-1 py-3 rounded-xl flex items-center justify-center gap-2 font-bold bg-gradient-to-r from-indigo-600 to-cyan-500 text-white hover:opacity-90 transition disabled:opacity-60"
                                >
                                    <Save size={17} /> {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className={`flex-1 py-3 rounded-xl font-bold border transition ${darkMode ? 'border-gray-700 text-gray-300 hover:bg-[#141b2d]' : 'border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TechnicianProfile;
