import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Home,
    FileCheck,
    Users,
    BarChart,
    LogOut,
    Eye,
    Bell,
    MessageSquare,
    X
} from 'lucide-react';

const SupervisorSidebar = ({ mobileOpen, setMobileOpen }) => {
    const navigate = useNavigate();
    const location = useLocation();

    const menuItems = [
        { icon: <Home />, label: 'Dashboard', path: '/supervisor-dashboard' },
        { icon: <Eye />, label: 'Review Requests', path: '/supervisor/requests' },
        { icon: <FileCheck />, label: 'Validate Docs', path: '/supervisor/validate' },
        { icon: <Users />, label: 'Assign Tasks', path: '/supervisor/assign' },
        { icon: <BarChart />, label: 'Team Performance', path: '/supervisor/performance' },
        { icon: <MessageSquare />, label: 'Chat', path: '/supervisor/chat' },
        { icon: <Bell />, label: 'Notifications', path: '/supervisor/notifications' },
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
    };

    // Get user from localStorage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const firstName = user.firstName || 'Supervisor';
    const firstLetter = firstName.charAt(0).toUpperCase();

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
                    fixed inset-y-0 left-0 z-50 w-64 bg-white h-screen shadow-md p-4 overflow-y-auto transition-transform duration-300 md:translate-x-0 md:static md:flex flex-col sticky top-0 custom-scrollbar
                    ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                `}
            >
                <div className="mb-8 p-4 bg-blue-50 rounded-lg flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
                            {firstLetter}
                        </div>
                        <div>
                            <div className="font-bold text-blue-700">
                                {firstName}
                            </div>
                            <div className="text-xs text-gray-600">
                                Field Supervisor
                            </div>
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

                <nav className="space-y-2 flex-1 flex flex-col">
                    {menuItems.map((item, idx) => (
                        <button
                            key={idx}
                            onClick={() => {
                                navigate(item.path);
                                if (setMobileOpen) setMobileOpen(false);
                            }}
                            className={`w-full flex items-center space-x-3 p-3 rounded-lg text-left cursor-pointer transition-colors duration-200 ${location.pathname === item.path ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-blue-50'
                                }`}
                        >
                            <span className={`${location.pathname === item.path ? 'text-blue-700' : 'text-gray-400'}`}>
                                {item.icon}
                            </span>
                            <span className="font-medium">{item.label}</span>
                        </button>
                    ))}

                    <button
                        onClick={() => {
                            handleLogout();
                            if (setMobileOpen) setMobileOpen(false);
                        }}
                        className="w-full flex items-center space-x-3 p-3 rounded-lg text-left cursor-pointer transition-colors duration-200 text-red-600 hover:bg-red-50 mt-auto"
                    >
                        <span className="text-red-500">
                            <LogOut />
                        </span>
                        <span className="font-medium">Logout</span>
                    </button>
                </nav>
            </aside>
        </>
    );
};

export default SupervisorSidebar;
