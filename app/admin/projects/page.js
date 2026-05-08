"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase"; 
import * as XLSX from "xlsx"; 

export default function AdminProjects() {
  const [isMounted, setIsMounted] = useState(false); // 🔥 Hydration Error Fix 🔥
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]); 

  // TOP BAR CONTROLS
  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);

  // MODAL STATES
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false); 

  const [editData, setEditData] = useState(null);
  const [viewData, setViewData] = useState(null); 

  const [formData, setFormData] = useState({
    clientId: "", name: "", category: "Web App", tech_stack: "", budget: "", start_date: "", deadline: "", status: "Planning", description: ""
  });

  useEffect(() => {
    setIsMounted(true); // 🔥 Ensures component renders only on client to bypass extension errors
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const { data: clientsData } = await supabase.from("clients").select("*");
    setClients(clientsData || []);

    const { data: projectsData } = await supabase
      .from("projects")
      .select("*, clients(company_name)") 
      .order("created_at", { ascending: false });
    setProjects(projectsData || []);
    setLoading(false);
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("projects").insert([{
      client_id: formData.clientId,
      title: formData.name, 
      category: formData.category,
      tech_stack: formData.tech_stack,
      start_date: formData.start_date,
      budget: Number(formData.budget),
      deadline: formData.deadline,
      status: formData.status,
      description: formData.description 
    }]);

    if (error) alert("Error: " + error.message);
    else {
      setShowAddModal(false);
      setFormData({ clientId: "", name: "", category: "Web App", tech_stack: "", budget: "", start_date: "", deadline: "", status: "Planning", description: "" });
      fetchData();
    }
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from("projects").update({
      title: editData.name || editData.title || editData.project_name,
      category: editData.category,
      tech_stack: editData.tech_stack,
      start_date: editData.start_date,
      budget: Number(editData.budget),
      deadline: editData.deadline,
      status: editData.status,
      description: editData.description 
    }).eq("id", editData.id);

    if (error) alert("Error: " + error.message);
    else {
      setShowEditModal(false);
      fetchData();
    }
  };

  let filteredData = projects.filter(item => 
    (item.name || item.project_name || item.title || "").toLowerCase().includes(searchTerm.toLowerCase()) || 
    (item.clients?.company_name || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (fromDate || toDate) {
    filteredData = filteredData.filter(item => {
      const dateToUse = item.start_date || item.created_at;
      if (!dateToUse) return false;
      const itemDate = new Date(dateToUse);
      itemDate.setHours(0, 0, 0, 0); 
      let isValid = true;
      if (fromDate) { const start = new Date(fromDate); start.setHours(0,0,0,0); if (itemDate < start) isValid = false; }
      if (toDate) { const end = new Date(toDate); end.setHours(23,59,59,999); if (itemDate > end) isValid = false; }
      return isValid;
    });
  }

  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  const currentData = entriesPerPage === "All" ? filteredData : filteredData.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage);
  const handleClearFilters = () => { setSearchTerm(""); setFromDate(""); setToDate(""); setIsDatePopupOpen(false); };
  const handlePrint = () => window.print();

  const handleExport = () => {
    if (filteredData.length === 0) { alert("No records to export!"); return; }
    const excelRows = filteredData.map((row, index) => ({
      "S.No": index + 1,
      "Project Name": row.title || row.name || row.project_name || "Unnamed",
      "Client": row.clients?.company_name || "Unknown",
      "Category": row.category || "-",
      "Start Date": row.start_date ? new Date(row.start_date).toLocaleDateString('en-GB') : new Date(row.created_at).toLocaleDateString('en-GB'),
      "Deadline": new Date(row.deadline).toLocaleDateString('en-GB'),
      "Budget": row.budget,
      "Status": row.status
    }));
    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Projects");
    XLSX.writeFile(workbook, `Projects_Report_${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.xlsx`);
  };

  const Icons = {
    Search: <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>,
    Calendar: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>,
    Print: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>,
    Excel: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>,
    View: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>,
    Edit: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>,
    Plus: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
  };

  // 🔥 Stops Hydration Errors
  if (!isMounted) return null;

  return (
    <main suppressHydrationWarning className="flex-1 flex flex-col h-screen overflow-hidden print:p-0 print:m-0">
      
      {/* HEADER */}
      <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-8 sticky top-0 z-10 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">Projects Management</h1>
          <p className="text-xs text-gray-500 mt-0.5">Track and update ongoing client projects.</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-md">
          {Icons.Plus} Add New Project
        </button>
      </header>

      <div className="flex-1 overflow-auto p-8 print:p-0">
        <div className="bg-white border border-gray-100 rounded-[2rem] shadow-sm overflow-visible print:border-none print:shadow-none">
          
          {/* TOP CONTROLS */}
          <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-4 print:hidden">
             <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto relative z-20">
               <div className="relative w-full md:w-64">
                 <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">{Icons.Search}</div>
                 <input type="text" placeholder="Search project or client..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm" />
               </div>
               
               <div className="relative">
                  <button onClick={() => setIsDatePopupOpen(!isDatePopupOpen)} className={`flex items-center justify-center w-11 h-11 border rounded-xl shadow-sm transition-all ${isDatePopupOpen || fromDate || toDate ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300'}`} title="Filter by Start Date">
                     {Icons.Calendar}
                  </button>
                  {isDatePopupOpen && (
                    <div className="absolute top-14 left-0 w-72 bg-white border border-gray-100 shadow-xl rounded-2xl p-5 z-50 animate-in fade-in zoom-in-95 duration-200">
                       <div className="flex justify-between items-center mb-4">
                          <h3 className="text-sm font-bold text-gray-900">Select Start Date</h3>
                          <button onClick={() => setIsDatePopupOpen(false)} className="text-gray-400 hover:text-red-500 text-xl leading-none">&times;</button>
                       </div>
                       <div className="space-y-4">
                          <div><label className="text-[10px] font-bold text-gray-400 uppercase block mb-1.5">From Date</label><input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-1 focus:ring-blue-500" /></div>
                          <div><label className="text-[10px] font-bold text-gray-400 uppercase block mb-1.5">To Date</label><input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-1 focus:ring-blue-500" /></div>
                          <button onClick={() => setIsDatePopupOpen(false)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl text-sm transition-all mt-2">Apply Filter</button>
                       </div>
                    </div>
                  )}
               </div>

               {(fromDate || toDate) && <span className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-sm font-bold shadow-sm">{fromDate ? new Date(fromDate).toLocaleDateString('en-GB') : "Any"} <span className="text-blue-400">→</span> {toDate ? new Date(toDate).toLocaleDateString('en-GB') : "Any"}</span>}
               {(searchTerm || fromDate || toDate) && <button onClick={handleClearFilters} className="text-xs font-bold text-red-500 hover:text-white hover:bg-red-500 bg-red-50 px-4 py-2.5 rounded-xl transition-colors border border-red-100 shadow-sm">Clear Filters</button>}
             </div>

             <div className="flex items-center gap-3">
                <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 rounded-xl text-sm font-bold transition-all shadow-sm">{Icons.Excel} Export</button>
                <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2.5 bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold transition-all shadow-sm">{Icons.Print} Print</button>
             </div>
          </div>

          {/* MAIN TABLE */}
          <div className="overflow-x-auto print:w-full print:block">
            <table className="w-full text-left border-collapse print:text-xs">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-[10px] text-gray-500 uppercase font-bold tracking-widest print:bg-transparent print:border-black print:text-black">
                  <th className="p-5 text-center border-b">S.No</th>
                  <th className="p-5 border-b">Project Name</th>
                  <th className="p-5 border-b">Client</th>
                  <th className="p-5 border-b">Start Date / Time</th>
                  <th className="p-5 border-b">Deadline</th>
                  <th className="p-5 text-right border-b">Budget</th>
                  <th className="p-5 border-b text-center">Status</th>
                  <th className="p-5 text-center border-b print:hidden">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 print:divide-gray-300">
                {loading ? (
                  <tr><td colSpan="8" className="p-10 text-center text-gray-400 font-bold">Loading records...</td></tr>
                ) : currentData.length === 0 ? (
                  <tr><td colSpan="8" className="p-10 text-center text-gray-400 font-bold">No records found.</td></tr>
                ) : (
                  currentData.map((project, index) => {
                    const validStartDate = project.start_date || project.created_at;
                    return (
                    <tr key={project.id} className="hover:bg-gray-50/50 transition-colors print:border-b print:border-gray-200">
                      <td className="p-5 text-center text-xs font-bold text-gray-400 print:text-black">{(currentPage === 1 || entriesPerPage === "All") ? index + 1 : (currentPage - 1) * entriesPerPage + index + 1}</td>
                      <td className="p-5 font-bold text-gray-900 text-sm print:text-black">
                        {project.title || project.name || project.project_name || "Unnamed Project"}
                        <br/><span className="text-[10px] text-blue-500 bg-blue-50 px-2 py-0.5 rounded uppercase mt-1 inline-block print:border print:border-blue-200">{project.category || "Web App"}</span>
                      </td>
                      <td className="p-5 text-gray-600 text-xs font-bold uppercase print:text-black">{project.clients?.company_name}</td>
                      <td className="p-5 text-xs text-gray-600 print:text-black">
                         <span className="font-bold">{validStartDate ? new Date(validStartDate).toLocaleDateString('en-GB') : "-"}</span><br/>
                         <span className="text-[10px] text-gray-400">{validStartDate ? new Date(validStartDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}</span>
                      </td>
                      <td className="p-5 text-gray-700 text-xs font-bold print:text-black">{project.deadline ? new Date(project.deadline).toLocaleDateString('en-GB') : "-"}</td>
                      <td className="p-5 font-mono font-bold text-gray-900 text-right print:text-black">₹{project.budget?.toLocaleString('en-IN')}</td>
                      <td className="p-5 text-center">
                        <span className={`px-3 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-wider print:border print:p-1 print:text-black ${project.status === 'Completed' ? 'bg-green-50 text-green-600' : project.status === 'In Progress' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                          {project.status}
                        </span>
                      </td>
                      <td className="p-5 print:hidden">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => { setViewData(project); setShowViewModal(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors tooltip-trigger" title="View Details">
                            {Icons.View}
                          </button>
                          <button onClick={() => { setEditData(project); setShowEditModal(true); }} className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors tooltip-trigger" title="Edit Project">
                            {Icons.Edit}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )})
                )}
              </tbody>
            </table>
          </div>

          {/* BOTTOM PAGINATION */}
          <div className="p-5 border-t border-gray-100 bg-gray-50 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <span>Show</span>
              <select value={entriesPerPage} onChange={(e) => { setEntriesPerPage(e.target.value === "All" ? "All" : Number(e.target.value)); setCurrentPage(1); }} className="bg-white border border-gray-200 rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-blue-500 font-bold">
                <option value={10}>10</option><option value={50}>50</option><option value="All">All</option>
              </select>
              <span>entries</span>
            </div>
            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1 || entriesPerPage === "All"} className="px-4 py-1.5 text-sm font-bold text-gray-600 hover:bg-gray-50 rounded-lg disabled:opacity-50 transition-all">Prev</button>
              {entriesPerPage !== "All" && [...Array(totalPages)].map((_, i) => (
                <button key={i} onClick={() => setCurrentPage(i + 1)} className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold transition-all ${currentPage === i + 1 ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-50'}`}>{i + 1}</button>
              ))}
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || entriesPerPage === "All"} className="px-4 py-1.5 text-sm font-bold text-gray-600 hover:bg-gray-50 rounded-lg disabled:opacity-50 transition-all">Next</button>
            </div>
          </div>
        </div>
      </div>

      {/* 🔥 ADD PROJECT MODAL 🔥 */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in duration-200">
             <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-6 text-white flex justify-between items-center">
               <h3 className="font-bold text-lg">Create New Project</h3>
               <button onClick={() => setShowAddModal(false)} className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors">&times;</button>
             </div>
             
             <form onSubmit={handleAddProject} className="p-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Select Client *</label>
                    <select required className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-bold" onChange={(e)=>setFormData({...formData, clientId: e.target.value})}>
                      <option value="">-- Choose Client --</option>
                      {clients.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Project Name *</label>
                    <input required placeholder="e.g. E-Commerce App" className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-bold" onChange={(e)=>setFormData({...formData, name: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Category</label>
                    <select className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-medium" onChange={(e)=>setFormData({...formData, category: e.target.value})}>
                      <option value="Web App">Web Application</option><option value="Mobile App">Mobile Application</option><option value="UI/UX Design">UI/UX Design</option><option value="Digital Marketing">Digital Marketing</option><option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Tech Stack (Optional)</label>
                    <input placeholder="e.g. Next.js, Supabase" className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm" onChange={(e)=>setFormData({...formData, tech_stack: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Total Budget (₹) *</label>
                    <input required type="number" placeholder="50000" className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm font-mono font-bold" onChange={(e)=>setFormData({...formData, budget: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Start Date *</label>
                    <input required type="date" className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm text-gray-700" onChange={(e)=>setFormData({...formData, start_date: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Deadline *</label>
                    <input required type="date" className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm text-gray-700" onChange={(e)=>setFormData({...formData, deadline: e.target.value})} />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Requirements / Details</label>
                    <textarea rows="3" placeholder="Describe the modules, tech stack..." className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-600 text-sm resize-none" onChange={(e)=>setFormData({...formData, description: e.target.value})}></textarea>
                  </div>
                </div>
                <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
                  <button type="button" onClick={()=>setShowAddModal(false)} className="flex-1 text-gray-500 font-bold py-3.5 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all">Cancel</button>
                  <button type="submit" className="flex-1 bg-blue-600 text-white py-3.5 rounded-xl font-bold shadow-md hover:bg-blue-700 transition-all">Save Project</button>
                </div>
             </form>
          </div>
        </div>
      )}

      {/* 🔥 EDIT PROJECT MODAL 🔥 */}
      {showEditModal && editData && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in duration-200">
             <div className="bg-gradient-to-r from-orange-500 to-amber-500 p-6 text-white flex justify-between items-center">
               <h3 className="font-bold text-lg">Edit Project Details</h3>
               <button onClick={() => setShowEditModal(false)} className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors">&times;</button>
             </div>
             <form onSubmit={handleUpdateProject} className="p-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Project Name *</label>
                    <input required value={editData.title || editData.name || editData.project_name || ""} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-bold" onChange={(e)=>setEditData({...editData, title: e.target.value, name: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Category</label>
                    <select value={editData.category || "Web App"} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-medium" onChange={(e)=>setEditData({...editData, category: e.target.value})}>
                      <option value="Web App">Web Application</option><option value="Mobile App">Mobile Application</option><option value="UI/UX Design">UI/UX Design</option><option value="Digital Marketing">Digital Marketing</option><option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Tech Stack</label>
                    <input value={editData.tech_stack || ""} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm" onChange={(e)=>setEditData({...editData, tech_stack: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Budget (₹) *</label>
                    <input required type="number" value={editData.budget || ""} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-mono font-bold" onChange={(e)=>setEditData({...editData, budget: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Status</label>
                    <select value={editData.status || "Planning"} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-medium" onChange={(e)=>setEditData({...editData, status: e.target.value})}>
                      <option value="Planning">Planning</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option><option value="On Hold">On Hold</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Start Date</label>
                    <input required type="date" value={editData.start_date || ""} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm" onChange={(e)=>setEditData({...editData, start_date: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Deadline</label>
                    <input required type="date" value={editData.deadline || ""} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm" onChange={(e)=>setEditData({...editData, deadline: e.target.value})} />
                  </div>
                  <div className="col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5 block">Requirements / Details</label>
                    <textarea rows="3" value={editData.description || ""} className="w-full py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm resize-none" onChange={(e)=>setEditData({...editData, description: e.target.value})}></textarea>
                  </div>
                </div>
                <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
                  <button type="button" onClick={()=>setShowEditModal(false)} className="flex-1 text-gray-500 font-bold py-3.5 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all">Cancel</button>
                  <button type="submit" className="flex-1 bg-orange-600 text-white py-3.5 rounded-xl font-bold shadow-md hover:bg-orange-700 transition-all">Update Project</button>
                </div>
             </form>
          </div>
        </div>
      )}

      {/* 🔥 VIEW PROJECT MODAL (UPDATED WITH ALL DETAILS) 🔥 */}
      {showViewModal && viewData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="bg-blue-600 p-8 text-white relative">
               <button onClick={() => setShowViewModal(false)} className="absolute top-4 right-4 text-blue-200 hover:text-white text-2xl">&times;</button>
               <span className="bg-blue-500 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-3 inline-block">Project Overview</span>
               <h2 className="text-2xl font-bold mb-1">{viewData.title || viewData.name || viewData.project_name || "Unnamed Project"}</h2>
               <p className="text-blue-200 text-sm flex items-center gap-2"><span>🏢</span> {viewData.clients?.company_name}</p>
             </div>
             
             <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6 bg-gray-50 p-5 rounded-2xl border border-gray-100">
                   <div>
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Category</p>
                     <p className="text-sm font-bold text-gray-800">{viewData.category || "Web App"}</p>
                   </div>
                   <div>
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Status</p>
                     <p className={`text-sm font-bold ${viewData.status === 'Completed' ? 'text-green-600' : viewData.status === 'In Progress' ? 'text-blue-600' : 'text-orange-600'}`}>{viewData.status}</p>
                   </div>
                   
                   <div className="border-t border-gray-200 pt-4">
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Start Date</p>
                     <p className="text-sm font-bold text-gray-800">
                       {viewData.start_date ? new Date(viewData.start_date).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) : (viewData.created_at ? new Date(viewData.created_at).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) : "-")}
                     </p>
                   </div>
                   <div className="border-t border-gray-200 pt-4">
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Deadline</p>
                     <p className="text-sm font-bold text-gray-800">{viewData.deadline ? new Date(viewData.deadline).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) : "-"}</p>
                   </div>
                   
                   <div className="border-t border-gray-200 pt-4">
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Budget</p>
                     <p className="text-xl font-mono font-bold text-gray-900">₹ {viewData.budget?.toLocaleString('en-IN')}</p>
                   </div>
                   <div className="border-t border-gray-200 pt-4">
                     <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Tech Stack</p>
                     <p className="text-sm font-bold text-gray-800">{viewData.tech_stack || "N/A"}</p>
                   </div>
                </div>

                <div>
                   <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-2"><span>📝</span> Requirements & Details</p>
                   <div className="bg-white border border-gray-200 rounded-xl p-4 min-h-[100px]">
                     <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                       {viewData.description || <span className="text-gray-400 italic">No description provided for this project.</span>}
                     </p>
                   </div>
                </div>

                <button onClick={() => setShowViewModal(false)} className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-3.5 rounded-xl transition-all text-sm">
                  Close Window
                </button>
             </div>
          </div>
        </div>
      )}
    </main>
  );
}