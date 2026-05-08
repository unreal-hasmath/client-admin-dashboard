"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase"; // Correct path to supabase

export default function SmartLogin() {
  const [identifier, setIdentifier] = useState(""); // Email OR User ID
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      // LOGIC 1: Email format-la iruntha, ADMIN nu nenaichu admin table-la thedurom
      if (identifier.includes("@")) {
        const { data: adminData } = await supabase
          .from("admins")
          .select("*")
          .eq("email", identifier)
          .eq("password", password)
          .single();

        if (adminData) {
          localStorage.setItem("loggedInAdminId", adminData.id);
          router.push("/admin"); // Admin Dashboard-kku anuppu
          return;
        }
      } 
      
      // LOGIC 2: Email format illana, athu CLIENT ID nu nenaichu clients table-la thedurom
      else {
        const { data: clientData } = await supabase
          .from("clients")
          .select("*")
          .eq("user_id", identifier) // e.g., LING3507
          .eq("auto_password", password)
          .single();

        if (clientData) {
          localStorage.setItem("loggedInClientId", clientData.id);
          router.push("/client/dashboard"); // Client Dashboard-kku anuppu
          return;
        }
      }

      // Rendu layum match aagalana error tharom
      setErrorMsg("Invalid ID/Email or Password. Please check again.");
    } catch (error) {
      setErrorMsg("An error occurred during login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 font-sans">
      <div className="bg-white max-w-md w-full rounded-3xl shadow-xl overflow-hidden border border-gray-100">
        
        {/* PREMIUM HEADER */}
        <div className="bg-[#005088] p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-blue-500/20 to-transparent"></div>
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg relative z-10">
            <span className="text-[#005088] font-bold text-2xl">H²</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight relative z-10">Welcome Back</h2>
          <p className="text-blue-100 text-sm mt-1 relative z-10">Secure login for Admins & Clients</p>
        </div>

        <div className="p-8">
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 text-center font-medium border border-red-100 flex items-center justify-center gap-2">
              <span>⚠️</span> {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email / User ID</label>
              <input 
                required 
                type="text" 
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@h2tech.com or LING3507" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#11CAA0] focus:bg-white outline-none transition-all text-gray-800"
              />
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input 
                required 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#11CAA0] focus:bg-white outline-none transition-all text-gray-800"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#11CAA0] text-white font-bold py-3.5 rounded-xl hover:bg-[#0ea885] transition-all shadow-md disabled:bg-gray-300 disabled:text-gray-500 mt-2 flex items-center justify-center gap-2"
            >
              {loading ? "Verifying..." : "Sign In"}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}