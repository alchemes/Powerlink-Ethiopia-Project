import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download, Users, Server, Wrench, AlertTriangle } from 'lucide-react';
import {
    BarChart as RechartsBarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';

const AdminDashboard = () => {
    const { darkMode } = useOutletContext();
    
    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState([]);
    const [serviceRequests, setServiceRequests] = useState([]);
    const [outages, setOutages] = useState([]);
    const [stats, setStats] = useState([
        { icon: <Users size={24} />, label: 'Total Users', value: '—', change: '', percentage: 0 },
        { icon: <Wrench size={24} />, label: 'Service Requests', value: '—', change: '', percentage: 0 },
        { icon: <AlertTriangle size={24} />, label: 'Active Outages', value: '—', change: '', percentage: 0 },
        { icon: <Server size={24} />, label: 'System Uptime', value: '—', change: '', percentage: 0 },
    ]);

    const [serviceRequestsData, setServiceRequestsData] = useState([]);

    const [usersByRoleData, setUsersByRoleData] = useState([]);

    const [recentRequests, setRecentRequests] = useState([]);

    useEffect(() => {
        async function loadDashboard() {
            setLoading(true);
            try {
                const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
                // Fetch users, service requests, outages in parallel
                const [uRes, sRes, oRes] = await Promise.all([
                    fetch(`${API_BASE}/api/users`),
                    fetch(`${API_BASE}/api/service-requests`),
                    fetch(`${API_BASE}/api/outages`)
                ]);

                const uJson = await uRes.json().catch(() => ({}));
                const sJson = await sRes.json().catch(() => ({}));
                const oJson = await oRes.json().catch(() => ({}));

                const usersList = Array.isArray(uJson.users) ? uJson.users : (uJson.users || uJson || []);
                const requestsList = Array.isArray(sJson.requests) ? sJson.requests : (sJson.requests || sJson || []);
                const outagesList = Array.isArray(oJson.outages) ? oJson.outages : (oJson.outages || oJson || []);

                setUsers(usersList);
                setServiceRequests(requestsList);
                setOutages(outagesList);

                // Build stats
                const totalUsers = usersList.length || 0;
                const totalRequests = requestsList.length || 0;

                // Count active outages: outage-type service requests not yet resolved/completed
                // + standalone outages table entries not resolved
                const outageServiceRequests = requestsList.filter(r => {
                    const st = (r.service_type || '').toLowerCase();
                    const status = (r.status || '').toLowerCase();
                    return st === 'outage' && !status.includes('completed') && !status.includes('resolved');
                });
                const activeOutages = outageServiceRequests.length + (outagesList.length || 0);

                setStats(prev => [
                    { ...prev[0], value: totalUsers.toLocaleString(), change: '', percentage: Math.min(100, Math.round((totalUsers / Math.max(1, totalUsers + 100)) * 100)) },
                    { ...prev[1], value: totalRequests.toLocaleString(), change: '', percentage: Math.min(100, Math.round((totalRequests / Math.max(1, totalRequests + 100)) * 100)) },
                    { ...prev[2], value: activeOutages.toLocaleString(), change: '', percentage: Math.min(100, Math.round((activeOutages / Math.max(1, activeOutages + 10)) * 100)) },
                    { ...prev[3], value: '99.8%', change: '', percentage: 99 }
                ]);

                // Prepare users by role
                const roleCounts = {};
                usersList.forEach(u => { const r = (u.role || 'customer').charAt(0).toUpperCase() + (u.role || 'customer').slice(1); roleCounts[r] = (roleCounts[r] || 0) + 1; });
                setUsersByRoleData(Object.keys(roleCounts).map(k => ({ role: k, count: roleCounts[k] })));

                // Prepare simple requests chart: aggregate by status
                const statusCounts = { pending: 0, in_progress: 0, completed: 0 };
                requestsList.forEach(r => { const s = (r.status || '').toLowerCase(); if (s.includes('pending')) statusCounts.pending++; else if (s.includes('in_progress') || s.includes('in progress') || s === 'approved' || s === 'assigned') statusCounts.in_progress++; else if (s.includes('completed') || s.includes('resolved')) statusCounts.completed++; });
                setServiceRequestsData([
                    { label: 'Pending', count: statusCounts.pending },
                    { label: 'In Progress', count: statusCounts.in_progress },
                    { label: 'Completed', count: statusCounts.completed }
                ]);

                // Recent requests (most recent 5)
                const recent = (requestsList || []).slice(0, 5).map(r => {
                    const rawStatus = (r.status || '').toString();
                    const statusReadable = rawStatus ? rawStatus.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : '';
                    return { id: r.ticket_id || r.id, customer: r.requested_by_name || r.full_name || (r.requested_by_email || ''), type: r.service_type || r.request_type || '', status: statusReadable, date: r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : '' };
                });
                setRecentRequests(recent);

            } catch (err) {
                console.error('Failed to load dashboard data', err);
            } finally {
                setLoading(false);
            }
        }

        loadDashboard();

        const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const eventSource = new EventSource(`${API_BASE}/api/events/notifications`);
        eventSource.addEventListener('notification', () => {
            loadDashboard();
        });
        eventSource.addEventListener('new-request', () => {
            loadDashboard();
        });

        return () => eventSource.close();
    }, []);

    return (
        <div>
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold mb-1">DASHBOARD</h1>
                    <p className={`text-sm ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>Welcome to your dashboard</p>
                </div>
                <button className={`flex items-center gap-2 ${darkMode ? 'bg-gradient-to-r from-purple-600 to-cyan-600' : 'bg-gradient-to-r from-blue-600 to-blue-500'} px-6 py-3 rounded-lg hover:opacity-90 transition shadow-lg text-white`}>
                    <Download size={18} />
                    DOWNLOAD REPORTS
                </button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {stats.map((stat, idx) => (
                    <div key={idx} className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-lg p-6 border`}>
                        <div className="flex items-center justify-between mb-4">
                            <div className={darkMode ? 'text-cyan-400' : 'text-blue-600'}>
                                {stat.icon}
                            </div>
                            <div className="relative w-16 h-16">
                                <svg className="w-16 h-16 transform -rotate-90">
                                    <circle cx="32" cy="32" r="28" stroke={darkMode ? "#2d3748" : "#e5e7eb"} strokeWidth="4" fill="none" />
                                    <circle 
                                        cx="32" 
                                        cy="32" 
                                        r="28" 
                                        stroke={darkMode ? "#06b6d4" : "#3b82f6"} 
                                        strokeWidth="4" 
                                        fill="none"
                                        strokeDasharray={`${stat.percentage * 1.76} 176`}
                                        strokeLinecap="round"
                                    />
                                </svg>
                                <div className={`absolute inset-0 flex items-center justify-center text-xs ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    {stat.change}
                                </div>
                            </div>
                        </div>
                        <div className={`text-2xl font-bold mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{stat.value}</div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{stat.label}</div>
                    </div>
                ))}
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Revenue Chart */}
                <div className={`lg:col-span-2 ${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-lg p-6 border`}>
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className={`text-lg font-bold mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Service Requests Overview</h2>
                            <div className={`text-2xl font-bold ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>{stats[1] ? stats[1].value : '—'} Total Requests</div>
                        </div>
                        <button className={`${darkMode ? 'text-cyan-400 hover:text-cyan-300' : 'text-blue-600 hover:text-blue-700'}`}>
                            <Download size={20} />
                        </button>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <RechartsBarChart data={serviceRequestsData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#2d3748" : "#e5e7eb"} />
                            <XAxis dataKey="label" stroke={darkMode ? "#64748b" : "#9ca3af"} tick={{ fontSize: 12 }} />
                            <YAxis stroke={darkMode ? "#64748b" : "#9ca3af"} />
                            <Tooltip contentStyle={{ backgroundColor: darkMode ? '#1f2a40' : '#ffffff', border: 'none', borderRadius: '8px', color: darkMode ? '#ffffff' : '#000000' }} />
                            <Bar dataKey="count" fill={darkMode ? '#06b6d4' : '#3b82f6'} radius={[6,6,0,0]} />
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </div>

                {/* Recent Transactions */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-lg p-6 border`}>
                    <h2 className={`text-lg font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Recent Service Requests</h2>
                    <div className="space-y-4 max-h-[350px] overflow-y-auto custom-scrollbar">
                        {recentRequests.map((request, idx) => (
                            <div key={idx} className={`flex justify-between items-center ${darkMode ? 'border-b border-gray-700' : 'border-b border-gray-200'} pb-3`}>
                                <div>
                                    <div className={`font-medium text-sm ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>{request.id}</div>
                                    <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{request.customer}</div>
                                    <div className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>{request.type}</div>
                                </div>
                                <div className="text-right">
                                    <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{request.date}</div>
                                    <div className={`text-xs px-2 py-1 rounded mt-1 ${
                                        request.status === 'Completed' ? 'bg-green-500 text-white' :
                                        request.status === 'In Progress' ? 'bg-blue-500 text-white' :
                                        'bg-yellow-500 text-white'
                                    }`}>
                                        {request.status}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Campaign */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-lg p-6 border`}>
                    <h2 className={`text-lg font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>System Performance</h2>
                    <div className="flex justify-center mb-6">
                        <div className="relative w-40 h-40">
                            <svg className="w-40 h-40 transform -rotate-90">
                                <circle cx="80" cy="80" r="70" stroke={darkMode ? "#2d3748" : "#e5e7eb"} strokeWidth="12" fill="none" />
                                <circle 
                                    cx="80" 
                                    cy="80" 
                                    r="70" 
                                    stroke="url(#gradient)" 
                                    strokeWidth="12" 
                                    fill="none"
                                    strokeDasharray="440 440"
                                    strokeLinecap="round"
                                />
                                <defs>
                                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor={darkMode ? "#06b6d4" : "#3b82f6"} />
                                        <stop offset="100%" stopColor={darkMode ? "#8b5cf6" : "#6366f1"} />
                                    </linearGradient>
                                </defs>
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="text-center">
                                    <div className={`text-3xl font-bold ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>99.8%</div>
                                    <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Uptime</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="text-center">
                        <div className={`font-bold text-lg ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>Excellent System Health</div>
                        <div className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>All services running smoothly</div>
                    </div>
                </div>

                {/* Sales Quantity */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-lg p-6 border`}>
                    <h2 className={`text-lg font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Users by Role</h2>
                    <ResponsiveContainer width="100%" height={250}>
                        <RechartsBarChart data={usersByRoleData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? "#2d3748" : "#e5e7eb"} />
                            <XAxis dataKey="role" stroke={darkMode ? "#64748b" : "#9ca3af"} tick={{ fontSize: 10 }} />
                            <YAxis stroke={darkMode ? "#64748b" : "#9ca3af"} />
                            <Tooltip contentStyle={{ backgroundColor: darkMode ? '#1f2a40' : '#ffffff', border: 'none', color: darkMode ? '#ffffff' : '#000000' }} />
                            <Bar dataKey="count" fill="url(#barGradient)" radius={[8, 8, 0, 0]} />
                            <defs>
                                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={darkMode ? "#06b6d4" : "#3b82f6"} />
                                    <stop offset="100%" stopColor={darkMode ? "#8b5cf6" : "#6366f1"} />
                                </linearGradient>
                            </defs>
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </div>

                {/* Active Outages Panel */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-lg p-6 border`}>
                    <h2 className={`text-lg font-bold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Active Outages</h2>
                    <div className="space-y-3">
                        {(() => {
                            // Merge: outage-type service requests + standalone outages table
                            const srOutages = serviceRequests
                                .filter(r => (r.service_type || '').toLowerCase() === 'outage')
                                .map(r => ({
                                    id: r.ticket_id || r.id,
                                    title: r.full_address || r.full_name || `Ticket ${r.ticket_id || r.id}`,
                                    created_at: r.created_at,
                                    urgency: (() => {
                                        try { const d = JSON.parse(r.description || '{}'); return d.urgency || r.urgency || 'medium'; } catch { return r.urgency || 'medium'; }
                                    })(),
                                    status: r.status
                                }));
                            const combined = [...srOutages, ...outages].slice(0, 5);
                            return combined.length > 0 ? combined.map((o, idx) => (
                                <div key={idx} className={`flex justify-between items-center p-3 ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'} rounded`}>
                                    <div>
                                        <div className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                            {o.title || o.address || `Outage ${o.id}`}
                                        </div>
                                        <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                            {o.created_at ? new Date(o.created_at).toLocaleString() : ''}
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <div className={`text-xs font-bold ${
                                            (o.urgency || '').toLowerCase() === 'high' || (o.urgency || '').toLowerCase() === 'critical' ? 'text-red-500' :
                                            (o.urgency || '').toLowerCase() === 'medium' ? 'text-yellow-500' : 'text-green-500'
                                        }`}>{(o.urgency || '').toUpperCase()}</div>
                                        <div className={`text-[10px] px-1.5 py-0.5 rounded ${
                                            (o.status || '').toLowerCase().includes('completed') || (o.status || '').toLowerCase().includes('resolved') ? 'bg-green-500/20 text-green-400' :
                                            (o.status || '').toLowerCase().includes('pending') ? 'bg-yellow-500/20 text-yellow-400' :
                                            'bg-blue-500/20 text-blue-400'
                                        }`}>{(o.status || 'pending').replace(/_/g,' ')}</div>
                                    </div>
                                </div>
                            )) : (
                                <div className={`p-3 ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'} rounded text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                    No active outages
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: ${darkMode ? '#1f2a40' : '#f3f4f6'};
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: ${darkMode ? 'linear-gradient(to bottom, #06b6d4, #8b5cf6)' : 'linear-gradient(to bottom, #3b82f6, #6366f1)'};
                    border-radius: 10px;
                }
            `}</style>
        </div>
    );
};

export default AdminDashboard;