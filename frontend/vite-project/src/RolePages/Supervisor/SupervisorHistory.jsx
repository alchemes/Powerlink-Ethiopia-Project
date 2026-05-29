import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Calendar, MapPin, User, CheckCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { API_ENDPOINTS } from '../../config/api';
import API_BASE_URL from '../../config/api';

const SupervisorHistory = () => {
    const { darkMode } = useOutletContext() || { darkMode: true };
    const [historyItems, setHistoryItems] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const res = await fetch(API_ENDPOINTS.serviceRequests.base);
            const data = await res.json();
            
            if (data.success) {
                const mapped = data.requests.map(sr => {
                    const isCompleted = sr.status === 'completed' || sr.status === 'resolved';
                    const isAssigned = sr.status === 'assigned' || sr.status === 'approved' || sr.status === 'in_progress';
                    
                    let type = 'report_generated';
                    if (isCompleted) type = 'task_completed';
                    else if (isAssigned) type = 'task_assigned';
                    else type = 'document_validated';

                    return {
                        id: sr.id,
                        type,
                        title: `${sr.ticket_id} - ${sr.service_type}`,
                        technician: sr.assigned_to_username || sr.requested_by_name || 'System / Unassigned',
                        location: sr.subcity || sr.city || 'N/A',
                        date: new Date(sr.updated_at || sr.created_at).toLocaleDateString(),
                        time: new Date(sr.updated_at || sr.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        status: sr.status,
                        description: `Status updated to ${sr.status.replace('_', ' ').toUpperCase()}`,
                        rawDate: new Date(sr.updated_at || sr.created_at)
                    };
                });
                
                mapped.sort((a, b) => b.rawDate - a.rawDate);
                setHistoryItems(mapped);
            }
        } catch (error) {
            console.error('Failed to fetch supervisor history:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();

        const eventSource = new EventSource(`${API_BASE_URL}/api/events/notifications`);
        eventSource.addEventListener('notification', () => {
            fetchHistory();
        });

        return () => eventSource.close();
    }, []);

    const getTypeIcon = (type) => {
        switch (type) {
            case 'task_completed':
                return <CheckCircle size={20} />;
            case 'task_assigned':
                return <Clock size={20} />;
            case 'document_validated':
                return <CheckCircle size={20} />;
            case 'report_generated':
                return <AlertCircle size={20} />;
            default:
                return <Calendar size={20} />;
        }
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'task_completed':
                return darkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700';
            case 'task_assigned':
                return darkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700';
            case 'document_validated':
                return darkMode ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700';
            case 'report_generated':
                return darkMode ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-700';
            default:
                return darkMode ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-100 text-gray-700';
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'completed':
                return darkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700';
            case 'in-progress':
                return darkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700';
            case 'pending':
                return darkMode ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700';
            default:
                return darkMode ? 'bg-gray-500/20 text-gray-400' : 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className={`min-h-screen ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
            {/* Header */}
            <div className="mb-8 flex justify-between items-end">
                <div>
                    <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                        History
                    </h1>
                    <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                        View all activities and completed tasks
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
            <div className="space-y-6">
                {loading ? (
                    <div className="text-center py-12 text-gray-500">Loading history...</div>
                ) : historyItems.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">No history available.</div>
                ) : historyItems.map((item, index) => (
                    <div key={item.id} className="flex gap-6">
                        {/* Timeline Line */}
                        <div className="flex flex-col items-center">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${getTypeColor(item.type)}`}>
                                {getTypeIcon(item.type)}
                            </div>
                            {index !== historyItems.length - 1 && (
                                <div className={`w-1 h-16 ${darkMode ? 'bg-gray-700' : 'bg-gray-300'} mt-2`}></div>
                            )}
                        </div>

                        {/* Content */}
                        <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border flex-1 mt-2`}>
                            <div className="flex items-start justify-between mb-4">
                                <div>
                                    <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {item.title}
                                    </h3>
                                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                        {new Date(item.date).toLocaleDateString()} at {item.time}
                                    </p>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(item.status)}`}>
                                    {item.status.replace('-', ' ').toUpperCase()}
                                </span>
                            </div>

                            <p className={`text-sm mb-4 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                {item.description}
                            </p>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex items-center gap-2">
                                    <User size={16} className={darkMode ? 'text-cyan-400' : 'text-blue-600'} />
                                    <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                        {item.technician}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin size={16} className={darkMode ? 'text-cyan-400' : 'text-blue-600'} />
                                    <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                        {item.location}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default SupervisorHistory;
