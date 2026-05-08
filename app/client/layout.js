"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase"; 

export default function ClientLayout({ children }) {
  const pathname = usePathname();
  
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isEditingMode, setIsEditingMode] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [clientData, setClientData] = useState({ 
    id: "", user_id: "", name: "Loading...", email: "", phone: "", password: "", avatar_url: "",
    address: "", city: "", state: "", pincode: "", gstin: "", website: ""
  });

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
    fetchClientDetails();
  }, []);

  const fetchClientDetails = async () => {
    const clientId = localStorage.getItem("loggedInClientId");
    if (!clientId) return;
    
    const { data } = await supabase.from("clients").select("*").eq("id", clientId).single();
    if (data) {
      setClientData({
        id: data.id,
        user_id: data.user_id || "N/A", 
        name: data.company_name || "",
        email: data.email || "",
        phone: data.phone || "",
        password: data.auto_password || "", 
        avatar_url: data.avatar_url || "",
        address: data.address || "",
        city: data.city || "",
        state: data.state || "",
        pincode: data.pincode || "",
        gstin: data.gstin || "",
        website: data.website || ""
      });
    }
  };

  const handleImageUpload = async (e) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return;
      setIsUploading(true);
      
      const file = e.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `client-${clientData.id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      await supabase.from("clients").update({ avatar_url: data.publicUrl }).eq("id", clientData.id);
      
      setClientData({ ...clientData, avatar_url: data.publicUrl });
      alert("Profile picture updated!");
    } catch (error) {
      alert("Error uploading image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("clients").update({
      company_name: clientData.name,
      phone: clientData.phone,
      email: clientData.email,
      address: clientData.address,
      city: clientData.city,
      state: clientData.state,
      pincode: clientData.pincode,
      gstin: clientData.gstin,
      website: clientData.website
    }).eq("id", clientData.id);

    if (error) {
      alert(error.message);
    } else {
      setIsEditingMode(false);
      setShowPassword(false);
      alert("Profile Saved Successfully! ✅");
    }
  };

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("loggedInClientId");
    window.location.href = "/login";
  };

  const isActive = (path) => pathname === path;

  return (
    // 🔥 Added print:block to ensure correct print layout 🔥
    <div suppressHydrationWarning className="min-h-screen bg-[#f1f5f9] dark:bg-[#0b1120] flex font-sans transition-colors duration-300 print:block print:bg-white">
      
      {/* SIDEBAR - 🔥 Added print:hidden here 🔥 */}
      <aside className="w-64 bg-white dark:bg-[#0f172a] border-r border-gray-100 dark:border-slate-800 flex flex-col sticky top-0 h-screen z-20 shrink-0 transition-colors print:hidden">
        <div className="h-20 flex items-center px-8 border-b border-gray-100 dark:border-slate-800">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center mr-3 shadow-md">
            <span className="text-white font-bold text-lg">H²</span>
          </div>
          <span className="font-bold text-gray-900 dark:text-white tracking-tight text-xl">Client Portal</span>
        </div>
        
        <nav className="flex-1 p-5 space-y-2">
          <Link href="/client/dashboard" className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all ${isActive('/client/dashboard') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span className="font-medium text-sm">Dashboard</span>
          </Link>

          <button 
            onClick={() => { setShowProfileMenu(true); setIsEditingMode(false); }} 
            className="w-full flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all text-left text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800"
          >
            <span className="font-medium text-sm">My Profile</span>
          </button>

          <Link href="/client/projects" className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all ${isActive('/client/projects') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span className="font-medium text-sm">Projects</span>
          </Link>
          <Link href="/client/payments" className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all ${isActive('/client/payments') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span className="font-medium text-sm">Payments</span>
          </Link>
          <Link href="/client/support" className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl transition-all ${isActive('/client/support') ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span className="font-medium text-sm">Support Chat</span>
          </Link>
        </nav>
      </aside>

      {/* 🔥 Added print layout overrides to main content area 🔥 */}
      <main className="flex-1 overflow-auto h-screen p-10 space-y-8 print:h-auto print:overflow-visible print:p-0 print:block print:w-full">
        {children}
      </main>

      {/* PROFILE MODAL */}
      {showProfileMenu && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-[#1e293b] rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-slate-700 flex flex-col max-h-[90vh]">
            
            <div className="relative h-32 bg-gradient-to-r from-blue-600 to-cyan-500 shrink-0">
               <button onClick={() => setShowProfileMenu(false)} className="absolute top-4 right-4 text-white/80 hover:text-white text-2xl leading-none">&times;</button>
               <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 z-10">
                  <div className="w-24 h-24 bg-white dark:bg-[#1e293b] rounded-full p-1.5 shadow-xl relative">
                     <div className="w-full h-full bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-full flex items-center justify-center text-white text-3xl font-bold cursor-pointer overflow-hidden group">
                        {clientData.avatar_url ? (
                           <img src={clientData.avatar_url} alt="Client" className="w-full h-full object-cover group-hover:blur-sm transition-all" />
                        ) : (
                           <span className="group-hover:blur-sm transition-all">{clientData.name.charAt(0).toUpperCase()}</span>
                        )}
                        <label className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer bg-black/40 text-white">
                           <span className="text-xl">{isUploading ? '⏳' : '📷'}</span>
                           <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                        </label>
                     </div>
                  </div>
               </div>
            </div>

            <div className="overflow-y-auto flex-1">
              {!isEditingMode ? (
                <>
                  <div className="pt-14 pb-6 px-8 text-center border-b border-gray-100 dark:border-slate-800">
                     <h2 className="text-xl font-bold text-gray-900 dark:text-white">{clientData.name}</h2>
                     <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-1">ID: {clientData.user_id}</p>
                  </div>

                  <div className="p-6 space-y-6">
                     
                     {/* Basic Info */}
                     <div className="space-y-3">
                        <h3 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest border-b border-gray-100 dark:border-slate-700/50 pb-2">Contact Details</h3>
                        <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                           <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Email</span>
                           <span className="text-xs font-bold text-gray-800 dark:text-slate-200">{clientData.email}</span>
                        </div>
                        <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                           <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Phone</span>
                           <span className="text-xs font-bold text-gray-800 dark:text-slate-200">{clientData.phone}</span>
                        </div>
                     </div>

                     {/* Location & Business Info */}
                     <div className="space-y-3">
                        <h3 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest border-b border-gray-100 dark:border-slate-700/50 pb-2">Business Information</h3>
                        {clientData.address && (
                          <div className="bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                             <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Address</span>
                             <span className="text-xs font-bold text-gray-800 dark:text-slate-200 block">{clientData.address}</span>
                             <span className="text-[10px] text-gray-500 block mt-1">{clientData.city}, {clientData.state} - {clientData.pincode}</span>
                          </div>
                        )}
                        <div className="flex gap-3">
                          <div className="flex-1 bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                             <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">GSTIN</span>
                             <span className="text-xs font-bold font-mono text-gray-800 dark:text-slate-200 block truncate">{clientData.gstin || "N/A"}</span>
                          </div>
                          <div className="flex-1 bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                             <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">Website</span>
                             <span className="text-xs font-bold text-blue-600 dark:text-cyan-400 block truncate">{clientData.website || "N/A"}</span>
                          </div>
                        </div>
                     </div>

                     {/* Security Info */}
                     <div className="space-y-3">
                        <h3 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest border-b border-gray-100 dark:border-slate-700/50 pb-2">Security</h3>
                        <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                           <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Password</span>
                           <div className="flex items-center gap-2">
                             <span className={`text-xs font-bold text-gray-800 dark:text-slate-200 ${!showPassword ? 'tracking-[0.2em]' : ''}`}>
                               {showPassword ? clientData.password : "••••••••"}
                             </span>
                             <button onClick={() => setShowPassword(!showPassword)} className="text-[12px]">{showPassword ? '🙈' : '👁️'}</button>
                           </div>
                        </div>
                     </div>

                  </div>

                  <div className="px-6 pb-6 space-y-3">
                     <button onClick={() => setIsEditingMode(true)} className="w-full py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold rounded-xl text-sm shadow-md transition-all">Edit Profile</button>
                     <div className="flex items-center justify-between p-4 border border-gray-100 dark:border-slate-700 rounded-xl cursor-pointer" onClick={toggleTheme}>
                       <div className="flex items-center gap-2">
                         <span className="text-lg">{isDarkMode ? '🌙' : '☀️'}</span>
                         <span className="text-sm font-bold text-gray-700 dark:text-slate-300">Dark Mode</span>
                       </div>
                       <button className={`w-12 h-6 rounded-full transition-all relative ${isDarkMode ? 'bg-blue-600' : 'bg-gray-300'}`}>
                         <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${isDarkMode ? 'left-7' : 'left-1'}`}></div>
                       </button>
                     </div>
                     <button onClick={handleLogout} className="w-full py-3.5 text-red-600 bg-red-50 dark:bg-red-500/10 font-bold rounded-xl text-sm transition-all">Log Out</button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleSaveProfile} className="pt-14 p-6 space-y-4">
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Security (Locked) */}
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 flex items-center gap-1">User ID <span title="Locked">🔒</span></label>
                         <input disabled value={clientData.user_id} className="w-full p-3 bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm text-gray-500 dark:text-slate-400 font-mono opacity-80 cursor-not-allowed select-none" />
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 flex items-center gap-1">Password <span title="Cannot be changed">🔒</span></label>
                         <div className="relative">
                            <input readOnly type={showPassword ? "text" : "password"} value={clientData.password} className="w-full p-3 pr-10 bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm text-gray-500 dark:text-slate-400 font-mono opacity-80 cursor-not-allowed select-none" />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-lg opacity-70 hover:opacity-100 transition-all text-gray-600 dark:text-slate-400">
                               {showPassword ? '🙈' : '👁️'}
                            </button>
                         </div>
                      </div>

                      {/* Contact Info */}
                      <div className="md:col-span-2 mt-2 border-t border-gray-100 dark:border-slate-700 pt-4">
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Company Name</label>
                        <input required value={clientData.name} onChange={(e)=>setClientData({...clientData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Email</label>
                         <input required type="email" value={clientData.email} onChange={(e)=>setClientData({...clientData, email: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Phone Number</label>
                         <input required type="tel" maxLength="10" minLength="10" pattern="\d{10}" value={clientData.phone} onChange={(e)=>setClientData({...clientData, phone: e.target.value.replace(/\D/g, '')})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white font-mono transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>

                      {/* Location Details */}
                      <div className="md:col-span-2 mt-2 border-t border-gray-100 dark:border-slate-700 pt-4">
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Address</label>
                        <textarea rows="2" value={clientData.address} onChange={(e)=>setClientData({...clientData, address: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white transition-all focus:ring-2 focus:ring-blue-500 resize-none" />
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">City</label>
                         <input type="text" value={clientData.city} onChange={(e)=>setClientData({...clientData, city: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">State</label>
                         <input type="text" value={clientData.state} onChange={(e)=>setClientData({...clientData, state: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Pincode</label>
                         <input type="text" maxLength="6" value={clientData.pincode} onChange={(e)=>setClientData({...clientData, pincode: e.target.value.replace(/\D/g, '')})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white font-mono transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>

                      {/* Business Details */}
                      <div>
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">GSTIN</label>
                         <input type="text" value={clientData.gstin} onChange={(e)=>setClientData({...clientData, gstin: e.target.value.toUpperCase()})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm dark:text-white font-mono transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div className="md:col-span-2">
                         <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Website</label>
                         <input type="url" value={clientData.website} onChange={(e)=>setClientData({...clientData, website: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none text-sm text-blue-600 dark:text-cyan-400 transition-all focus:ring-2 focus:ring-blue-500" />
                      </div>
                   </div>

                   <div className="flex gap-3 pt-4 mt-2 border-t border-gray-100 dark:border-slate-700">
                      <button type="button" onClick={() => setIsEditingMode(false)} className="flex-1 py-3.5 text-sm font-bold text-gray-500 border border-gray-200 dark:border-slate-700 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
                      <button type="submit" className="flex-1 py-3.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all">Save Changes</button>
                   </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}