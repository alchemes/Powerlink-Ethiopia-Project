import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Home,
    FileText,
    Map,
    MessageSquare,
    Bell,
    History,
    User,
    LogOut,
    X
} from 'lucide-react';

const TechnicianSidebar = ({ mobileOpen, setMobileOpen }) => {
    const navigate = useNavigate();
    const location = useLocation();
    // language moved to topbar; keep reading from localStorage if needed
    const lang = localStorage.getItem('lang') || 'en';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const name = user.firstName || user.first_name || 'Technician';
    const employeeId = user.employeeID || user.employeeId || 'TECH-001';
    const assignedRegion = user.assignedRegion || 'Unassigned';

    const menu = [
        { icon: <Home />, label: 'Dashboard', path: '/technician-dashboard' },
        { icon: <FileText />, label: 'My Tasks', path: '/technician/tasks' },
        { icon: <Map />, label: 'Map View', path: '/technician-map' },
        { icon: <MessageSquare />, label: 'Chat', path: '/technician/chat' },
        { icon: <Bell />, label: 'Notifications', path: '/technician/notifications' },
        { icon: <History />, label: 'History', path: '/technician/history' },
        { icon: <User />, label: 'My Profile', path: '/technician/profile' }
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
    };

    return (
        <>
            {/* Mobile Backdrop */}
            {mobileOpen && (
                <div 
                    className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity" 
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <aside 
                className={`
                    fixed inset-y-0 left-0 z-50 w-64 bg-white h-screen shadow-md p-4 overflow-y-auto transition-transform duration-300 md:translate-x-0 md:static md:flex flex-col sticky top-0
                    ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                `}
            >
                <div className="mb-6 p-4 rounded-lg bg-gradient-to-r from-indigo-50 to-blue-50 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-lg">
                            {name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div className="font-bold text-gray-800">{name}</div>
                            <div className="text-xs text-gray-500">{employeeId} • {assignedRegion}</div>
                        </div>
                    </div>
                    {setMobileOpen && (
                        <button 
                            onClick={() => setMobileOpen(false)}
                            className="md:hidden text-gray-500 hover:text-gray-800 p-1"
                        >
                            <X size={20} />
                        </button>
                    )}
                </div>

                <nav className="flex-1 space-y-2">
                    {menu.map((m, i) => (
                        <button
                            key={i}
                            onClick={() => {
                                navigate(m.path);
                                if (setMobileOpen) setMobileOpen(false);
                            }}
                            className={`w-full flex items-center space-x-3 p-3 rounded-lg text-left transition-colors ${location.pathname === m.path ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-50'}`}
                        >
                            <span className="text-gray-500">{m.icon}</span>
                            <span className="font-medium">{m.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="mt-6 border-t pt-4 space-y-2">
                    <button 
                        onClick={() => {
                            handleLogout();
                            if (setMobileOpen) setMobileOpen(false);
                        }} 
                        className="w-full flex items-center space-x-3 p-3 rounded-lg text-red-600 hover:bg-red-50"
                    >
                        <LogOut />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default TechnicianSidebar;

