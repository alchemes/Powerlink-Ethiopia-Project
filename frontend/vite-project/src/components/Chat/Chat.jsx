import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';

export default function Chat({ conversationId, currentUser }) {
  const API_BASE = import.meta.env.VITE_API_URL || '';
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const messagesRef = useRef(null);

  useEffect(() => {
    if (!conversationId) return;

    let isMounted = true;

    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/chat/${conversationId}`);
        const data = await res.json();
        if (isMounted) setMessages(data || []);
        scrollToBottom();
      } catch (e) {
        console.error('Failed to load messages', e);
      }
    }

    load();

    // Subscribe to Supabase realtime INSERTs (keeps in sync if other clients insert directly)
    const channel = supabase
      .channel(`public:ChatMessage:conversation=${conversationId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ChatMessage', filter: `conversation_id=eq.${conversationId}` }, (payload) => {
        setMessages((prev) => [...prev, payload.new]);
        scrollToBottom();
      })
      .subscribe();

    // Also connect to server SSE for typing/read events and server-side broadcasts
    const es = new EventSource(`${API_BASE}/api/events/chat`);
    es.addEventListener('chat_message', (e) => {
      try {
        const data = JSON.parse(e.data);
        setMessages((prev) => (prev.some(m => m.id === data.id) ? prev : [...prev, data]));
        scrollToBottom();
      } catch (err) { console.error('sse chat_message parse', err); }
    });
    es.addEventListener('chat_typing', (e) => {
      try {
        const d = JSON.parse(e.data);
        if (d.conversation_id === conversationId && d.user_id !== currentUser?.id) {
          setTypingUsers((prev) => ({ ...prev, [d.user_id]: d.is_typing }));
        }
      } catch (err) { }
    });
    es.addEventListener('chat_read', (e) => {
      try {
        const d = JSON.parse(e.data);
        if (d.conversation_id === conversationId) {
          // mark messages as read locally
          setMessages((prev) => prev.map(m => d.message_ids && d.message_ids.includes(m.id) ? { ...m, read_at: new Date().toISOString() } : m));
        }
      } catch (err) { }
    });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
      try { es.close(); } catch (e) {}
    };
  }, [conversationId]);

  // typing users state
  const [typingUsers, setTypingUsers] = useState({});

  function scrollToBottom() {
    setTimeout(() => {
      messagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 100);
  }

  async function sendMessage(e) {
    e?.preventDefault();
    if (!text?.trim()) return;

    const payload = {
      conversation_id: conversationId,
      sender_id: currentUser?.id,
      sender_role: currentUser?.role,
      recipient_id: (conversationId && currentUser && String(conversationId) !== String(currentUser.id)) ? conversationId : null,
      message: text.trim(),
      message_type: 'text',
      attachments: null,
      metadata: null,
    };

    try {
      const res = await fetch(`${API_BASE}/api/chat/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        console.error('Send failed', err);
      } else {
        setText('');
      }
    } catch (err) {
      console.error('Send failed', err);
    }
  }

  // mark messages read when messages change / component mounts
  useEffect(() => {
    if (!conversationId || !currentUser?.id) return;
    async function markRead() {
      try {
        await fetch(`${API_BASE}/api/chat/${conversationId}/mark-read`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: currentUser.id })
        });
      } catch (e) { }
    }
    markRead();
  }, [conversationId, messages]);

  // typing indicator: notify server when user types
  const typingTimeout = useRef();
  function handleInputChange(e) {
    setText(e.target.value);
    if (!conversationId || !currentUser?.id) return;
    // send is_typing: true
    fetch(`${API_BASE}/api/chat/${conversationId}/typing`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: currentUser.id, is_typing: true }) });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      fetch(`${API_BASE}/api/chat/${conversationId}/typing`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: currentUser.id, is_typing: false }) });
    }, 2000);
  }

  return (
    <div className="chat-container" style={{display:'flex',flexDirection:'column',height:'100%'}}>
      <div className="messages" style={{flex:1,overflow:'auto',padding:8}}>
        {messages.map((m) => (
          <div key={m.id} style={{marginBottom:8}}>
            <div style={{fontSize:12,color:'#666'}}>{m.sender_role} • {new Date(m.created_at).toLocaleString()}</div>
            <div style={{padding:8,background: m.sender_id===currentUser?.id ? '#dcf8c6' : '#fff',borderRadius:6}}>{m.message}</div>
          </div>
        ))}
        <div ref={messagesRef} />
      </div>

      <form onSubmit={sendMessage} style={{display:'flex',gap:8,padding:8,borderTop:'1px solid #eee'}}>
        <input value={text} onChange={handleInputChange} placeholder="Type a message" style={{flex:1,padding:8}} />
        <button type="submit" style={{padding:'8px 12px'}}>Send</button>
      </form>
    </div>
  );
}
