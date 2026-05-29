import { useState, useEffect } from 'react';
import axios from 'axios';
import { API_ENDPOINTS } from '../config/api';
import API_BASE_URL from '../config/api';

export const useNotifications = () => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userId = user.id || user.userID;
    const role = user.role;

    useEffect(() => {
        if (!userId) return;

        const fetchNotifications = async () => {
            try {
                // Fetch personal notifications
                const notifRes = await axios.get(`${API_BASE_URL}/api/notifications/${userId}`);
                const personalNotifs = notifRes.data.notifications || [];

                // Fetch global announcements
                const annRes = await axios.get(API_ENDPOINTS.announcements.base);
                const globalAnnouncements = (annRes.data.announcement1 || []).map(a => ({
                    id: `ann-${a.id}`,
                    type: a.type || 'info',
                    title: a.title,
                    message: a.content,
                    created_at: a.created_at,
                    is_read: true, // we don't track read status for global announcements
                    is_global: true
                }));

                const combined = [...personalNotifs, ...globalAnnouncements].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                
                setNotifications(combined);
                setUnreadCount(combined.filter(n => !n.is_read).length);
            } catch (err) {
                console.error("Failed to fetch notifications:", err);
            }
        };

        fetchNotifications();

        // Connect to SSE
        const eventSource = new EventSource(`${API_BASE_URL}/api/events/notifications?userId=${userId}&role=${role}`);
        
        eventSource.addEventListener('notification', (e) => {
            try {
                const data = JSON.parse(e.data);
                const newNotif = {
                    id: data.id || `live-${Date.now()}`,
                    type: data.type || 'info',
                    title: data.title,
                    message: data.message,
                    created_at: data.time || new Date().toISOString(),
                    is_read: false
                };
                setNotifications(prev => [newNotif, ...prev]);
                setUnreadCount(prev => prev + 1);
                
                // Show browser notification if permitted
                if (Notification.permission === 'granted') {
                    new Notification(data.title, { body: data.message });
                }
            } catch (err) {}
        });

        return () => {
            eventSource.close();
        };
    }, [userId, role]);

    const markAsRead = async (id) => {
        if (String(id).startsWith('ann-')) return; // skip global announcements
        try {
            await axios.put(`${API_BASE_URL}/api/notifications/${id}/read`);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error("Failed to mark as read:", err);
        }
    };

    const deleteNotification = async (id) => {
        if (String(id).startsWith('ann-')) {
            setNotifications(prev => prev.filter(n => n.id !== id));
            return;
        }
        try {
            await axios.delete(`${API_BASE_URL}/api/notifications/${id}`);
            const deletedIsUnread = notifications.find(n => n.id === id && !n.is_read);
            setNotifications(prev => prev.filter(n => n.id !== id));
            if (deletedIsUnread) setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err) {
            console.error("Failed to delete notification:", err);
        }
    };

    const clearAll = async () => {
        try {
            await axios.delete(`${API_BASE_URL}/api/notifications/clear/${userId}`);
            setNotifications(prev => prev.filter(n => n.is_global));
            setUnreadCount(0);
        } catch (err) {
            console.error("Failed to clear notifications:", err);
        }
    };

    // Request notification permission
    useEffect(() => {
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }, []);

    return { notifications, unreadCount, markAsRead, deleteNotification, clearAll };
};
