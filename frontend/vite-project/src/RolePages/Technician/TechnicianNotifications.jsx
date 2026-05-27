import React, { useState } from 'react';
import { Bell, X, Check, Clock, AlertTriangle, RefreshCw } from 'lucide-react';

const sampleNotifications = [
    { id: 1, type: 'New Task Assigned', title: 'New work order T-201 assigned', desc: 'Assigned by Supervisor A', time: '2m ago', urgent: false, read: false },
    { id: 2, type: 'Task Updated', title: 'Time changed for T-198', desc: 'Rescheduled to 11:00 AM', time: '1h ago', urgent: false, read: false },
    { id: 3, type: 'Urgent Request', title: 'Urgent outage reported nearby', desc: 'High priority: restore service', time: '3h ago', urgent: true, read: false },
    { id: 4, type: 'Customer Cancelled', title: 'Customer cancelled T-190', desc: 'Customer no longer needs visit', time: 'Yesterday', urgent: false, read: true },
    { id: 5, type: 'Schedule Reminder', title: 'Reminder: T-201 at 09:00', desc: 'Prepare tools and report', time: 'Today', urgent: false, read: false }
];

const TechnicianNotifications = () => {
    const [notifications, setNotifications] = useState(sampleNotifications);
    const [filter, setFilter] = useState('all');

    const markRead = (id) => {
        setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const removeNotification = (id) => {
        setNotifications(notifications.filter(n => n.id !== id));
    };

    const clearAll = () => setNotifications([]);

    const filtered = notifications.filter(n => filter === 'all' ? true : (filter === 'unread' ? !n.read : n.type === filter));

    const types = ['all','unread','New Task Assigned','Task Updated','Urgent Request','Customer Cancelled','Schedule Reminder'];

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <Bell className="text-blue-600" />
                        <h1 className="text-2xl font-bold">Notifications</h1>
                        <span className="text-sm text-gray-500">({notifications.length})</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button onClick={() => setFilter('unread')} className="px-3 py-2 bg-white border rounded-md text-sm hover:bg-gray-50">Unread</button>
                        <button onClick={() => setFilter('all')} className="px-3 py-2 bg-white border rounded-md text-sm hover:bg-gray-50">All</button>
                        <button onClick={clearAll} className="px-3 py-2 bg-red-50 text-red-600 border rounded-md text-sm hover:bg-red-100">Clear All</button>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b flex items-center justify-between">
                        <div className="text-sm text-gray-600">Filter by type</div>
                        <div className="flex space-x-2">
                            {types.map(t => (
                                <button key={t} onClick={() => setFilter(t)} className={`text-sm px-2 py-1 rounded ${filter===t? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700'}`}>
                                    {t === 'unread' ? 'Unread' : t}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        {filtered.length === 0 ? (
                            <div className="p-8 text-center text-gray-500">No notifications</div>
                        ) : (
                            filtered.map(n => (
                                <div key={n.id} className={`p-4 flex items-start justify-between hover:bg-gray-50 transition-colors ${n.urgent ? 'border-l-4 border-red-500' : ''}`}>
                                    <div className="flex-1">
                                        <div className="flex items-center space-x-2">
                                            <h3 className={`font-semibold ${n.urgent ? 'text-red-600' : 'text-gray-800'}`}>{n.title}</h3>
                                            <span className="text-xs text-gray-400">{n.time}</span>
                                            {!n.read && <span className="ml-2 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded">New</span>}
                                        </div>
                                        <div className="text-sm text-gray-500 mt-1">{n.desc}</div>
                                        <div className="text-xs text-gray-400 mt-2">Type: {n.type}</div>
                                    </div>
                                    <div className="flex flex-col items-end ml-4 space-y-2">
                                        {!n.read && <button onClick={() => markRead(n.id)} className="px-3 py-1 bg-green-50 text-green-600 rounded text-sm flex items-center"><Check className="mr-2"/>Mark read</button>}
                                        <button onClick={() => removeNotification(n.id)} className="px-3 py-1 bg-red-50 text-red-600 rounded text-sm flex items-center"><X className="mr-2"/>Dismiss</button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between text-sm text-gray-500">
                    <div>Tip: Urgent requests appear in red — act immediately.</div>
                    <div className="flex items-center space-x-2">
                        <button className="flex items-center space-x-2 text-sm text-gray-600 hover:text-gray-800"><RefreshCw /> Refresh</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TechnicianNotifications;
