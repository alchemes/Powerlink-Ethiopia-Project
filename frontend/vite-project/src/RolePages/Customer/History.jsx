import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Clock, CheckCircle, AlertCircle, MapPin, User, Calendar, RefreshCw } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import API_BASE_URL from '../../config/api';

const History = () => {
    const { darkMode } = useOutletContext() || { darkMode: true };
    const [historyData, setHistoryData] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const userStr = localStorage.getItem('user');
            const user = userStr ? JSON.parse(userStr) : null;
            const userId = user?.id || user?.userID;

            if (!userId) return;

            // Fetch Service Requests
            const srRes = await fetch(API_ENDPOINTS.serviceRequests.byUser(userId));
            const srData = await srRes.json();
            const requests = srData.success ? srData.tickets : [];

            // Fetch Outages
            const outRes = await fetch(API_ENDPOINTS.outages.byUser(userId));
            const outData = await outRes.json();
            const outages = outData.success ? outData.outages : [];

            // Combine and format
            const combined = [
                ...requests.map(sr => ({
                    id: `sr_${sr.id}`,
                    type: 'service_request',
                    title: `Service Request: ${sr.service_type}`,
                    description: sr.full_name ? `Requested for ${sr.full_name}` : 'Service Request',
                    location: sr.subcity || sr.city || 'N/A',
                    status: sr.status,
                    date: new Date(sr.created_at).toLocaleDateString(),
                    time: new Date(sr.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    technician: sr.assigned_to_username || 'Unassigned',
                    ticketId: sr.ticket_id,
                    rawDate: new Date(sr.created_at)
                })),
                ...outages.map(out => ({
                    id: `out_${out.id}`,
                    type: 'outage_report',
                    title: out.title,
                    description: out.description,
                    location: out.address || 'N/A',
                    status: out.status,
                    date: new Date(out.created_at).toLocaleDateString(),
                    time: new Date(out.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    technician: 'N/A',
                    ticketId: `OUT-${out.id}`,
                    rawDate: new Date(out.created_at)
                }))
            ];

            // Sort by date descending
            combined.sort((a, b) => b.rawDate - a.rawDate);
            setHistoryData(combined);
        } catch (error) {
            console.error('Failed to fetch history:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();

        // Real-time updates via SSE
        const eventSource = new EventSource(`${API_BASE_URL}/api/events/notifications`);
        eventSource.addEventListener('notification', () => {
            fetchHistory(); // Refetch on any notification
        });

        return () => eventSource.close();
    }, []);

    const getStatusColor = (status) => {
        if (darkMode) {
            switch (status) {
                case 'completed':
                case 'resolved':
                    return 'bg-green-500/20 text-green-400 border-green-500/30';
                case 'pending':
                    return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
                case 'in_progress':
                    return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
                default:
                    return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
            }
        } else {
            switch (status) {
                case 'completed':
                case 'resolved':
                    return 'bg-green-100 text-green-800 border-green-300';
                case 'pending':
                    return 'bg-yellow-100 text-yellow-800 border-yellow-300';
                case 'in_progress':
                    return 'bg-blue-100 text-blue-800 border-blue-300';
                default:
                    return 'bg-gray-100 text-gray-800 border-gray-300';
            }
        }
    };

    const getTypeIcon = (type) => {
        if (type === 'service_request') {
            return <CheckCircle className={darkMode ? 'text-cyan-400' : 'text-blue-600'} size={20} />;
        } else {
            return <AlertCircle className={darkMode ? 'text-red-400' : 'text-red-600'} size={20} />;
        }
    };

    return (
        <div className={`min-h-screen ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'} p-6`}>
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="mb-8 flex justify-between items-end">
                    <div>
                        <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                            Service History
                        </h1>
                        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                            View all your past service requests and outage reports
                        </p>
                    </div>
                    <button 
                        onClick={fetchHistory}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg ${darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                </div>

                {/* Timeline */}
                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-12 text-gray-500">Loading history...</div>
                    ) : historyData.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">No history available.</div>
                    ) : historyData.map((item, index) => (
                        <div
                            key={item.id}
                            className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border transition-all hover:shadow-lg`}
                        >
                            <div className="flex gap-6">
                                {/* Timeline dot */}
                                <div className="flex flex-col items-center">
                                    <div className={`p-3 rounded-full ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-100'}`}>
                                        {getTypeIcon(item.type)}
                                    </div>
                                    {index < historyData.length - 1 && (
                                        <div className={`w-1 h-12 ${darkMode ? 'bg-gray-700' : 'bg-gray-300'} mt-2`}></div>
                                    )}
                                </div>

                                {/* Content */}
                                <div className="flex-1 pt-1">
                                    <div className="flex items-start justify-between mb-3">
                                        <div>
                                            <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                                {item.title}
                                            </h3>
                                            <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                {item.description}
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(item.status)}`}>
                                            {item.status.replace('_', ' ').toUpperCase()}
                                        </span>
                                    </div>

                                    {/* Details Grid */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                        <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            <Calendar size={16} className={darkMode ? 'text-cyan-400' : 'text-blue-600'} />
                                            <span>{item.date} {item.time}</span>
                                        </div>
                                        <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            <MapPin size={16} className={darkMode ? 'text-cyan-400' : 'text-blue-600'} />
                                            <span>{item.location}</span>
                                        </div>
                                        <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            <User size={16} className={darkMode ? 'text-cyan-400' : 'text-blue-600'} />
                                            <span>{item.technician}</span>
                                        </div>
                                        <div className={`flex items-center gap-2 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            <Clock size={16} className={darkMode ? 'text-cyan-400' : 'text-blue-600'} />
                                            <span className={`font-mono ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>
                                                {item.ticketId}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Summary Stats */}
                <div className="grid grid-cols-3 gap-4 mt-8">
                    <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} p-6 rounded-xl text-center border`}>
                        <div className={`text-3xl font-bold ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>
                            {historyData.length}
                        </div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            Total Services
                        </div>
                    </div>
                    <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} p-6 rounded-xl text-center border`}>
                        <div className={`text-3xl font-bold ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                            {historyData.filter(h => h.status === 'completed' || h.status === 'resolved').length}
                        </div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            Completed
                        </div>
                    </div>
                    <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} p-6 rounded-xl text-center border`}>
                        <div className={`text-3xl font-bold ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>
                            {historyData.filter(h => h.type === 'outage_report').length}
                        </div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            Outage Reports
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default History;
