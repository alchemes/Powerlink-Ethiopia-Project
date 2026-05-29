import React, { useState } from 'react';
import { Bell, X, Check, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { useOutletContext } from 'react-router-dom';

const TechnicianNotifications = () => {
    const contextData = useOutletContext() || {};
    const darkMode = contextData.darkMode ?? true;
    
    const hookData = useNotifications();
    const { notifications, unreadCount, markAsRead, deleteNotification, clearAll } = contextData.notifications ? contextData : hookData;
    const [filter, setFilter] = useState('all');

    const filtered = notifications.filter(n => filter === 'all' ? true : (filter === 'unread' ? !n.is_read : n.type === filter));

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
                                            <span className="text-xs text-gray-400">{new Date(n.created_at).toLocaleString()}</span>
                                            {!n.is_read && <span className="ml-2 text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded">New</span>}
                                        </div>
                                        <div className="text-sm text-gray-500 mt-1">{n.message}</div>
                                        <div className="text-xs text-gray-400 mt-2">Type: {n.type}</div>
                                    </div>
                                    <div className="flex flex-col items-end ml-4 space-y-2">
                                        {!n.is_read && !n.is_global && <button onClick={() => markAsRead(n.id)} className="px-3 py-1 bg-green-50 text-green-600 rounded text-sm flex items-center"><Check className="mr-2"/>Mark read</button>}
                                        <button onClick={() => deleteNotification(n.id)} className="px-3 py-1 bg-red-50 text-red-600 rounded text-sm flex items-center"><X className="mr-2"/>Dismiss</button>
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
