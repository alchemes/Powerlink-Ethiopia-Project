import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import SupervisorSidebar from '../../Navbar/SupervisorSidebar';

const SupervisorLayout = () => {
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

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="flex">
                <SupervisorSidebar />
                <main className="flex-1 p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default SupervisorLayout;
