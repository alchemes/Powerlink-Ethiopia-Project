import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    Home,
    FileText,
    Map,
    User,
    Bell,
    Zap,
    History,
    Users,
    BarChart,
    UserPlus,
    MessageSquare,
    Settings,
    LogOut,
    X
} from 'lucide-react';

const Sidebar = ({ setShowOutageForm, setShowMap, showOutageForm, showMap, mobileOpen, setMobileOpen }) => {
    const navigate = useNavigate();
    const location = useLocation();

    const isAdmin = location.pathname.toLowerCase().includes('admin');

    const customerMenuItems = [
        { icon: <Home />, label: 'Dashboard', path: '/dashboard', isActive: location.pathname === '/dashboard' && !showOutageForm && !showMap },
        { icon: <FileText />, label: 'Report Outage', onClick: () => { if (location.pathname !== '/dashboard') navigate('/dashboard'); setTimeout(() => setShowOutageForm && setShowOutageForm(true), 100); }, isActive: showOutageForm },
        { icon: <FileText />, label: 'Track Ticket', path: '/ticket' },
        { icon: <FileText />, label: 'Payments', path: '/payments' },
        { icon: <Zap />, label: 'Request Service', path: '/request-service' },
        { icon: <History />, label: 'History', path: '/history' },
        { icon: <Bell />, label: 'Notifications', path: '/notifications' },
        { icon: <User />, label: 'Profile', path: '/profile' },
    ];

    const adminMenuItems = [
        { icon: <Home />, label: 'Admin Dashboard', path: '/admin-dashboard' },
        { icon: <Users />, label: 'Manage Accounts', path: '/admin/manage-accounts' },
        { icon: <BarChart />, label: 'Reports Page', path: '/admin/report' },
        { icon: <Bell />, label: 'Notices & Alerts', path: '/admin/notices' },
        { icon: <UserPlus />, label: 'Register Staff', path: '/admin/register-staff' },
        { icon: <MessageSquare />, label: 'Chat', path: '/admin/chat' },
        { icon: <Settings />, label: 'System Settings', path: '/admin/settings' },
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/');
    };

    const menuItems = [
        ...(isAdmin ? adminMenuItems : customerMenuItems),
        { icon: <LogOut />, label: 'Logout', onClick: handleLogout, className: 'text-red-600 hover:bg-red-50 mt-auto' }
    ];

    // Get user from localStorage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const firstName = user.first_name || user.firstName || 'Customer';
    const displayName = (isAdmin && firstName === 'System') ? 'Admin' : firstName;
    const firstLetter = displayName.charAt(0).toUpperCase();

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
                <div className="mb-8 p-4 bg-blue-50 rounded-lg flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
                            {firstLetter}
                        </div>
                        <div>
                            <div className="font-bold text-blue-700">
                                Welcome, {displayName}!
                            </div>
                            <div className="text-xs text-gray-600">
                                {isAdmin ? 'System Admin' : 'Valued Customer'}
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

                <nav className="space-y-3 flex-1 flex flex-col">
                    {menuItems.map((item, idx) => {
                        const isActive = item.isActive !== undefined ? item.isActive : location.pathname === item.path;
                        return (
                            <button
                                key={idx}
                                onClick={() => {
                                    if (item.onClick) item.onClick();
                                    else navigate(item.path);
                                    if (setMobileOpen) setMobileOpen(false);
                                }}
                                className={`w-full flex items-center space-x-3 p-3 rounded-lg text-left cursor-pointer transition-colors duration-200 ${item.className ? item.className : `hover:bg-blue-50 ${isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`
                                    }`}
                            >
                                <span className={`${isActive ? 'text-blue-700' : item.className ? '' : 'text-gray-400'}`}>
                                    {item.icon}
                                </span>
                                <span className="font-medium">{item.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </aside>
        </>
    );
};

export default Sidebar;
