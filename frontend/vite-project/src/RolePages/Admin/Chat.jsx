import React, { useState, useMemo } from 'react';
import { useOutletContext, useLocation } from 'react-router-dom';
import ChatComponent from '../../components/Chat/Chat';

const Chat = () => {
    const { darkMode } = useOutletContext() || {};
    const location = useLocation();
    const query = useMemo(() => new URLSearchParams(location.search), [location.search]);

    // Current user from localStorage (app stores user on login)
    const currentUser = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), []);

    // Allow selecting a conversation via ?cid=<conversation_id> or choose from contacts
    const initialCid = query.get('cid') || null;
    // Default to current user's id for supervisors/technicians so they see messages sent to them
    const defaultCid = initialCid || ((currentUser && (currentUser.role === 'supervisor' || currentUser.role === 'technician')) ? String(currentUser.id) : null);
    const [conversationId, setConversationId] = useState(defaultCid);

    const [contacts, setContacts] = useState([]);

    // load contacts from backend (technicians, supervisors, admins)
    React.useEffect(() => {
        async function loadContacts() {
            try {
                const API_BASE = import.meta.env.VITE_API_URL || '';
                const res = await fetch(`${API_BASE}/api/users/contacts?roles=technician,supervisor,admin`);
                const text = await res.text();
                try {
                    const json = JSON.parse(text);
                    if (json && json.users) {
                        setContacts(json.users.map(u => ({ id: u.id, name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username || u.email, status: u.is_active ? 'Online' : 'Offline', convoId: String(u.id) })));
                    }
                } catch (parseErr) {
                    console.error('Failed to parse contacts response, server returned non-JSON:', text.slice(0, 200));
                }
            } catch (e) {
                console.error('Failed to load contacts', e);
            }
        }
        loadContacts();
    }, []);

    return (
        <div className={`flex h-[calc(100vh-120px)] ${darkMode ? 'bg-[#1f2a40] border-gray-700' : 'bg-white border-gray-200'} rounded-2xl shadow-xl overflow-hidden border`}>
            <div className={`w-80 ${darkMode ? 'border-r border-gray-700 bg-[#141b2d]' : 'border-r border-gray-200 bg-gray-50'} flex flex-col`}>
                <div className={`p-4 ${darkMode ? 'border-b border-gray-700 bg-[#1f2a40]' : 'border-b border-gray-200 bg-white'}`}>
                    <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'} mb-4`}>Messages</h2>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {contacts.map(contact => (
                        <div key={contact.id} onClick={() => setConversationId(contact.convoId)} className={`p-4 flex items-center space-x-3 cursor-pointer transition-all duration-200 ${conversationId === contact.convoId ? (darkMode ? 'bg-cyan-400/15 border-l-4 border-cyan-400' : 'bg-blue-100 border-l-4 border-blue-500') : (darkMode ? 'hover:bg-[#1f2a40] border-l-4 border-transparent border-b border-gray-700' : 'hover:bg-gray-100 border-l-4 border-transparent border-b border-gray-200')}`}>
                            <div className="relative">
                                <div className={`w-12 h-12 rounded-full ${darkMode ? 'bg-gradient-to-br from-purple-500 to-cyan-500' : 'bg-gradient-to-br from-blue-500 to-blue-600'} flex items-center justify-center text-white font-bold`}>
                                    {contact.name.charAt(0)}
                                </div>
                                {contact.status === 'Online' && (
                                    <div className={`absolute bottom-0 right-0 w-3 h-3 bg-green-500 ${darkMode ? 'border-2 border-[#141b2d]' : 'border-2 border-gray-50'} rounded-full`}></div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline">
                                    <h3 className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'} truncate`}>{contact.name}</h3>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className={`flex-1 flex flex-col ${darkMode ? 'bg-[#1f2a40]' : 'bg-white'}`}>
                {/* If no conversation selected, show placeholder */}
                {!conversationId ? (
                    <div className="flex-1 flex items-center justify-center text-gray-500">Select a conversation to begin</div>
                ) : (
                    <ChatComponent conversationId={conversationId} currentUser={currentUser} />
                )}
            </div>

            {/* Removed <style jsx> because it's not supported in this setup; add global CSS if needed */}
        </div>
    );
};

export default Chat;
