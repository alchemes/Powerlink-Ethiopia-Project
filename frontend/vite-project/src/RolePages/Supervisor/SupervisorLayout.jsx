import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import SupervisorSidebar from '../../Navbar/SupervisorSidebar';
import { Bell, Sun, Moon, Menu } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';

const SupervisorLayout = () => {
    const navigate = useNavigate();
    const getInitialDark = () => {
        try {
            const stored = localStorage.getItem('theme');
            if (stored) return stored === 'dark';
            return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        } catch (e) {
            return false;
        }
    };

    const [darkMode, setDarkMode] = useState(getInitialDark);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const notificationData = useNotifications();
    const { unreadCount } = notificationData;

    useEffect(() => {
        try {
            if (darkMode) document.documentElement.classList.add('dark');
            else document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', darkMode ? 'dark' : 'light');
        } catch (e) {}
    }, [darkMode]);

    return (
        <div className={`min-h-screen ${darkMode ? 'bg-[#141b2d]' : 'bg-gray-50'}`}>
            {/* Topbar */}
            <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-sm'} px-4 md:px-6 py-3 flex justify-between items-center border-b sticky top-0 z-10 gap-4`}>
                <button
                    onClick={() => setMobileMenuOpen(true)}
                    className={`md:hidden p-2 rounded-lg ${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition cursor-pointer`}
                >
                    <Menu size={24} />
                </button>
                
                <span className="md:hidden text-lg font-bold text-[#00B7B5] tracking-tight mr-auto pl-2">PowerLink</span>

                <div className="flex items-center gap-4 ml-auto">
                    <button
                        onClick={() => setDarkMode(v => !v)}
                        className={`${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition`}
                    >
                        {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                    <button
                        onClick={() => navigate('/supervisor/notifications')}
                        className={`${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition relative`}
                    >
                        <Bell size={20} />
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                                {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>
            </div>
            <div className="flex">
                <SupervisorSidebar mobileOpen={mobileMenuOpen} setMobileOpen={setMobileMenuOpen} />
                <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
                    <Outlet context={{ darkMode, ...notificationData }} />
                </main>
            </div>
        </div>
    );
};

export default SupervisorLayout;
