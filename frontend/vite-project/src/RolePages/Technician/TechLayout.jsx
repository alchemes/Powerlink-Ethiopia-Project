import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import TechnicianSidebar from '../../Navbar/TechnicianSidebar';
import { Bell, Settings, Sun, Moon, User, LogOut, Globe } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';

const TechLayout = () => {
    const [showSettings, setShowSettings] = useState(false);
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
    const [lang, setLang] = useState(localStorage.getItem('lang') || 'en');
    const navigate = useNavigate();
    
    const notificationData = useNotifications();
    const { unreadCount } = notificationData;

    useEffect(() => {
        const token = localStorage.getItem('token');
        const user = localStorage.getItem('user');
        if (!token || !user) {
            navigate('/login');
        }
    }, [navigate]);

    // Sync `dark` class on document root and persist choice
    useEffect(() => {
        try {
            if (darkMode) {
                document.documentElement.classList.add('dark');
                localStorage.setItem('theme', 'dark');
            } else {
                document.documentElement.classList.remove('dark');
                localStorage.setItem('theme', 'light');
            }
        } catch (e) {
            // ignore (e.g., during SSR or restricted env)
        }
    }, [darkMode]);

    const toggleTheme = () => setDarkMode((v) => !v);

    const toggleLang = () => {
        const next = lang === 'en' ? 'am' : 'en';
        setLang(next);
        localStorage.setItem('lang', next);
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <div className={`flex h-screen ${darkMode ? 'bg-[#141b2d] text-white' : 'bg-gray-50 text-gray-900'} overflow-hidden`}>
            <TechnicianSidebar />

            <div className="flex-1 overflow-y-auto">
                <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200 shadow-sm'} p-4 flex justify-between items-center border-b sticky top-0 z-10`}>
                    <div className="flex-1">
                        <input
                            type="text"
                            placeholder="Search..."
                            className={`${darkMode ? 'bg-[#141b2d] text-white' : 'bg-gray-100 text-gray-900'} px-4 py-2 rounded-lg w-64 focus:outline-none focus:ring-2 ${darkMode ? 'focus:ring-cyan-400' : 'focus:ring-blue-500'}`}
                        />
                    </div>
                    <div className="flex items-center gap-4">
                        <button onClick={toggleTheme} className={`${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition`}>
                            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                        <button 
                            onClick={() => navigate('/technician/notifications')}
                            className={`${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition relative`}
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </button>
                        <button onClick={toggleLang} className={`${darkMode ? 'text-gray-300 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition flex items-center space-x-2 px-2 py-1 rounded`}> 
                            <Globe size={16} />
                            <span className="text-sm">{lang === 'en' ? 'EN' : 'AM'}</span>
                        </button>
                        <button onClick={() => setShowSettings(!showSettings)} className={`${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition relative`}>
                            <Settings size={20} />
                        </button>
                        <button className={`${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'} transition`}>
                            <User size={20} />
                        </button>
                    </div>

                    {showSettings && (
                        <>
                            <div className="fixed inset-0 z-20" onClick={() => setShowSettings(false)}></div>
                            <div className={`${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} absolute right-4 top-16 rounded-xl shadow-xl border w-72 z-30`}>
                                <div className={`p-4 ${darkMode ? 'border-b border-gray-700' : 'border-b border-gray-200'}`}>
                                    <h3 className="text-lg font-bold">Settings</h3>
                                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>Manage your preferences</p>
                                </div>
                                <div className="p-2">
                                    <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-lg transition">
                                        <LogOut size={18} />
                                        <div className="text-left">
                                            <div className="font-medium">Logout</div>
                                            <div className="text-xs text-red-400/70">Sign out</div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="p-6">
                    <Outlet context={{ darkMode, ...notificationData }} />
                </div>
            </div>
        </div>
    );
};

export default TechLayout;
