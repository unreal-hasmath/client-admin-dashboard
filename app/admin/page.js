"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase"; 

export default function AdminDashboard() {
  const [showModal, setShowModal] = useState(false);
  const [clientsList, setClientsList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Verum Name mattum pothum Dashboard welcome message-kaga
  const [adminName, setAdminName] = useState("Admin");

  const [stats, setStats] = useState({
    totalCompanies: 0,
    activeProjects: 0,
    totalRevenue: 0
  });
  
  // 🔥 UPDATE: Added extra fields for Address, Location, Pincode, GSTIN, Website 🔥
  const [formData, setFormData] = useState({
    companyName: "", contactPerson: "", email: "", phone: "",
    website: "", serviceRequired: "Web Development",
    address: "", city: "", state: "", pincode: "", gstin: ""
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    const adminId = localStorage.getItem("loggedInAdminId");
    if (!adminId) {
      window.location.href = "/login";
      return;
    }

    const { data: adminInfo } = await supabase.from("admins").select("name").eq("id", adminId).single();
    if (adminInfo) setAdminName(adminInfo.name);

    const { data: clientsData } = await supabase.from("clients").select("*").order("created_at", { ascending: false });
    
    if (clientsData) {
      setClientsList(clientsData.slice(0, 5));
      setStats(prev => ({ ...prev, totalCompanies: clientsData.length }));
    }

    const { data: projectsData } = await supabase.from("projects").select("budget, status");
    if (projectsData) {
      const activeProjCount = projectsData.filter(p => p.status !== "Completed").length;
      const totalRev = projectsData.reduce((sum, p) => sum + Number(p.budget || 0), 0);
      setStats(prev => ({ ...prev, activeProjects: activeProjCount, totalRevenue: totalRev }));
    }

    setLoading(false);
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    const compPrefix = formData.companyName.replace(/\s/g, '').substring(0, 4).toUpperCase();
    const generatedUserId = `${compPrefix}${Math.floor(1000 + Math.random() * 9000)}`;
    const generatedPassword = `${compPrefix}@${Math.random().toString(36).slice(-4)}`;

    // 🔥 UPDATE: Insert logic updated with new fields 🔥
    const { data, error } = await supabase
      .from("clients")
      .insert([{
        company_name: formData.companyName, 
        contact_person: formData.contactPerson,
        email: formData.email, 
        phone: formData.phone, 
        service_required: formData.serviceRequired,
        website: formData.website,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        gstin: formData.gstin,
        user_id: generatedUserId, 
        auto_password: generatedPassword, 
        status: "Active"
      }]).select();

    if (error) alert(error.message);
    else {
      setClientsList([data[0], ...clientsList].slice(0, 5));
      setStats(prev => ({ ...prev, totalCompanies: prev.totalCompanies + 1 }));
      setShowModal(false);
      // Reset form
      setFormData({
        companyName: "", contactPerson: "", email: "", phone: "",
        website: "", serviceRequired: "Web Development",
        address: "", city: "", state: "", pincode: "", gstin: ""
      });
      alert(`Client Onboarded Successfully! 🎉\n\nGenerated ID: ${generatedUserId}\nPassword: ${generatedPassword}`);
    }
  };

  return (
    <main className="flex-1 flex flex-col h-screen overflow-hidden dark:bg-[#0b1120] transition-colors duration-300">
      
      {/* HEADER */}
      <header className="h-20 bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 flex items-center justify-between px-8 sticky top-0 z-10 shrink-0">
        <h1 className="text-xl font-bold text-gray-800 dark:text-white tracking-tight">
          Welcome back, <span className="text-blue-600 dark:text-cyan-400 capitalize">{adminName}</span> 👋
        </h1>
        <button onClick={() => setShowModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md">
          + Add New Client
        </button>
      </header>

      {/* CONTENT AREA */}
      <div className="flex-1 overflow-auto p-8 bg-[#f8fafc] dark:bg-[#0b1120]">
        
        {/* STATS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-800 p-7 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm transition-all">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400 text-xl mb-4">🏢</div>
            <h3 className="text-gray-400 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Total Companies</h3>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.totalCompanies}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-7 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm transition-all">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-500/10 flex items-center justify-center text-purple-600 dark:text-purple-400 text-xl mb-4">📂</div>
            <h3 className="text-gray-400 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Active Projects</h3>
            <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.activeProjects}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-7 rounded-3xl border border-gray-100 dark:border-slate-700 shadow-sm transition-all">
            <div className="w-12 h-12 rounded-2xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center text-green-600 dark:text-green-400 text-xl mb-4">💳</div>
            <h3 className="text-gray-400 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-1">Total Revenue</h3>
            <p className="text-3xl font-bold text-gray-900 dark:text-white font-mono tracking-tighter">₹ {stats.totalRevenue.toLocaleString('en-IN')}</p>
          </div>
        </div>

        {/* RECENT CLIENTS SECTION */}
        <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-[2rem] shadow-sm p-8 h-fit">
          <div className="flex justify-between items-center mb-6">
             <h2 className="text-lg font-bold text-gray-900 dark:text-white">Recent Onboarding</h2>
             <Link href="/admin/clients" className="text-xs font-bold text-blue-600 dark:text-cyan-400 hover:underline">View All Clients →</Link>
          </div>
          <div className="overflow-x-auto text-sm">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-700 text-[10px] text-gray-400 dark:text-slate-500 uppercase font-bold tracking-widest">
                  <th className="pb-4 px-2">Company</th>
                  <th className="pb-4 px-2">Service</th>
                  <th className="pb-4 px-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {clientsList.map((client) => (
                  <tr key={client.id} className="border-b border-gray-50 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="py-5 px-2 font-bold text-gray-900 dark:text-white">{client.company_name}</td>
                    <td className="py-5 px-2 text-gray-600 dark:text-slate-300 text-xs font-medium uppercase">{client.service_required}</td>
                    <td className="py-5 px-2 text-right">
                      <span className="px-3 py-1 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 text-[9px] font-bold uppercase border border-green-100 dark:border-green-500/20">Active</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* 🔥 ADVANCED ADD CLIENT MODAL 🔥 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in duration-200">
            <div className="p-8 border-b border-gray-100 dark:border-slate-700 flex justify-between items-center bg-gray-50/50 dark:bg-slate-900/50 shrink-0">
              <h2 className="font-bold text-gray-900 dark:text-white text-xl">New Client Onboarding</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-red-500 text-2xl leading-none">&times;</button>
            </div>
            
            <div className="p-8 overflow-y-auto">
              <form onSubmit={handleAddClient} className="space-y-6">
                 
                 {/* 1. BASIC DETAILS */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Company Name *</label>
                      <input required placeholder="e.g. Linga Solutions" className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-medium dark:text-white" onChange={(e)=>setFormData({...formData, companyName: e.target.value})} />
                   </div>
                   <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Contact Person *</label>
                      <input required placeholder="Full Name" className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-medium dark:text-white" onChange={(e)=>setFormData({...formData, contactPerson: e.target.value})} />
                   </div>
                   <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Official Email *</label>
                      <input required type="email" placeholder="official@client.com" className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white" onChange={(e)=>setFormData({...formData, email: e.target.value})} />
                   </div>
                   <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Mobile Number *</label>
                      <input required type="tel" maxLength="10" placeholder="10 Digit Number" className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-mono dark:text-white" onChange={(e)=>setFormData({...formData, phone: e.target.value.replace(/\D/g, '')})} />
                   </div>
                   <div className="col-span-1 md:col-span-2">
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Project Category *</label>
                      <select required className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-medium dark:text-white" onChange={(e)=>setFormData({...formData, serviceRequired: e.target.value})}>
                        <option value="Web Development">Web Development</option>
                        <option value="Mobile App Development">Mobile App Development</option>
                        <option value="UI/UX Design">UI/UX Design</option>
                        <option value="SEO & Marketing">SEO & Digital Marketing</option>
                        <option value="Maintenance">Server & Maintenance</option>
                      </select>
                   </div>
                 </div>

                 <hr className="border-gray-100 dark:border-slate-700 my-4" />

                 {/* 2. LOCATION DETAILS */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="col-span-1 md:col-span-2">
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Registered Address</label>
                      <textarea rows="2" placeholder="Full company address..." value={formData.address} onChange={(e)=>setFormData({...formData, address: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white resize-none" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">City / Location</label>
                      <input type="text" placeholder="e.g. Chennai" value={formData.city} onChange={(e)=>setFormData({...formData, city: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">State</label>
                      <input type="text" placeholder="e.g. Tamil Nadu" value={formData.state} onChange={(e)=>setFormData({...formData, state: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm dark:text-white" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Pincode</label>
                      <input type="text" maxLength="6" placeholder="e.g. 600001" value={formData.pincode} onChange={(e)=>setFormData({...formData, pincode: e.target.value.replace(/\D/g, '')})} className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-mono dark:text-white" />
                    </div>
                 </div>

                 <hr className="border-gray-100 dark:border-slate-700 my-4" />

                 {/* 3. BUSINESS DETAILS */}
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">GSTIN Number</label>
                      <input type="text" placeholder="e.g. 33AABCU..." value={formData.gstin} onChange={(e)=>setFormData({...formData, gstin: e.target.value.toUpperCase()})} className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-mono dark:text-white" />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase mb-2 block ml-1 tracking-widest">Website</label>
                      <input type="url" placeholder="https://www..." value={formData.website} onChange={(e)=>setFormData({...formData, website: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-600 text-sm text-blue-600 dark:text-blue-400" />
                    </div>
                 </div>
                 
                 <div className="flex gap-4 pt-4 mt-2">
                    <button type="button" onClick={()=>setShowModal(false)} className="flex-1 py-4 text-sm font-bold text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-700/50 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-2xl transition-all">Cancel</button>
                    <button type="submit" className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-blue-700 transition-all text-sm">Onboard Client</button>
                 </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}