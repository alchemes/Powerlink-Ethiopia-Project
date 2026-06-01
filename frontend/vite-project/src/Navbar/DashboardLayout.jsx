import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Menu, Bell, LogOut } from 'lucide-react';

const DashboardLayout = () => {
    const navigate = useNavigate();
    // These states might need to be context-based if they are used deep in subpages,
    // but for now we'll pass them down or keep them for the dashboard only.
    const [showOutageForm, setShowOutageForm] = useState(false);
    const [showMap, setShowMap] = useState(false);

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

    useEffect(() => {
        try {
            if (darkMode) document.documentElement.classList.add('dark');
            else document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', darkMode ? 'dark' : 'light');
        } catch (e) {}
    }, [darkMode]);

    // Provide a context or simplified way to trigger these from sub-pages if if needed
    // For now, let's keep it simple.

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Mobile Topbar */}
            <header className="md:hidden flex items-center justify-between p-4 bg-white border-b shadow-sm sticky top-0 z-30">
                <button 
                    onClick={() => setMobileMenuOpen(true)} 
                    className="p-2 rounded-lg text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                    <Menu size={24} />
                </button>
                <span className="text-xl font-bold text-[#00B7B5] tracking-tight">PowerLink</span>
                <div className="w-10" />
            </header>

            <div className="flex flex-1">
                <Sidebar
                    setShowOutageForm={setShowOutageForm}
                    setShowMap={setShowMap}
                    showOutageForm={showOutageForm}
                    showMap={showMap}
                    mobileOpen={mobileMenuOpen}
                    setMobileOpen={setMobileMenuOpen}
                />
                <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
                    {/* Pass the state to the Outlet if we are on the dashboard */}
                    <Outlet context={{ showOutageForm, setShowOutageForm, showMap, setShowMap }} />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
