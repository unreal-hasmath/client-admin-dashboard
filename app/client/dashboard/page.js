"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase"; 

export default function ClientDashboard() {
  const [loading, setLoading] = useState(true);
  const [isAdminMode, setIsAdminMode] = useState(false); 
  const [clientInfo, setClientInfo] = useState({ name: "", since: "", mobile: "", email: "" });
  const [stats, setStats] = useState({ projects: 0, quotation: 0, paid: 0, pending: 0, dueDate: "28/5/2026" });

  useEffect(() => {
    fetchRealData();
  }, []);

  const fetchRealData = async () => {
    const searchParams = new URLSearchParams(window.location.search);
    const viewId = searchParams.get("view_id");
    const loggedInClientId = localStorage.getItem("loggedInClientId");
    const loggedInAdminId = localStorage.getItem("loggedInAdminId");

    let targetClientId = viewId && loggedInAdminId ? viewId : loggedInClientId;
    if (!targetClientId) {
      window.location.href = "/login";
      return;
    }

    if (viewId && loggedInAdminId) setIsAdminMode(true);

    const { data: currentClient } = await supabase.from("clients").select("*").eq("id", targetClientId).single();

    if (currentClient) {
      const date = new Date(currentClient.created_at);
      setClientInfo({
        name: currentClient.company_name, mobile: currentClient.phone,
        email: currentClient.email, since: `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`
      });

      const { data: projects } = await supabase.from("projects").select("budget").eq("client_id", targetClientId);
      const { data: payments } = await supabase.from("payments").select("amount").eq("client_id", targetClientId);

      if (projects) {
        const totalBudget = projects.reduce((sum, p) => sum + Number(p.budget || 0), 0);
        const totalPaid = payments ? payments.reduce((sum, p) => sum + Number(p.amount || 0), 0) : 0;
        setStats({ projects: projects.length, quotation: totalBudget, paid: totalPaid, pending: totalBudget - totalPaid, dueDate: "28/5/2026" });
      }
    }
    setLoading(false);
  };

  const ProgressBar = ({ value, max, color }) => {
    const percentage = Math.min((value / (max > 0 ? max : 1)) * 100, 100);
    return (
      <div className="w-full bg-gray-100 rounded-full h-1.5 mt-3 overflow-hidden">
        <div className={`${color} h-full rounded-full transition-all duration-700`} style={{ width: `${percentage}%` }} />
      </div>
    );
  };

  if (loading) return <div className="h-full flex items-center justify-center font-bold text-gray-400">Loading Dashboard...</div>;

  return (
    <div className="animate-in fade-in duration-500 space-y-8">
      
      <header className="flex justify-between items-center bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mb-6">
        <div>
          <div className="flex items-center gap-3">
             <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Project Overview</h1>
             {isAdminMode && <span className="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-1 rounded border border-orange-200">ADMIN VIEWING</span>}
          </div>
          <p className="text-sm text-gray-500 mt-1 uppercase font-semibold">{clientInfo.name ? `${clientInfo.name} Dashboard` : "Loading..."}</p>
        </div>
        {isAdminMode && <button onClick={() => window.close()} className="text-xs font-bold text-gray-400 hover:text-red-500 transition-all border border-gray-200 px-4 py-2 rounded-xl bg-gray-50">Close Preview</button>}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-7 rounded-2xl border border-gray-100 shadow-sm"><div className="text-xs font-bold text-gray-400 uppercase mb-2">Projects</div><p className="text-4xl font-bold text-gray-900">{stats.projects}</p><ProgressBar value={stats.projects} max={stats.projects || 1} color="bg-blue-500" /></div>
        <div className="bg-white p-7 rounded-2xl border border-gray-100 shadow-sm"><div className="text-xs font-bold text-gray-400 uppercase mb-2">Quotation</div><p className="text-3xl font-mono font-bold text-gray-900">₹ {stats.quotation.toLocaleString('en-IN')}</p><ProgressBar value={stats.quotation} max={stats.quotation} color="bg-gray-800" /></div>
        <div className="bg-white p-7 rounded-2xl border border-gray-100 shadow-sm"><div className="text-xs font-bold text-gray-400 uppercase mb-2">Total Paid</div><p className="text-3xl font-mono font-bold text-green-600">₹ {stats.paid.toLocaleString('en-IN')}</p><ProgressBar value={stats.paid} max={stats.quotation} color="bg-green-500" /></div>
        <div className="bg-white p-7 rounded-2xl border border-gray-100 shadow-sm"><div className="text-xs font-bold text-gray-400 uppercase mb-2">Total Pending</div><p className="text-3xl font-mono font-bold text-orange-600">₹ {stats.pending.toLocaleString('en-IN')}</p><ProgressBar value={stats.pending} max={stats.quotation} color="bg-orange-500" /></div>
      </div>

      <div className="bg-white border border-gray-100 rounded-3xl shadow-sm p-8">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6 font-mono">Business Profile</h2>
        <div className="grid grid-cols-2 gap-6">
          <div><p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Company</p><p className="font-bold text-gray-800 capitalize">{clientInfo.name}</p></div>
          <div><p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Mobile</p><p className="font-mono text-gray-800">{clientInfo.mobile}</p></div>
        </div>
      </div>

    </div>
  );
}