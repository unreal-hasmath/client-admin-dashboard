"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase"; 
import * as XLSX from "xlsx"; // 🔥 Added Excel Library 🔥

export default function ClientsPage() {
  const [clientsList, setClientsList] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // TOP BAR & PAGINATION CONTROLS
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);

  // MODAL STATES
  const [showAddModal, setShowAddModal] = useState(false);
  const [addData, setAddData] = useState({
    company_name: "", contact_person: "", email: "", phone: "", website: "", service_required: "Web Development",
    address: "", city: "", state: "", pincode: "", gstin: ""
  });

  const [showEditModal, setShowEditModal] = useState(false);
  const [editData, setEditData] = useState(null);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });
      
    if (data) {
      setClientsList(data);
    }
    setLoading(false);
  };

  // 🔥 EXCEL EXPORT LOGIC 🔥
  const handleExport = () => {
    if (filteredClients.length === 0) {
      alert("Export panna records ethuvum illa bro!");
      return;
    }
    const excelRows = filteredClients.map((client, index) => ({
      "S.No": index + 1,
      "Company Name": client.company_name,
      "Contact Person": client.contact_person,
      "Email": client.email,
      "Phone": client.phone,
      "Location": client.city || "-",
      "User ID": client.user_id || "N/A",
      "Status": client.status
    }));
    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Clients List");
    XLSX.writeFile(workbook, `Clients_Report_${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.xlsx`);
  };

  const handleAddClient = async (e) => {
    e.preventDefault();
    const generatedUserId = "H2" + Math.floor(1000 + Math.random() * 9000);
    const generatedPassword = Math.random().toString(36).slice(-8);

    const { error } = await supabase.from("clients").insert([{
      ...addData,
      user_id: generatedUserId,
      auto_password: generatedPassword,
      status: "Active"
    }]);

    if (error) alert("Error: " + error.message);
    else {
      setShowAddModal(false);
      setAddData({ company_name: "", contact_person: "", email: "", phone: "", website: "", service_required: "Web Development", address: "", city: "", state: "", pincode: "", gstin: "" });
      fetchClients();
      alert(`Client Added! ID: ${generatedUserId}`);
    }
  };

  const handleEditClick = (client) => { setEditData(client); setShowEditModal(true); };

  const handleUpdateClient = async (e) => {
    e.preventDefault();
    const { data, error } = await supabase.from("clients").update({
        company_name: editData.company_name, contact_person: editData.contact_person,
        email: editData.email, phone: editData.phone, website: editData.website,
        gstin: editData.gstin, service_required: editData.service_required,
        address: editData.address, city: editData.city, state: editData.state, pincode: editData.pincode
      }).eq("id", editData.id).select();

    if (error) alert("Error: " + error.message);
    else {
      setClientsList(clientsList.map(c => c.id === editData.id ? data[0] : c));
      setShowEditModal(false);
      alert("Updated Successfully! 🎉");
    }
  };

  // 🔥 FILTER & PAGINATION LOGIC 🔥
  let filteredClients = clientsList.filter(client => 
    client.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (fromDate || toDate) {
    filteredClients = filteredClients.filter(client => {
      const itemDate = new Date(client.created_at);
      itemDate.setHours(0, 0, 0, 0);
      let isValid = true;
      if (fromDate) { const start = new Date(fromDate); start.setHours(0,0,0,0); if (itemDate < start) isValid = false; }
      if (toDate) { const end = new Date(toDate); end.setHours(23,59,59,999); if (itemDate > end) isValid = false; }
      return isValid;
    });
  }

  const totalPages = Math.ceil(filteredClients.length / entriesPerPage);
  const currentData = entriesPerPage === "All" ? filteredClients : filteredClients.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage);

  const Icons = {
    Search: <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>,
    Calendar: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>,
    Excel: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
  };

  return (
    <main className="flex-1 flex flex-col h-screen overflow-hidden bg-[#f8fafc]">
      
      {/* HEADER */}
      <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-8 sticky top-0 z-10 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">Client Directory</h1>
          <p className="text-xs text-gray-500 mt-0.5">Manage your onboarded companies and users.</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-md transition-all">
          + Add New Client
        </button>
      </header>

      <div className="flex-1 overflow-auto p-8">
        <div className="bg-white border border-gray-100 rounded-[2rem] shadow-sm overflow-hidden flex flex-col">
          
          {/* TOP CONTROLS (Excel only, No Print) */}
          <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-4">
             <div className="flex flex-wrap items-center gap-3 relative z-20">
               <div className="relative w-64">
                 <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">{Icons.Search}</div>
                 <input type="text" placeholder="Search company or email..." value={searchQuery} onChange={(e) => {setSearchQuery(e.target.value); setCurrentPage(1);}} className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm" />
               </div>
               
               <div className="relative">
                  <button onClick={() => setIsDatePopupOpen(!isDatePopupOpen)} className={`flex items-center justify-center w-11 h-11 border rounded-xl shadow-sm transition-all ${isDatePopupOpen || fromDate || toDate ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-gray-200 text-gray-500 hover:border-blue-300'}`}>
                     {Icons.Calendar}
                  </button>
                  {isDatePopupOpen && (
                    <div className="absolute top-14 left-0 w-72 bg-white border border-gray-100 shadow-xl rounded-2xl p-5 z-50 animate-in zoom-in-95 duration-200">
                       <div className="flex justify-between items-center mb-4"><h3 className="text-sm font-bold text-gray-900">Filter by Onboarding Date</h3><button onClick={() => setIsDatePopupOpen(false)} className="text-gray-400 hover:text-red-500 text-xl">&times;</button></div>
                       <div className="space-y-4">
                          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm" />
                          <input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm" />
                          <button onClick={() => setIsDatePopupOpen(false)} className="w-full bg-blue-600 text-white font-bold py-2 rounded-xl text-sm mt-2">Apply Filter</button>
                       </div>
                    </div>
                  )}
               </div>

               {(searchQuery || fromDate || toDate) && (
                 <button onClick={() => {setSearchQuery(""); setFromDate(""); setToDate("");}} className="text-xs font-bold text-red-500 hover:bg-red-50 px-4 py-2.5 rounded-xl border border-red-100">Clear Filters</button>
               )}
             </div>

             <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 rounded-xl text-sm font-bold transition-all shadow-sm">
                {Icons.Excel} Export to Excel
             </button>
          </div>

          {/* MAIN TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                  <th className="p-5 text-center">S.No</th>
                  <th className="p-5">Company Name</th>
                  <th className="p-5">Contact Person</th>
                  <th className="p-5">Location</th>
                  <th className="p-5">User ID</th>
                  <th className="p-5">Status</th>
                  <th className="p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  <tr><td colSpan="7" className="p-10 text-center text-gray-400 font-bold">Loading clients...</td></tr>
                ) : currentData.length === 0 ? (
                  <tr><td colSpan="7" className="p-10 text-center text-gray-400 font-bold">No records found.</td></tr>
                ) : (
                  currentData.map((client, index) => (
                    <tr key={client.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-5 text-center text-xs font-bold text-gray-300">{(currentPage - 1) * entriesPerPage + index + 1}</td>
                      <td className="p-5 font-bold text-gray-900 text-sm">{client.company_name}<div className="text-[10px] text-gray-400 font-normal">{client.email}</div></td>
                      <td className="p-5 text-gray-700 font-medium text-sm">{client.contact_person}<div className="text-[10px] text-gray-400 font-mono">{client.phone}</div></td>
                      <td className="p-5 text-gray-500 text-xs font-bold uppercase">{client.city || "-"}</td>
                      <td className="p-5"><span className="font-mono bg-purple-50 text-purple-700 border border-purple-100 px-2 py-1 rounded text-xs font-bold">{client.user_id || "N/A"}</span></td>
                      <td className="p-5"><span className="px-3 py-1.5 rounded-full bg-green-50 text-green-600 text-[9px] uppercase font-bold tracking-wider">{client.status}</span></td>
                      <td className="p-5 text-right flex justify-end gap-2">
                        <button onClick={() => window.location.href = `/client/dashboard?view_id=${client.id}`} className="text-xs font-bold text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-600 transition-all shadow-sm">👁️ View</button>
                        <button onClick={() => handleEditClick(client)} className="text-xs font-bold text-gray-500 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-orange-50 hover:text-orange-600 transition-all shadow-sm">✏️ Edit</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* BOTTOM PAGINATION (Show All logic included) */}
          <div className="p-5 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase tracking-widest">
              <span>Show</span>
              <select value={entriesPerPage} onChange={(e) => { setEntriesPerPage(e.target.value === "All" ? "All" : Number(e.target.value)); setCurrentPage(1); }} className="bg-white border border-gray-200 rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-blue-500">
                <option value={10}>10</option><option value={50}>50</option><option value="All">Show All</option>
              </select>
              <span>entries</span>
            </div>
            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1 || entriesPerPage === "All"} className="px-4 py-1.5 text-xs font-bold text-gray-400 hover:text-blue-600 disabled:opacity-30 transition-all">Prev</button>
              {entriesPerPage !== "All" && <span className="px-4 text-xs font-bold text-gray-600 border-x border-gray-100">Page {currentPage} of {totalPages || 1}</span>}
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || entriesPerPage === "All"} className="px-4 py-1.5 text-xs font-bold text-gray-400 hover:text-blue-600 disabled:opacity-30 transition-all">Next</button>
            </div>
          </div>
        </div>
      </div>

      {/* MODALS REMAINS SAME (Add & Edit) */}
      {/* ... (Existing Add/Edit Modal Code) ... */}

    </main>
  );
}