import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Clock, Zap, MapPin, User, TrendingUp, Download } from 'lucide-react';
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
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';

const CustomerDashboard = () => {
    const context = useOutletContext() || {};
    const { darkMode = true } = context;

    const [stats, setStats] = useState({
        powerStatus: 'Active',
        openTickets: 0,
        resolvedIssues: 0,
        avgResponseTime: 'N/A'
    });
    const [recentTickets, setRecentTickets] = useState([]);
    const [serviceRequests, setServiceRequests] = useState([]);
    const [outageHistory, setOutageHistory] = useState([]);
    const [requestStatus, setRequestStatus] = useState([]);
    const [loading, setLoading] = useState(true);

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    useEffect(() => {
        fetchDashboardData();
        // refresh on SSE notification
        const es = new EventSource(`${API_URL}/api/events/notifications`);
        es.addEventListener('notification', fetchDashboardData);
        return () => es.close();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const userId = user?.id || user?.userID;
            const token = localStorage.getItem('token');

            const [srRes, outRes, userSrRes, userOutRes] = await Promise.all([
                fetch(`${API_URL}/api/service-requests`, { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch(`${API_URL}/api/outages`,          { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch(`${API_URL}/api/service-requests/user/${userId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
                fetch(`${API_URL}/api/outages/user/${userId}`, { headers: { 'Authorization': `Bearer ${token}` } }),
            ]);
            const [srData, outData, userSrData, userOutData] = await Promise.all([
                srRes.json(), outRes.json(), userSrRes.json(), userOutRes.json()
            ]);

            // --- Use user-specific items for stats ---
            const userRequests = userSrData.success ? (userSrData.tickets || userSrData.requests || []) : [];
            const userOutages = userOutData.success ? userOutData.outages : [];

            const allUserItems = [...userRequests, ...userOutages];

            // --- Stats ---
            const openCount = allUserItems.filter(i => {
                const s = (i.status || '').toLowerCase();
                return s.includes('pending') || s.includes('progress') || s.includes('assigned') || s.includes('review') || s.includes('approved');
            }).length;
            
            const resolvedCount = allUserItems.filter(i => {
                const s = (i.status || '').toLowerCase();
                return s.includes('completed') || s.includes('resolved') || s.includes('paid');
            }).length;

            const completedItems = allUserItems.filter(i => {
                const s = (i.status || '').toLowerCase();
                return (s.includes('completed') || s.includes('resolved') || s.includes('paid')) && i.updated_at && i.created_at;
            });
            let avgTime = 'N/A';
            if (completedItems.length > 0) {
                const totalHours = completedItems.reduce((sum, item) => {
                    const hrs = (new Date(item.updated_at) - new Date(item.created_at)) / 3600000;
                    return sum + Math.abs(hrs);
                }, 0);
                avgTime = `${(totalHours / completedItems.length).toFixed(1)} hrs`;
            }

            setStats({ powerStatus: 'Active', openTickets: openCount, resolvedIssues: resolvedCount, avgResponseTime: avgTime });

            // --- Recent tickets (last 5 newest) ---
            const mapped = [
                ...userRequests.map(r => ({
                    id: r.ticket_id || r.id,
                    title: formatServiceType(r.service_type),
                    status: r.status,
                    rawDate: new Date(r.created_at),
                    date: new Date(r.created_at).toLocaleDateString(),
                    location: r.full_address || r.city || 'N/A',
                    technician: r.assigned_to_username || 'Unassigned'
                })),
                ...userOutages.map(o => ({
                    id: o.ticket_id || o.id,
                    title: 'Power Outage Report',
                    status: o.status,
                    rawDate: new Date(o.created_at),
                    date: new Date(o.created_at).toLocaleDateString(),
                    location: o.location || o.subcity || 'N/A',
                    technician: o.assigned_to_username || 'Unassigned'
                }))
            ].sort((a, b) => b.rawDate - a.rawDate);

            setRecentTickets(mapped.slice(0, 5));

            // --- Real chart: requests per month (last 6 months) ---
            const now = new Date();
            const monthLabels = Array.from({ length: 6 }, (_, i) => {
                const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
                return { label: d.toLocaleString('default', { month: 'short' }), year: d.getFullYear(), month: d.getMonth() };
            });
            const chartData = monthLabels.map(({ label, year, month }) => {
                const inMonth = (items) => items.filter(i => {
                    const d = new Date(i.created_at);
                    return d.getFullYear() === year && d.getMonth() === month;
                });
                const reqs = inMonth(userRequests).length + inMonth(userOutages).length;
                const done = inMonth(allUserItems).filter(i => {
                    const s = (i.status || '').toLowerCase();
                    return s.includes('completed') || s.includes('resolved') || s.includes('paid');
                }).length;
                return { month: label, requests: reqs, completed: done };
            });
            setServiceRequests(chartData);

            // --- Pie chart: real status distribution ---
            const pending = allUserItems.filter(i => {
                const s = (i.status || '').toLowerCase();
                return s.includes('pending') || s.includes('review');
            }).length;
            const inProgress = allUserItems.filter(i => {
                const s = (i.status || '').toLowerCase();
                return s.includes('progress') || s.includes('assigned') || s.includes('approved');
            }).length;
            setRequestStatus([
                { name: 'Completed', value: resolvedCount,  color: '#10b981' },
                { name: 'In Progress', value: inProgress,   color: '#3b82f6' },
                { name: 'Pending',   value: pending,        color: '#f59e0b' },
            ]);

            // --- System-wide outage history by location ---
            // Combine standalone outages with outage-type service requests (all system-wide)
            const allSystemOutages = (outData.success ? outData.outages : []);
            const allSystemRequests = (srData.success ? srData.requests : []);
            const allOutageRequests = allSystemRequests.filter(r => (r.service_type || '').toLowerCase() === 'outage');
            
            const combinedOutages = [...allSystemOutages, ...allOutageRequests];

            // List of Addis Ababa subcities for matching
            const subcities = [
                'Arada', 'Bole', 'Yeka', 'Kolfe Keranio', 'Akaky Kaliti', 
                'Nifas Silk', 'Lafto', 'Nifas Silk-Lafto', 'Lideta', 
                'Kirkos', 'Gullele', 'Addis Ketema', 'Lemi Kura'
            ];

            const byLocation = {};
            combinedOutages.forEach(o => {
                // Get the most descriptive address string we have
                const addressStr = (o.subcity || o.location || o.full_address || o.city || '').toString();
                
                // Try to extract a known subcity
                let area = 'Other / Unspecified';
                for (const sc of subcities) {
                    if (addressStr.toLowerCase().includes(sc.toLowerCase())) {
                        area = sc === 'Nifas Silk' || sc === 'Lafto' ? 'Nifas Silk-Lafto' : sc;
                        break;
                    }
                }

                // If no subcity matched but we have an address that isn't just "Addis Ababa"
                if (area === 'Other / Unspecified' && addressStr && addressStr.toLowerCase() !== 'addis ababa') {
                    // Split by comma and take the first part as a guess for the neighborhood
                    area = addressStr.split(',')[0].trim();
                    if (area.length > 20) {
                        area = area.substring(0, 20) + '...';
                    }
                }
                
                if (!area) area = 'Unknown Area';

                if (!byLocation[area]) byLocation[area] = { outages: 0, totalHours: 0, count: 0 };
                byLocation[area].outages += 1;
                if (o.created_at && o.updated_at) {
                    const hrs = Math.abs((new Date(o.updated_at) - new Date(o.created_at)) / 3600000);
                    // Only count duration if it's reasonably resolved
                    if (hrs > 0) {
                        byLocation[area].totalHours += hrs;
                        byLocation[area].count += 1;
                    }
                }
            });
            const outageRows = Object.entries(byLocation).map(([area, v]) => ({
                area,
                outages: v.outages,
                avgDuration: v.count > 0 ? `${(v.totalHours / v.count).toFixed(1)} hrs` : 'Ongoing'
            })).sort((a, b) => b.outages - a.outages);
            setOutageHistory(outageRows);

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const formatServiceType = (serviceType) => {
        const serviceMap = {
            'new-service': 'New Service Connection',
            'relocation': 'Service Relocation',
            'name-change': 'Name Change',
            'tariff-change': 'Tariff Change',
            'meter-separation': 'Meter Separation'
        };
        return serviceMap[serviceType] || serviceType;
    };

    // Customer Stats
    const statsCards = [
        {
            icon: <Zap size={24} />,
            label: 'Power Status',
            value: stats.powerStatus,
            change: 'Connected',
            color: 'green'
        },
        {
            icon: <AlertTriangle size={24} />,
            label: 'Open Tickets',
            value: loading ? '...' : stats.openTickets.toString(),
            change: 'Active requests',
            color: 'orange'
        },
        {
            icon: <CheckCircle size={24} />,
            label: 'Resolved Issues',
            value: loading ? '...' : stats.resolvedIssues.toString(),
            change: 'Completed',
            color: 'blue'
        },
        {
            icon: <Clock size={24} />,
            label: 'Avg Response Time',
            value: loading ? '...' : stats.avgResponseTime,
            change: 'Average',
            color: 'purple'
        }
    ];

    // serviceRequests, outageHistory, requestStatus are all set from real API data in fetchDashboardData

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed':
                return darkMode ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-green-100 text-green-800 border-green-300';
            case 'in_progress':
                return darkMode ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'bg-blue-100 text-blue-800 border-blue-300';
            case 'pending':
                return darkMode ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 'bg-yellow-100 text-yellow-800 border-yellow-300';
            default:
                return darkMode ? 'bg-gray-500/20 text-gray-400 border-gray-500/30' : 'bg-gray-100 text-gray-800 border-gray-300';
        }
    };

    const getStatColor = (color) => {
        const colors = {
            green: darkMode ? 'text-green-400' : 'text-green-600',
            orange: darkMode ? 'text-orange-400' : 'text-orange-600',
            blue: darkMode ? 'text-blue-400' : 'text-blue-600',
            purple: darkMode ? 'text-purple-400' : 'text-purple-600'
        };
        return colors[color] || colors.blue;
    };

    return (
        <div className={`min-h-screen ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
                {/* Header */}
                <div className="mb-8 flex items-start justify-between">
                    <div>
                        <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                            Welcome Back, {(() => { try { const u = JSON.parse(localStorage.getItem('user') || '{}'); return u.firstName || u.first_name || u.username || 'Customer'; } catch(e){ return 'Customer'; } })()}!
                        </h1>
                        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
                            Here's your power service overview
                        </p>
                    </div>
                    <div className="mt-2">
                        <Link to="/tariff-change" className="inline-flex items-center px-4 py-2 bg-yellow-500 text-white rounded hover:opacity-90">Upgrade Tariff</Link>
                    </div>
                </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {statsCards.map((stat, idx) => (
                    <div
                        key={idx}
                        className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border transition-all hover:shadow-lg`}
                    >
                        <div className="flex items-start justify-between mb-4">
                            <div className={`p-3 rounded-lg ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-100'}`}>
                                <div className={getStatColor(stat.color)}>
                                    {stat.icon}
                                </div>
                            </div>
                        </div>
                        <h3 className={`text-sm font-medium ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                            {stat.label}
                        </h3>
                        <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>
                            {stat.value}
                        </div>
                        <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-500'}`}>
                            {stat.change}
                        </p>
                    </div>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Service Requests Chart */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border`}>
                    <h2 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center gap-2`}>
                        <TrendingUp className={darkMode ? 'text-cyan-400' : 'text-blue-600'} size={20} />
                        Service Requests Trend
                    </h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={serviceRequests}>
                            <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                            <XAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                            <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: darkMode ? '#1f2a40' : '#ffffff',
                                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                                    borderRadius: '8px',
                                    color: darkMode ? '#ffffff' : '#000000'
                                }}
                            />
                            <Legend />
                            <Line type="monotone" dataKey="requests" stroke="#06b6d4" strokeWidth={2} dot={{ fill: '#06b6d4' }} />
                            <Line type="monotone" dataKey="completed" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Request Status Distribution */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border`}>
                    <h2 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center gap-2`}>
                        <CheckCircle className={darkMode ? 'text-cyan-400' : 'text-blue-600'} size={20} />
                        Request Status Distribution
                    </h2>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={requestStatus}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, value }) => `${name}: ${value}`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {requestStatus.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: darkMode ? '#1f2a40' : '#ffffff',
                                    border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                                    borderRadius: '8px',
                                    color: darkMode ? '#ffffff' : '#000000'
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Recent Tickets */}
            <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border mb-8`}>
                <h2 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center gap-2`}>
                    <Clock className={darkMode ? 'text-cyan-400' : 'text-blue-600'} size={20} />
                    Recent Service Requests
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className={darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}>
                            <tr>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Ticket ID</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Title</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Location</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Technician</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Status</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Date</th>
                            </tr>
                        </thead>
                        <tbody className={`${darkMode ? 'divide-gray-700' : 'divide-gray-200'} divide-y`}>
                            {recentTickets.map((ticket) => (
                                <tr key={ticket.id} className={darkMode ? 'hover:bg-[#141b2d]' : 'hover:bg-gray-50'}>
                                    <td className={`p-3 font-mono text-sm ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`}>
                                        {ticket.id}
                                    </td>
                                    <td className={`p-3 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        {ticket.title}
                                    </td>
                                    <td className={`p-3 flex items-center gap-1 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        <MapPin size={14} className={darkMode ? 'text-gray-500' : 'text-gray-400'} />
                                        {ticket.location}
                                    </td>
                                    <td className={`p-3 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        {ticket.technician}
                                    </td>
                                    <td className="p-3">
                                        <span className={`px-3 py-1 text-xs rounded-full border ${getStatusColor(ticket.status)}`}>
                                            {ticket.status.replace('_', ' ').toUpperCase()}
                                        </span>
                                    </td>
                                    <td className={`p-3 text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                        {ticket.date}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Outage History by Area */}
            <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-xl p-6 border`}>
                <h2 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4 flex items-center gap-2`}>
                    <AlertTriangle className={darkMode ? 'text-red-400' : 'text-red-600'} size={20} />
                    Outage History by Area
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className={darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}>
                            <tr>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Area</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Total Outages</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Avg Duration</th>
                                <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Trend</th>
                            </tr>
                        </thead>
                        <tbody className={`${darkMode ? 'divide-gray-700' : 'divide-gray-200'} divide-y`}>
                            {outageHistory.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className={`p-6 text-center text-sm ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                                        No outage reports submitted yet.
                                    </td>
                                </tr>
                            ) : outageHistory.map((item, idx) => (
                                <tr key={idx} className={darkMode ? 'hover:bg-[#141b2d]' : 'hover:bg-gray-50'}>
                                    <td className={`p-3 font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                        {item.area}
                                    </td>
                                    <td className={`p-3 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        {item.outages}
                                    </td>
                                    <td className={`p-3 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                                        {item.avgDuration}
                                    </td>
                                    <td className="p-3">
                                        <div className="flex items-center gap-1">
                                            <TrendingUp size={16} className="text-green-500" />
                                            <span className="text-sm text-green-500">Stable</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default CustomerDashboard;
