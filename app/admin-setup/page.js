"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase"; 

export default function AdminSetup() {
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [isAdminExists, setIsAdminExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    checkAdminStatus();
  }, []);

  // Check panrom: Already oru admin irukkangala nu
  const checkAdminStatus = async () => {
    const { data, error } = await supabase.from("admins").select("id").limit(1);
    
    if (data && data.length > 0) {
      setIsAdminExists(true); // Oru admin irunthalum page lock aagidum!
    }
    setLoading(false);
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { data, error } = await supabase
      .from("admins")
      .insert([{ 
        name: formData.name, 
        email: formData.email, 
        password: formData.password 
      }]);

    if (error) {
      setMessage("Error creating admin: " + error.message);
      setLoading(false);
    } else {
      setMessage("Success! Admin account created. This page is now permanently locked.");
      setIsAdminExists(true); // Account create aanathum page lock aagidum
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center font-bold text-gray-500">Checking system status...</div>;
  }

  // 1. LOCKED STATE (Admin already created)
  if (isAdminExists) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="bg-white max-w-md w-full rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">🔒</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Setup Locked</h2>
          <p className="text-gray-500 text-sm">An admin account has already been created for this system. No further accounts can be registered here.</p>
        </div>
      </div>
    );
  }

  // 2. UNLOCKED STATE (First time setup)
  return (
    <div className="min-h-screen bg-[#005088] flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-2xl overflow-hidden">
        <div className="p-8 text-center border-b border-gray-100">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl font-bold">H²</div>
          <h2 className="text-2xl font-bold text-gray-900">Admin Initialization</h2>
          <p className="text-gray-500 text-sm mt-1">Create the master admin account.</p>
        </div>

        <div className="p-8">
          {message && <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">{message}</div>}
          
          <form onSubmit={handleCreateAdmin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
              <input required type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600" placeholder="e.g. Hasmath" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Admin Email</label>
              <input required type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600" placeholder="admin@h2tech.com" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Secure Password</label>
              <input required type="password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600" placeholder="••••••••" />
            </div>
            
            <button type="submit" disabled={loading} className="w-full bg-[#11CAA0] hover:bg-[#0ea885] text-white font-bold py-3.5 rounded-xl transition-all shadow-md mt-4">
              Create Master Account
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}