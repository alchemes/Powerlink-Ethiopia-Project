import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    Calendar, MapPin, User, CheckCircle, Clock,
    AlertCircle, RefreshCw, Wrench, Zap, Filter
} from 'lucide-react';
import API_BASE_URL from '../../config/api';

const TechnicianHistory = () => {
    const { darkMode } = useOutletContext() || { darkMode: true };
    const [historyItems, setHistoryItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const userId = user?.id || user?.userID;
            if (!userId) return;

            const [srRes, outRes] = await Promise.all([
                fetch(`${API_BASE_URL}/api/service-requests`),
                fetch(`${API_BASE_URL}/api/outages`),
            ]);
            const [srData, outData] = await Promise.all([srRes.json(), outRes.json()]);

            const items = [];

            if (srData.success) {
                srData.requests
                    .filter(r => String(r.assigned_to) === String(userId))
                    .forEach(r => {
                        let type = 'task_assigned';
                        if (r.status === 'completed' || r.status === 'resolved') type = 'task_completed';
                        else if (r.status === 'in_progress') type = 'task_in_progress';
                        else if (r.status === 'rejected') type = 'task_rejected';

                        items.push({
                            id: `sr-${r.id}`,
                            type,
                            isOutage: false,
                            title: r.service_type
                                ? r.service_type.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                                : 'Service Request',
                            ticketId: r.ticket_id || r.id,
                            customer: r.full_name || r.requested_by_name || 'Unknown Customer',
                            location: r.subcity || r.city || r.full_address || 'N/A',
                            date: new Date(r.updated_at || r.created_at).toLocaleDateString(),
                            time: new Date(r.updated_at || r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            status: r.status,
                            description: r.supervisor_notes?.startsWith('Technician Update:')
                                ? r.supervisor_notes.replace('Technician Update: ', '')
                                : `Status: ${(r.status || '').replace('_', ' ').toUpperCase()}`,
                            rawDate: new Date(r.updated_at || r.created_at),
                        });
                    });
            }

            if (outData.success) {
                outData.outages
                    .filter(o => String(o.assigned_to) === String(userId))
                    .forEach(o => {
                        let type = 'task_assigned';
                        if (o.status === 'completed' || o.status === 'resolved') type = 'task_completed';
                        else if (o.status === 'in_progress') type = 'task_in_progress';
                        else if (o.status === 'rejected') type = 'task_rejected';

                        items.push({
                            id: `out-${o.id}`,
                            type,
                            isOutage: true,
                            title: 'Power Outage Report',
                            ticketId: o.ticket_id || o.id,
                            customer: o.reported_by_name || 'Customer',
                            location: o.location || o.subcity || 'N/A',
                            date: new Date(o.updated_at || o.created_at).toLocaleDateString(),
                            time: new Date(o.updated_at || o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            status: o.status,
                            description: `Outage at ${o.location || 'site'} — Status: ${(o.status || '').replace('_', ' ').toUpperCase()}`,
                            rawDate: new Date(o.updated_at || o.created_at),
                        });
                    });
            }

            items.sort((a, b) => b.rawDate - a.rawDate);
            setHistoryItems(items);
        } catch (error) {
            console.error('Failed to fetch technician history:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
        const es = new EventSource(`${API_BASE_URL}/api/events/notifications`);
        es.addEventListener('notification', fetchHistory);
        return () => es.close();
    }, []);

    const filtered = filterStatus === 'all' ? historyItems : historyItems.filter(i => i.status === filterStatus);

    const getTypeIcon = (type, isOutage) => {
        if (isOutage) return <Zap size={18} />;
        switch (type) {
            case 'task_completed': return <CheckCircle size={18} />;
            case 'task_in_progress': return <Wrench size={18} />;
            case 'task_rejected': return <AlertCircle size={18} />;
            default: return <Clock size={18} />;
        }
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'task_completed': return darkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700';
            case 'task_in_progress': return darkMode ? 'bg-purple-500/20 text-purple-400' : 'bg-purple-100 text-purple-700';
            case 'task_rejected': return darkMode ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-700';
            default: return darkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-100 text-blue-700';
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-500/20 text-green-400 border-green-500/30';
            case 'in_progress': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
            case 'rejected': return 'bg-red-500/20 text-red-400 border-red-500/30';
            case 'approved': return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
            default: return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
        }
    };

    const statusFilters = [
        { key: 'all', label: 'All' },
        { key: 'in_progress', label: 'In Progress' },
        { key: 'completed', label: 'Completed' },
        { key: 'approved', label: 'Assigned' },
        { key: 'rejected', label: 'Rejected' },
    ];

    return (
        <div className={`min-h-screen ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
            {/* Header */}
            <div className="mb-8 flex flex-wrap justify-between items-end gap-4">
                <div>
                    <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                        Activity History
                    </h1>
                    <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                        All tasks assigned to you — service requests and outage reports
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

            {/* Status Filters */}
            <div className="flex flex-wrap gap-2 mb-8">
                {statusFilters.map(f => (
                    <button
                        key={f.key}
                        onClick={() => setFilterStatus(f.key)}
                        className={`px-4 py-1.5 rounded-full text-sm font-medium transition border ${
                            filterStatus === f.key
                                ? darkMode ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40' : 'bg-blue-100 text-blue-700 border-blue-300'
                                : darkMode ? 'bg-[#1f2a40] text-gray-400 border-gray-700 hover:border-gray-500' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                        }`}
                    >
                        {f.label}
                        <span className="ml-2 text-xs opacity-70">
                            ({f.key === 'all' ? historyItems.length : historyItems.filter(i => i.status === f.key).length})
                        </span>
                    </button>
                ))}
            </div>

            {/* Timeline */}
            <div className="space-y-6">
                {loading ? (
                    <div className={`text-center py-16 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        <RefreshCw className="mx-auto mb-3 animate-spin" size={32} />
                        Loading history...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className={`text-center py-16 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        <Calendar className="mx-auto mb-3 opacity-30" size={48} />
                        <p className="font-semibold">No activity found</p>
                        <p className="text-sm mt-1">Tasks assigned by your supervisor will appear here</p>
                    </div>
                ) : filtered.map((item, index) => (
                    <div key={item.id} className="flex gap-5">
                        {/* Timeline dot + line */}
                        <div className="flex flex-col items-center flex-shrink-0">
                            <div className={`w-11 h-11 rounded-full flex items-center justify-center ${getTypeColor(item.type)}`}>
                                {getTypeIcon(item.type, item.isOutage)}
                            </div>
                            {index !== filtered.length - 1 && (
                                <div className={`w-0.5 flex-1 min-h-[2rem] mt-2 ${darkMode ? 'bg-gray-700' : 'bg-gray-200'}`} />
                            )}
                        </div>

                        {/* Card */}
                        <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-5 border flex-1 mb-2`}>
                            <div className="flex items-start justify-between gap-4 mb-3">
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                            {item.title}
                                        </h3>
                                        {item.isOutage && (
                                            <span className="px-2 py-0.5 text-xs rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30 font-medium">
                                                Outage
                                            </span>
                                        )}
                                    </div>
                                    <p className={`text-xs font-mono mt-0.5 ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>
                                        {item.ticketId}
                                    </p>
                                    <p className={`text-xs mt-1 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                                        {item.date} at {item.time}
                                    </p>
                                </div>
                                <span className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(item.status)}`}>
                                    {item.status.replace('_', ' ').toUpperCase()}
                                </span>
                            </div>

                            <p className={`text-sm mb-4 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                {item.description}
                            </p>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex items-center gap-2">
                                    <User size={14} className={darkMode ? 'text-cyan-400' : 'text-blue-500'} />
                                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate`}>
                                        {item.customer}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <MapPin size={14} className={darkMode ? 'text-cyan-400' : 'text-blue-500'} />
                                    <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} truncate`}>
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

export default TechnicianHistory;
