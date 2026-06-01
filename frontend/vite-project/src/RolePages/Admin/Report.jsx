import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
    BarChart3,
    PieChart,
    LineChart,
    Download,
    Filter,
    Calendar,
    AlertTriangle,
    Users,
    Wrench,
    TrendingUp,
    TrendingDown,
    Eye
} from 'lucide-react';

const Report = () => {
    const { darkMode } = useOutletContext();
    const [selectedReport, setSelectedReport] = useState('outage');
    const [timeRange, setTimeRange] = useState('monthly');
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchReportData() {
            setLoading(true);
            try {
                const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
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
                
                // Construct reports
                
                // Outages Report
                const outageRequests = requestsList.filter(r => (r.service_type || '').toLowerCase() === 'outage');
                const allOutages = [...outageRequests, ...outagesList];
                const resolvedOutages = allOutages.filter(o => (o.status || '').toLowerCase().includes('completed') || (o.status || '').toLowerCase().includes('resolved'));
                const resolutionRate = allOutages.length > 0 ? ((resolvedOutages.length / allOutages.length) * 100).toFixed(1) : '100';
                
                // Group by Area
                const areaCounts = {};
                allOutages.forEach(o => {
                    const area = o.sub_city || o.city || 'Unknown Area';
                    if (!areaCounts[area]) areaCounts[area] = { area, outages: 0, resolved: 0 };
                    areaCounts[area].outages += 1;
                    if ((o.status || '').toLowerCase().includes('completed') || (o.status || '').toLowerCase().includes('resolved')) {
                        areaCounts[area].resolved += 1;
                    }
                });
                
                // Usage Report
                const customers = usersList.filter(u => u.role === 'customer' || u.role === 'business');
                
                // Group by role
                const roleChartData = [];
                const roleGroup = {};
                usersList.forEach(u => {
                    const r = (u.role || 'customer').charAt(0).toUpperCase() + (u.role || 'customer').slice(1);
                    roleGroup[r] = (roleGroup[r] || 0) + 1;
                });
                Object.keys(roleGroup).forEach(k => {
                    roleChartData.push({ role: k, users: roleGroup[k] });
                });
                
                // Service Delivery
                const completedTasks = requestsList.filter(r => (r.status || '').toLowerCase().includes('completed') || (r.status || '').toLowerCase().includes('resolved'));
                const assignedTasks = requestsList.filter(r => r.assigned_to);
                const techEfficiency = assignedTasks.length > 0 ? ((completedTasks.length / assignedTasks.length) * 100).toFixed(1) : '100';
                
                const techGroup = {};
                assignedTasks.forEach(r => {
                    const t = r.assigned_to;
                    if (!techGroup[t]) techGroup[t] = { technician: `Tech ID: ${t}`, tasks: 0, completed: 0 };
                    techGroup[t].tasks += 1;
                    if ((r.status || '').toLowerCase().includes('completed')) techGroup[t].completed += 1;
                });

                // Quick Stats Calculations
                const activeOutagesCount = allOutages.length - resolvedOutages.length;
                const criticalOutages = allOutages.filter(o => 
                    !((o.status || '').toLowerCase().includes('completed') || (o.status || '').toLowerCase().includes('resolved')) && 
                    ((o.urgency || '').toLowerCase() === 'high' || (o.urgency || '').toLowerCase() === 'critical')
                ).length;
                
                const technicians = usersList.filter(u => u.role === 'technician');
                const totalTechnicians = technicians.length;
                // Count unique technicians currently assigned to active tasks
                const activeAssignedTechs = new Set(
                    assignedTasks
                        .filter(r => !((r.status || '').toLowerCase().includes('completed') || (r.status || '').toLowerCase().includes('resolved')))
                        .map(r => r.assigned_to)
                ).size;

                const generatedReport = {
                    outage: {
                        title: 'Outage Patterns Report',
                        metrics: [
                            { label: 'Total Outages', value: allOutages.length.toString(), change: '', trend: 'up' },
                            { label: 'Resolved Outages', value: resolvedOutages.length.toString(), change: '', trend: 'down' },
                            { label: 'Resolution Rate', value: `${resolutionRate}%`, change: '', trend: 'up' },
                            { label: 'Active Outages', value: (allOutages.length - resolvedOutages.length).toString(), change: '', trend: 'down' }
                        ],
                        chartData: Object.values(areaCounts).length > 0 ? Object.values(areaCounts) : [{ area: 'None', outages: 0, resolved: 0 }]
                    },
                    usage: {
                        title: 'System Usage Report',
                        metrics: [
                            { label: 'Total Users', value: usersList.length.toString(), change: '', trend: 'up' },
                            { label: 'Active Customers', value: customers.length.toString(), change: '', trend: 'up' },
                            { label: 'Service Requests', value: requestsList.length.toString(), change: '', trend: 'up' },
                            { label: 'Admin/Staff', value: (usersList.length - customers.length).toString(), change: '', trend: 'up' }
                        ],
                        chartData: roleChartData.length > 0 ? roleChartData : [{ role: 'Customer', users: 0 }]
                    },
                    service: {
                        title: 'Service Delivery Report',
                        metrics: [
                            { label: 'Total Service Requests', value: requestsList.length.toString(), change: '', trend: 'up' },
                            { label: 'Completed Tasks', value: completedTasks.length.toString(), change: '', trend: 'up' },
                            { label: 'Assigned Tasks', value: assignedTasks.length.toString(), change: '', trend: 'up' },
                            { label: 'Technician Efficiency', value: `${techEfficiency}%`, change: '', trend: 'up' }
                        ],
                        chartData: Object.values(techGroup).length > 0 ? Object.values(techGroup) : [{ technician: 'None', tasks: 0, completed: 0 }]
                    },
                    quickStats: {
                        activeOutages: activeOutagesCount,
                        criticalOutages: criticalOutages,
                        standardOutages: activeOutagesCount - criticalOutages,
                        totalTechnicians: totalTechnicians,
                        activeTechnicians: activeAssignedTechs,
                        efficiencyRate: techEfficiency
                    }
                };

                setReportData(generatedReport);
            } catch(e) {
                console.error("Failed to load reports", e);
            } finally {
                setLoading(false);
            }
        }
        
        fetchReportData();
    }, []);

    const reports = [
        { id: 'outage', icon: <AlertTriangle />, label: 'Outage Patterns' },
        { id: 'usage', icon: <Users />, label: 'System Usage' },
        { id: 'service', icon: <Wrench />, label: 'Service Delivery' },
        { id: 'technician', icon: <Users />, label: 'Technician Performance' },
        { id: 'revenue', icon: <TrendingUp />, label: 'Revenue Reports' }
    ];

    const timeRanges = [
        { id: 'daily', label: 'Daily' },
        { id: 'weekly', label: 'Weekly' },
        { id: 'monthly', label: 'Monthly' },
        { id: 'quarterly', label: 'Quarterly' }
    ];

    if (loading || !reportData) {
        return (
            <div className="min-h-screen p-6 flex flex-col items-center justify-center">
                <div className={`w-16 h-16 border-4 border-t-4 ${darkMode ? 'border-gray-700 border-t-cyan-400' : 'border-blue-200 border-t-blue-600'} rounded-full animate-spin mb-4`}></div>
                <div className={`text-lg font-bold ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Loading Real-time Reports...</div>
            </div>
        );
    }

    const currentReport = reportData[selectedReport] || reportData.outage;

    return (
        <div className="min-h-screen p-6">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-2`}>System Reports & Analytics</h1>
                    <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>View detailed statistics and performance metrics</p>
                </div>

                {/* Report Selection */}
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} rounded-xl p-6 mb-6 border`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div className="flex flex-wrap gap-2">
                            {reports.map(report => (
                                <button
                                    key={report.id}
                                    onClick={() => setSelectedReport(report.id)}
                                    className={`px-4 py-2 rounded-lg flex items-center transition ${
                                        selectedReport === report.id 
                                            ? darkMode 
                                                ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white shadow-lg' 
                                                : 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg'
                                            : darkMode
                                                ? 'bg-[#141b2d] text-gray-400 hover:text-white border border-gray-700'
                                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                                    }`}
                                >
                                    {report.icon}
                                    <span className="ml-2">{report.label}</span>
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center space-x-4">
                            <div className="flex items-center">
                                <Calendar className={`mr-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`} />
                                <select
                                    value={timeRange}
                                    onChange={(e) => setTimeRange(e.target.value)}
                                    className={`${darkMode ? 'bg-[#141b2d] border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} border rounded-lg px-3 py-2 focus:ring-2 ${darkMode ? 'focus:ring-cyan-400' : 'focus:ring-blue-500'}`}
                                >
                                    {timeRanges.map(range => (
                                        <option key={range.id} value={range.id}>{range.label}</option>
                                    ))}
                                </select>
                            </div>
                            <button className={`px-4 py-2 ${darkMode ? 'bg-gradient-to-r from-purple-600 to-cyan-600' : 'bg-gradient-to-r from-blue-600 to-blue-500'} text-white rounded-lg hover:opacity-90 transition flex items-center shadow-lg`}>
                                <Download className="mr-2" /> Export PDF
                            </button>
                        </div>
                    </div>

                    {/* Report Title */}
                    <h2 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-6`}>
                        {currentReport.title} - {timeRanges.find(t => t.id === timeRange)?.label} View
                    </h2>

                    {/* Metrics Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        {currentReport.metrics.map((metric, idx) => (
                            <div key={idx} className={`${darkMode ? 'bg-[#141b2d] border-gray-700' : 'bg-gray-50 border-gray-200'} p-4 rounded-xl border`}>
                                <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>{metric.label}</div>
                                <div className="flex items-end justify-between">
                                    <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{metric.value}</div>
                                    <div className={`flex items-center ${metric.trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
                                        {metric.trend === 'up' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                        <span className="ml-1 text-sm">{metric.change}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                        {/* Bar Chart */}
                        <div className={`${darkMode ? 'bg-[#141b2d] border-gray-700' : 'bg-gray-50 border-gray-200'} p-6 rounded-xl border`}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className={`font-bold flex items-center ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    <BarChart3 className={`mr-2 ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`} /> Distribution
                                </h3>
                                <Eye className={`${darkMode ? 'text-gray-400 hover:text-cyan-400' : 'text-gray-500 hover:text-blue-600'} cursor-pointer`} />
                            </div>
                            <div className="h-64 flex items-end space-x-4 justify-center pt-8">
                                {currentReport.chartData.slice(0, 5).map((item, idx) => {
                                    const maxValue = Math.max(...currentReport.chartData.map(d => d.outages || d.users || d.tasks));
                                    const height = ((item.outages || item.users || item.tasks) / maxValue) * 150;
                                    return (
                                        <div key={idx} className="flex flex-col items-center">
                                            <div
                                                className={`w-12 rounded-t-lg ${darkMode ? 'bg-gradient-to-t from-purple-600 to-cyan-600' : 'bg-gradient-to-t from-blue-600 to-blue-400'}`}
                                                style={{ height: `${height}px` }}
                                            ></div>
                                            <div className={`mt-2 text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                                                {item.area || item.month || item.technician?.slice(0, 8)}
                                            </div>
                                            <div className={`text-sm font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                                {item.outages || item.users || item.tasks}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Line Chart */}
                        <div className={`${darkMode ? 'bg-[#141b2d] border-gray-700' : 'bg-gray-50 border-gray-200'} p-6 rounded-xl border`}>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className={`font-bold flex items-center ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                    <LineChart className={`mr-2 ${darkMode ? 'text-cyan-400' : 'text-blue-600'}`} /> Trends
                                </h3>
                                <Eye className={`${darkMode ? 'text-gray-400 hover:text-cyan-400' : 'text-gray-500 hover:text-blue-600'} cursor-pointer`} />
                            </div>
                            <div className="h-64 flex items-center justify-center">
                                <div className="relative w-full h-full">
                                    {/* Simulated line chart */}
                                    <div className="absolute inset-0 flex items-end">
                                        {[60, 75, 85, 95].map((percent, idx) => (
                                            <div
                                                key={idx}
                                                className="flex-1 mx-2 flex items-end justify-center"
                                            >
                                                <div
                                                    className={`w-3/4 rounded-t-lg ${darkMode ? 'bg-gradient-to-t from-green-600 to-green-400' : 'bg-gradient-to-t from-green-600 to-green-400'}`}
                                                    style={{ height: `${percent}%` }}
                                                ></div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className={`absolute bottom-0 left-0 right-0 flex justify-between text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} px-4`}>
                                        {['Week 1', 'Week 2', 'Week 3', 'Week 4'].map((label, idx) => (
                                            <div key={idx}>{label}</div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className={darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}>
                                <tr>
                                    {Object.keys(currentReport.chartData[0] || {}).map((key) => (
                                        <th key={key} className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>
                                            {key.charAt(0).toUpperCase() + key.slice(1)}
                                        </th>
                                    ))}
                                    <th className={`text-left p-3 font-semibold ${darkMode ? 'text-gray-400' : 'text-gray-700'}`}>Status</th>
                                </tr>
                            </thead>
                            <tbody className={`${darkMode ? 'divide-gray-700' : 'divide-gray-200'} divide-y`}>
                                {currentReport.chartData.slice(0, 5).map((row, idx) => (
                                    <tr key={idx} className={darkMode ? 'hover:bg-[#141b2d]' : 'hover:bg-gray-50'}>
                                        {Object.values(row).map((value, idx2) => (
                                            <td key={idx2} className={`p-3 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{value}</td>
                                        ))}
                                        <td className="p-3">
                                            <span className={`px-2 py-1 text-xs rounded-full ${darkMode ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-green-100 text-green-800 border border-green-200'}`}>
                                                Active
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} p-6 rounded-xl border`}>
                        <div className="flex items-center mb-4">
                            <AlertTriangle className={`${darkMode ? 'text-red-400' : 'text-red-600'} mr-3`} />
                            <div>
                                <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Current Outages</div>
                                <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{reportData.quickStats.activeOutages} Active</div>
                            </div>
                        </div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>{reportData.quickStats.criticalOutages} critical, {reportData.quickStats.standardOutages} standard</div>
                    </div>

                    <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} p-6 rounded-xl border`}>
                        <div className="flex items-center mb-4">
                            <Users className={`${darkMode ? 'text-cyan-400' : 'text-blue-600'} mr-3`} />
                            <div>
                                <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Active Technicians</div>
                                <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{reportData.quickStats.activeTechnicians}/{reportData.quickStats.totalTechnicians}</div>
                            </div>
                        </div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Currently working on tickets</div>
                    </div>

                    <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-md'} p-6 rounded-xl border`}>
                        <div className="flex items-center mb-4">
                            <TrendingUp className={`${darkMode ? 'text-green-400' : 'text-green-600'} mr-3`} />
                            <div>
                                <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Overall Task Efficiency</div>
                                <div className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{reportData.quickStats.efficiencyRate}%</div>
                            </div>
                        </div>
                        <div className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Based on completed assignments</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Report;