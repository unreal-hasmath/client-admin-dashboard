"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase"; 

export default function AdminLayout({ children }) {
  const pathname = usePathname(); 
  const [unreadCount, setUnreadCount] = useState(0);
  
  const [adminData, setAdminData] = useState({ 
    id: "", name: "Loading...", email: "", phone: "", password: "", avatar_url: "" 
  });
  
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isEditingMode, setIsEditingMode] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  // 🔥 PUTHU STATE: Password kaata / maraikka 🔥
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }

    fetchUnreadCount();
    fetchAdminDetails();

    const globalSub = supabase
      .channel('global-badge')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'enquiries' }, () => {
        fetchUnreadCount();
      })
      .subscribe();

    window.addEventListener('update-badge', fetchUnreadCount);

    return () => {
      supabase.removeChannel(globalSub);
      window.removeEventListener('update-badge', fetchUnreadCount);
    };
  }, []);

  const fetchUnreadCount = async () => {
    const { data } = await supabase.from("enquiries").select("id").eq("is_read", false);
    setUnreadCount(data ? data.length : 0);
  };

  const fetchAdminDetails = async () => {
    const adminId = localStorage.getItem("loggedInAdminId");
    if (!adminId) return;
    
    const { data } = await supabase.from("admins").select("*").eq("id", adminId).single();
    if (data) {
      setAdminData({
        id: data.id,
        name: data.name || "",
        email: data.email || "",
        phone: data.phone || "",
        password: data.password || "",
        avatar_url: data.avatar_url || ""
      });
    }
  };

  const handleImageUpload = async (e) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return;
      setIsUploading(true);
      
      const file = e.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${adminData.id}-${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      await supabase.from("admins").update({ avatar_url: data.publicUrl }).eq("id", adminData.id);
      
      setAdminData({ ...adminData, avatar_url: data.publicUrl });
      alert("Profile picture updated!");
    } catch (error) {
      alert("Error uploading image. Check if 'avatars' bucket exists and is public.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("admins").update({
      name: adminData.name,
      phone: adminData.phone,
      email: adminData.email,
      password: adminData.password
    }).eq("id", adminData.id);

    if (error) {
      alert(error.message);
    } else {
      setIsEditingMode(false);
      setShowPassword(false); // Edit panni save pannathum password-ah thirumba hide panniduvom
      alert("Profile Details Saved Successfully! ✅");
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
    localStorage.removeItem("loggedInAdminId");
    window.location.href = "/login";
  };

  const isActive = (path) => pathname === path;

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b1120] flex font-sans transition-colors duration-300">
      
      {/* GLOBAL SIDEBAR */}
      <aside className="w-64 bg-white dark:bg-[#0f172a] border-r border-gray-100 dark:border-slate-800 hidden md:flex flex-col sticky top-0 h-screen z-20 transition-colors duration-300">
        <div className="h-20 flex items-center px-8 border-b border-gray-100 dark:border-slate-800">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3 shadow-sm">
            <span className="text-white font-bold text-sm">H²</span>
          </div>
          <span className="font-bold text-gray-900 dark:text-white tracking-tight">Admin Portal</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-1.5">
          <Link href="/admin" className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive('/admin') ? 'bg-gray-900 dark:bg-blue-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span>📊</span> Dashboard
          </Link>
          <Link href="/admin/clients" className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive('/admin/clients') ? 'bg-gray-900 dark:bg-blue-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span>🏢</span> Clients
          </Link>
          <Link href="/admin/projects" className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive('/admin/projects') ? 'bg-gray-900 dark:bg-blue-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span>📂</span> Projects
          </Link>
          <Link href="/admin/payments" className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive('/admin/payments') ? 'bg-gray-900 dark:bg-blue-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <span>💳</span> Payments
          </Link>
          <Link href="/admin/enquiries" className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all font-medium text-sm ${isActive('/admin/enquiries') ? 'bg-gray-900 dark:bg-blue-600 text-white shadow-sm' : 'text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'}`}>
            <div className="flex items-center gap-3"><span>🎧</span> Helpdesk</div>
            {unreadCount > 0 && <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse shadow-sm">{unreadCount}</span>}
          </Link>
        </nav>

        {/* BOTTOM PROFILE BUTTON */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-800">
          <button 
            onClick={() => { 
              setShowProfileMenu(true); 
              setIsEditingMode(false); 
              setShowPassword(false); // Modal open aagum pothu hide aagi irukkanum
            }} 
            className="flex items-center gap-3 w-full p-2 hover:bg-gray-50 dark:hover:bg-slate-800 rounded-xl transition-all text-left"
          >
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-full flex items-center justify-center text-white font-bold shadow-sm shrink-0 overflow-hidden">
               {adminData.avatar_url ? (
                 <img src={adminData.avatar_url} alt="Profile" className="w-full h-full object-cover" />
               ) : (
                 adminData.name.charAt(0).toUpperCase()
               )}
            </div>
            <div className="flex-1 overflow-hidden">
               <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{adminData.name}</p>
               <p className="text-[10px] text-gray-500 dark:text-slate-400 uppercase tracking-widest truncate">Super Admin</p>
            </div>
            <div className="text-gray-400 text-xs">⋮</div>
          </button>
        </div>
      </aside>

      {children}

      {/* INSTA-STYLE PROFILE MODAL */}
      {showProfileMenu && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1e293b] rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-slate-700">
            
            <div className="relative h-32 bg-gradient-to-r from-blue-600 to-cyan-500">
               <button onClick={() => setShowProfileMenu(false)} className="absolute top-4 right-4 text-white/80 hover:text-white text-2xl leading-none">&times;</button>
               
               <div className="absolute -bottom-10 left-1/2 -translate-x-1/2">
                  <div className="w-24 h-24 bg-white dark:bg-[#1e293b] rounded-full p-1.5 shadow-xl relative">
                     <div className="w-full h-full bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-full flex items-center justify-center text-white text-3xl font-bold cursor-pointer overflow-hidden group">
                        {adminData.avatar_url ? (
                           <img src={adminData.avatar_url} alt="Admin" className="w-full h-full object-cover group-hover:blur-sm transition-all" />
                        ) : (
                           <span className="group-hover:blur-sm transition-all">{adminData.name.charAt(0).toUpperCase()}</span>
                        )}
                        <label className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all cursor-pointer bg-black/40 text-white">
                           <span className="text-xl">{isUploading ? '⏳' : '📷'}</span>
                           <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={isUploading} />
                        </label>
                     </div>
                  </div>
               </div>
            </div>

            {!isEditingMode ? (
              // 👁️ VIEW MODE 👁️
              <>
                <div className="pt-14 pb-6 px-8 text-center border-b border-gray-100 dark:border-slate-800">
                   <h2 className="text-xl font-bold text-gray-900 dark:text-white">{adminData.name}</h2>
                   {/* ID KATTAPADUTHU */}
                   <p className="text-xs text-gray-500 dark:text-slate-400 font-mono mt-1">ID: #{adminData.id.substring(0, 8).toUpperCase()}</p>
                </div>

                <div className="p-6 space-y-3">
                   {/* EMAIL KATTAPADUTHU */}
                   <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Email</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-200">{adminData.email || "Not Set"}</span>
                   </div>
                   
                   <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Phone</span>
                      <span className="text-xs font-bold text-gray-800 dark:text-slate-200">{adminData.phone || "Not Set"}</span>
                   </div>
                   
                   {/* 🔥 EYE ICON TOGGLE FOR PASSWORD 🔥 */}
                   <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-800/50 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Password</span>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold text-gray-800 dark:text-slate-200 ${!showPassword && adminData.password ? 'tracking-[0.2em]' : ''}`}>
                          {adminData.password ? (showPassword ? adminData.password : "••••••••") : "Not Set"}
                        </span>
                        {adminData.password && (
                          <button onClick={() => setShowPassword(!showPassword)} className="text-[12px] cursor-pointer hover:scale-110 transition-transform">
                            {showPassword ? '🙈' : '👁️'}
                          </button>
                        )}
                      </div>
                   </div>
                </div>

                <div className="px-6 pb-6 space-y-3">
                   <button onClick={() => setIsEditingMode(true)} className="w-full py-3.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 font-bold rounded-xl text-sm transition-all shadow-md">
                     Edit Personal Info
                   </button>

                   <div className="flex items-center justify-between p-4 border border-gray-100 dark:border-slate-700 rounded-xl cursor-pointer" onClick={toggleTheme}>
                     <div className="flex items-center gap-2">
                       <span className="text-lg">{isDarkMode ? '🌙' : '☀️'}</span>
                       <span className="text-sm font-bold text-gray-700 dark:text-slate-300">Dark Mode</span>
                     </div>
                     <button className={`w-12 h-6 rounded-full transition-all relative ${isDarkMode ? 'bg-blue-600' : 'bg-gray-300'}`}>
                       <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${isDarkMode ? 'left-7' : 'left-1'}`}></div>
                     </button>
                   </div>

                   <button onClick={handleLogout} className="w-full py-3.5 text-red-600 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 font-bold rounded-xl text-sm transition-all">
                     Log Out Account
                   </button>
                </div>
              </>
            ) : (
              // ✏️ EDIT MODE ✏️
              <form onSubmit={handleSaveProfile} className="pt-14 p-6 space-y-4">
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1 block">Full Name</label>
                    <input required value={adminData.name} onChange={(e)=>setAdminData({...adminData, name: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white" />
                 </div>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1 block">Email</label>
                    <input required type="email" value={adminData.email} onChange={(e)=>setAdminData({...adminData, email: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white" />
                 </div>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1 block">Phone Number</label>
                    <input required value={adminData.phone} onChange={(e)=>setAdminData({...adminData, phone: e.target.value})} className="w-full p-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white" />
                 </div>
                 
                 {/* 🔥 EDIT MODE LA PASSWORD SHOW/HIDE 🔥 */}
                 <div className="relative">
                    <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-1 block">Password</label>
                    <input 
                      required 
                      type={showPassword ? "text" : "password"} 
                      value={adminData.password} 
                      onChange={(e)=>setAdminData({...adminData, password: e.target.value})} 
                      className="w-full p-3 pr-10 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white font-mono" 
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)} 
                      className="absolute right-3 top-[26px] text-[16px] text-gray-400 hover:text-blue-500 focus:outline-none"
                    >
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                 </div>
                 
                 <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => setIsEditingMode(false)} className="flex-1 py-3 text-sm font-bold text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-slate-700 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-all">Back</button>
                    <button type="submit" className="flex-1 py-3 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all">Save Changes</button>
                 </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}