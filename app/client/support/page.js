
"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "../../lib/supabase"; 

export default function ClientSupport() {
  const [supportChats, setSupportChats] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [clientInfo, setClientInfo] = useState({ name: "", email: "", phone: "" });
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchClientInfoAndChats();

    const chatSubscription = supabase.channel('custom-all-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries' }, () => {
        fetchClientInfoAndChats(); // Refresh messages on new insert/update
      }).subscribe();

    return () => { supabase.removeChannel(chatSubscription); };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [supportChats]);

  const fetchClientInfoAndChats = async () => {
    const clientId = localStorage.getItem("loggedInClientId");
    if (!clientId) return;

    const { data: currentClient } = await supabase.from("clients").select("*").eq("id", clientId).single();
    if (currentClient) {
      setClientInfo({ name: currentClient.company_name, email: currentClient.email, phone: currentClient.phone });
      
      const { data: chatHistory } = await supabase.from("enquiries")
        .select("*").eq("email", currentClient.email).order("created_at", { ascending: true });
      if (chatHistory) setSupportChats(chatHistory);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setIsSending(true);

    const { error } = await supabase.from("enquiries").insert([{
      name: clientInfo.name, phone: clientInfo.phone, email: clientInfo.email,
      message: chatInput, status: "New", is_read: false 
    }]);

    setIsSending(false);
    if (!error) setChatInput("");
    else alert("Failed to send message.");
  };

  return (
    <div className="animate-in fade-in duration-500 h-[calc(100vh-80px)]">
      <div className="flex flex-col h-full bg-white border border-gray-100 rounded-[2rem] shadow-sm overflow-hidden relative">
        <div className="p-5 border-b border-gray-100 bg-gray-50 flex items-center gap-4 z-10 shadow-sm">
           <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl shadow-md">🎧</div>
           <div><h3 className="font-bold text-gray-900 text-lg">H² Tech Support</h3><div className="flex items-center gap-1 mt-0.5"><span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span><p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Online</p></div></div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#f8fafc]">
           {supportChats.length === 0 && (
              <div className="text-center text-gray-400 mt-20 flex flex-col items-center"><span className="text-4xl mb-3">💬</span><p className="font-bold">No messages yet.</p></div>
           )}
           {supportChats.map((chat) => (
             <div key={chat.id} className="space-y-4">
               <div className="flex justify-end">
                  <div className="bg-blue-600 text-white p-4 px-5 rounded-2xl rounded-tr-none max-w-[80%] shadow-md">
                     <p className="text-sm leading-relaxed whitespace-pre-wrap">{chat.message}</p>
                     <div className="flex items-center justify-end gap-1.5 mt-2">
                       <p className="text-[9px] text-blue-200">{new Date(chat.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                       <span className="text-[12px] -mt-1 font-bold">{chat.is_read ? <span className="text-green-300">✓✓</span> : <span className="text-blue-200 opacity-80">✓</span>}</span>
                     </div>
                  </div>
               </div>
               {chat.admin_reply && (
                 <div className="flex justify-start">
                    <div className="flex items-end gap-2 max-w-[80%]">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex-shrink-0 flex items-center justify-center text-blue-600 font-bold text-[10px] shadow-sm">H²</div>
                      <div className="bg-white border border-gray-200 p-4 px-5 rounded-2xl rounded-tl-none shadow-sm">
                         <p className="text-[10px] text-blue-600 font-bold mb-1 tracking-wider uppercase">Team H²</p>
                         <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{chat.admin_reply}</p>
                      </div>
                    </div>
                 </div>
               )}
             </div>
           ))}
           <div ref={chatEndRef} className="pb-2" />
        </div>

        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-100 flex gap-3 z-10">
           <input type="text" placeholder="Type your message here..." className="flex-1 px-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm transition-all" value={chatInput} onChange={e => setChatInput(e.target.value)} disabled={isSending} />
           <button type="submit" disabled={isSending || !chatInput.trim()} className="bg-[#11CAA0] hover:bg-[#0ea885] text-white px-8 py-4 rounded-2xl font-bold shadow-md transition-all disabled:opacity-50">{isSending ? '...' : <>Send <span className="text-lg">➤</span></>}</button>
        </form>
      </div>
    </div>
  );
}