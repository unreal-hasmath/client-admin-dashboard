"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminEnquiries() {
  const [loading, setLoading] = useState(true);
  const [enquiries, setEnquiries] = useState([]);
  const [selectedClientKey, setSelectedClientKey] = useState(null); 
  const [replyText, setReplyText] = useState(""); 
  const [isReplying, setIsReplying] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchEnquiries();

    const adminChatSubscription = supabase
      .channel('admin-enquiries-channel')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'enquiries' },
        (payload) => {
          fetchEnquiries(); 
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(adminChatSubscription);
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedClientKey, enquiries]);

  const fetchEnquiries = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false });
      
    setEnquiries(data || []);
    setLoading(false);
  };

  const handleClientSelect = async (clientKey) => {
    setSelectedClientKey(clientKey);
    
    // Intha client oda unread messages eduthu 'is_read = true' aakurom (Double tick trigger)
    const unreadTickets = enquiries.filter(enq => (enq.email || enq.phone) === clientKey && !enq.is_read);
    
    if (unreadTickets.length > 0) {
      const unreadIds = unreadTickets.map(t => t.id);
      await supabase.from("enquiries").update({ is_read: true }).in("id", unreadIds);
      
      // 🔥 INSTANT BADGE UPDATE SIGNAL 🔥
      window.dispatchEvent(new Event('update-badge'));
      fetchEnquiries();
    }
  };

  const uniqueClients = [];
  const seenKeys = new Set();
  
  enquiries.forEach((enq) => {
    const key = enq.email || enq.phone; 
    if (key && !seenKeys.has(key)) {
      seenKeys.add(key);
      const hasUnread = enquiries.some(e => (e.email || e.phone) === key && !e.is_read); // Modified to check is_read
      uniqueClients.push({ ...enq, clientKey: key, hasUnread });
    }
  });

  const currentChat = selectedClientKey 
    ? enquiries.filter(enq => (enq.email || enq.phone) === selectedClientKey).reverse() 
    : [];

  const activeClientName = currentChat.length > 0 ? currentChat[currentChat.length - 1].name : "";

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedClientKey) return;
    setIsReplying(true);

    const latestTicket = enquiries.find(enq => (enq.email || enq.phone) === selectedClientKey);
    let updatedReply = replyText;
    if (latestTicket.admin_reply) {
      updatedReply = latestTicket.admin_reply + "\n\n" + replyText; 
    }

    const { error } = await supabase
      .from("enquiries")
      .update({ 
        admin_reply: updatedReply, 
        status: 'Resolved',
        is_read: true 
      })
      .eq("id", latestTicket.id);

    const otherNewTickets = enquiries.filter(enq => (enq.email || enq.phone) === selectedClientKey && enq.status === 'New' && enq.id !== latestTicket.id);
    for (const t of otherNewTickets) {
       await supabase.from("enquiries").update({ status: 'Resolved', is_read: true }).eq("id", t.id);
    }

    setIsReplying(false);
    if (!error) {
      setReplyText("");
      // 🔥 INSTANT BADGE UPDATE SIGNAL 🔥
      window.dispatchEvent(new Event('update-badge'));
      fetchEnquiries(); 
    } else alert("Error sending reply: " + error.message);
  };

  const markAsResolved = async () => {
    if (!selectedClientKey) return;
    setIsReplying(true);
    const unresolvedTickets = enquiries.filter(enq => (enq.email || enq.phone) === selectedClientKey && enq.status === 'New');
    
    for (const t of unresolvedTickets) {
      await supabase.from("enquiries").update({ status: 'Resolved', is_read: true }).eq("id", t.id);
    }
    
    setIsReplying(false);
    // 🔥 INSTANT BADGE UPDATE SIGNAL 🔥
    window.dispatchEvent(new Event('update-badge'));
    fetchEnquiries();
  };

  return (
    <main className="flex-1 flex flex-col h-screen overflow-hidden">
      <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-8 z-10 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">Support Inbox</h1>
          <p className="text-gray-500 text-[10px] uppercase tracking-widest mt-1 font-bold">Manage Client Tickets</p>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden bg-white m-6 rounded-3xl border border-gray-200 shadow-sm">
         
         <div className="w-1/3 border-r border-gray-100 flex flex-col bg-gray-50/30">
            <div className="p-5 border-b border-gray-100 bg-white flex justify-between items-center">
              <div>
                <h2 className="font-bold text-gray-900">Active Chats</h2>
                <p className="text-xs text-gray-500 mt-1">{uniqueClients.filter(c => c.hasUnread).length} unread conversations</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {loading ? (
                 <p className="text-center text-xs text-gray-400 mt-10">Loading inbox...</p>
              ) : uniqueClients.length === 0 ? (
                 <div className="text-center mt-10"><span className="text-3xl">📭</span><p className="text-xs text-gray-400 font-bold mt-2">Inbox is empty</p></div>
              ) : (
                uniqueClients.map((client) => {
                  const isSelected = selectedClientKey === client.clientKey;
                  return (
                    <button 
                      key={client.clientKey}
                      onClick={() => handleClientSelect(client.clientKey)}
                      className={`w-full text-left p-4 rounded-2xl transition-all border ${
                        isSelected ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-transparent hover:border-gray-200 hover:shadow-sm'
                      }`}
                    >
                       <div className="flex justify-between items-start mb-2">
                         <h3 className="font-bold text-gray-900 text-sm capitalize truncate pr-2">{client.name}</h3>
                         {client.hasUnread && (
                           <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-100 text-red-600 shrink-0 animate-pulse">New Msg</span>
                         )}
                       </div>
                       <p className={`text-xs truncate mb-2 ${client.hasUnread ? 'text-gray-800 font-bold' : 'text-gray-500'}`}>{client.message}</p>
                       <p className="text-[10px] font-mono text-gray-400">{new Date(client.created_at).toLocaleDateString('en-GB')}</p>
                    </button>
                  );
                })
              )}
            </div>
         </div>

         <div className="w-2/3 flex flex-col bg-[#f8fafc]">
            {selectedClientKey ? (
              <>
                <div className="p-5 bg-white border-b border-gray-100 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold uppercase">{activeClientName.charAt(0)}</div>
                    <div>
                      <h2 className="font-bold text-gray-900 capitalize">{activeClientName}</h2>
                      <p className="text-xs font-mono text-gray-500">{selectedClientKey}</p>
                    </div>
                  </div>
                  {currentChat.some(enq => enq.status === 'New') && (
                    <button onClick={markAsResolved} disabled={isReplying} className="text-xs font-bold text-gray-500 hover:text-green-600 hover:bg-green-50 px-4 py-2 rounded-xl transition-all border border-gray-200 disabled:opacity-50">✓ Mark Thread Resolved</button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {currentChat.map((chat) => (
                    <div key={chat.id} className="space-y-4">
                      
                      <div className="flex justify-start">
                        <div className="flex flex-col gap-1 max-w-[75%]">
                          <span className="text-[10px] font-bold text-gray-400 ml-1 uppercase">{chat.name}</span>
                          <div className="bg-white border border-gray-200 text-gray-800 p-4 px-5 rounded-2xl rounded-tl-none shadow-sm">
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{chat.message}</p>
                            <p className="text-[9px] text-gray-400 mt-2 text-right">{new Date(chat.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                          </div>
                        </div>
                      </div>

                      {chat.admin_reply && (
                        <div className="flex justify-end">
                          <div className="flex flex-col gap-1 max-w-[75%] items-end">
                            <span className="text-[10px] font-bold text-blue-500 mr-1 uppercase">H² Support (You)</span>
                            <div className="bg-blue-600 text-white p-4 px-5 rounded-2xl rounded-tr-none shadow-md">
                              <p className="text-sm leading-relaxed whitespace-pre-wrap">{chat.admin_reply}</p>
                              <div className="flex items-center justify-end gap-1 mt-2">
                                <span className="text-[10px]">✓✓</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <div className="p-4 bg-white border-t border-gray-100 shrink-0">
                  <div className="flex gap-3">
                    <textarea 
                      rows="2" placeholder="Type your reply to this conversation..." 
                      className="flex-1 px-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm resize-none transition-all"
                      value={replyText} onChange={(e) => setReplyText(e.target.value)}
                    />
                    <button onClick={handleSendReply} disabled={isReplying || !replyText.trim()} className="bg-blue-600 hover:bg-blue-700 text-white px-8 rounded-2xl font-bold shadow-md transition-all disabled:opacity-50 flex items-center gap-2">
                      {isReplying ? '...' : 'Send ➤'}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-gray-50/50">
                 <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-4xl mb-4 shadow-inner">🎧</div>
                 <h3 className="font-bold text-gray-900 text-lg">H² Helpdesk Inbox</h3>
                 <p className="text-sm mt-1">Select a client chat from the left panel to view and reply.</p>
              </div>
            )}
         </div>

      </div>
    </main>
  );
}