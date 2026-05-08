"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase"; 
import * as XLSX from "xlsx"; 

export default function ClientProjects() {
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [clientInfo, setClientInfo] = useState(null); 

  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);

  const [showViewModal, setShowViewModal] = useState(false); 
  const [viewData, setViewData] = useState(null); 

  useEffect(() => {
    setIsMounted(true);
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const clientId = localStorage.getItem("loggedInClientId");
    if (!clientId) return;

    const { data: cData } = await supabase.from("clients").select("*").eq("id", clientId).single();
    if (cData) setClientInfo(cData);

    const { data: projectsData } = await supabase.from("projects").select("*").eq("client_id", clientId).order("created_at", { ascending: false });
    setProjects(projectsData || []);
    setLoading(false);
  };

  const handleExport = () => {
    if (filteredData.length === 0) return alert("Export cheyyan data illa!");
    const excelRows = filteredData.map((row, index) => ({
      "S.No": index + 1,
      "Project Name": row.title || row.name || "Unnamed",
      "Category": row.category || "-",
      "Start Date": row.start_date || new Date(row.created_at).toLocaleDateString('en-GB'),
      "Deadline": row.deadline,
      "Budget": row.budget,
      "Status": row.status
    }));
    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "My Projects");
    XLSX.writeFile(workbook, `My_Projects_${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.xlsx`);
  };

  const handlePrint = () => window.print();

  let filteredData = projects.filter(item => 
    (item.name || item.title || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (fromDate || toDate) {
    filteredData = filteredData.filter(item => {
      const dateToUse = item.start_date || item.created_at;
      if (!dateToUse) return false;
      const itemDate = new Date(dateToUse);
      itemDate.setHours(0,0,0,0);
      let isValid = true;
      if (fromDate) { const start = new Date(fromDate); start.setHours(0,0,0,0); if (itemDate < start) isValid = false; }
      if (toDate) { const end = new Date(toDate); end.setHours(23,59,59,999); if (itemDate > end) isValid = false; }
      return isValid;
    });
  }

  const totalPages = Math.ceil(filteredData.length / entriesPerPage);
  const currentData = entriesPerPage === "All" ? filteredData : filteredData.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage);

  const Icons = {
    Search: <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>,
    Calendar: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>,
    Excel: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>,
    Print: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>,
    View: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>,
  };

  if (!isMounted) return null;

  return (
    <main suppressHydrationWarning className="flex-1 flex flex-col h-screen overflow-hidden dark:bg-[#0b1120] print:p-0 print:m-0">
      <header className="h-20 bg-white/80 dark:bg-[#0f172a]/80 backdrop-blur-md border-b border-gray-100 dark:border-slate-800 flex items-center justify-between px-8 sticky top-0 z-10 shrink-0 print:hidden">
        <div><h1 className="text-xl font-bold text-gray-800 dark:text-white">My Projects</h1><p className="text-xs text-gray-500">View and track your ongoing projects.</p></div>
      </header>

      <div className="flex-1 overflow-auto p-8 print:p-0">
        <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-[2rem] shadow-sm overflow-hidden flex flex-col print:border-none print:shadow-none print:rounded-none">
          <div className="p-5 border-b border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800 flex flex-wrap items-center justify-between gap-4 print:hidden">
             <div className="flex flex-wrap items-center gap-3 relative z-20">
               <div className="relative w-64">
                 <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">{Icons.Search}</div>
                 <input type="text" placeholder="Search project..." value={searchTerm} onChange={(e) => {setSearchTerm(e.target.value); setCurrentPage(1);}} className="w-full pl-11 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm dark:text-white" />
               </div>
               <div className="relative">
                  <button onClick={() => setIsDatePopupOpen(!isDatePopupOpen)} className={`flex items-center justify-center w-11 h-11 border rounded-xl shadow-sm transition-all ${isDatePopupOpen || fromDate || toDate ? 'bg-blue-50 dark:bg-blue-900 border-blue-200 text-blue-600 dark:text-blue-400' : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-500'}`}>{Icons.Calendar}</button>
                  {isDatePopupOpen && (
                    <div className="absolute top-14 left-0 w-72 bg-white dark:bg-[#1e293b] border border-gray-100 dark:border-slate-700 shadow-xl rounded-2xl p-5 z-50 animate-in zoom-in-95 duration-200">
                       <div className="flex justify-between items-center mb-4"><h3 className="text-sm font-bold text-gray-900 dark:text-white">Filter by Start Date</h3><button onClick={() => setIsDatePopupOpen(false)} className="text-gray-400 hover:text-red-500 text-xl">&times;</button></div>
                       <div className="space-y-4">
                          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 dark:border-slate-600 rounded-xl text-sm dark:bg-slate-800 dark:text-white" />
                          <input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 dark:border-slate-600 rounded-xl text-sm dark:bg-slate-800 dark:text-white" />
                          <button onClick={() => setIsDatePopupOpen(false)} className="w-full bg-blue-600 text-white font-bold py-2 rounded-xl text-sm mt-2">Apply Filter</button>
                       </div>
                    </div>
                  )}
               </div>
               {(searchTerm || fromDate || toDate) && <button onClick={() => {setSearchTerm(""); setFromDate(""); setToDate("");}} className="text-xs font-bold text-red-500 bg-red-50 dark:bg-red-500/10 px-4 py-2.5 rounded-xl border border-red-100 dark:border-red-500/20">Clear</button>}
             </div>
             <div className="flex items-center gap-3">
                <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 hover:bg-green-100 border border-green-200 dark:border-green-500/20 rounded-xl text-sm font-bold shadow-sm">{Icons.Excel} Export</button>
                <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-600 rounded-xl text-sm font-bold shadow-sm">{Icons.Print} Print</button>
             </div>
          </div>

          <div className="overflow-x-auto print:block">
            <table className="w-full text-left border-collapse print:text-xs">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700 text-[10px] uppercase tracking-widest text-gray-400 font-bold print:text-black print:border-black">
                  <th className="p-5 text-center">S.No</th>
                  <th className="p-5">Project Name</th>
                  <th className="p-5">Start Date</th>
                  <th className="p-5">Deadline</th>
                  <th className="p-5 text-right">Budget</th>
                  <th className="p-5 text-center">Status</th>
                  <th className="p-5 text-center print:hidden">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-700/50 print:divide-gray-300">
                {currentData.map((project, index) => (
                  <tr key={project.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors print:border-b">
                    <td className="p-5 text-center text-xs font-bold text-gray-400 dark:text-slate-500 print:text-black">{(currentPage - 1) * entriesPerPage + index + 1}</td>
                    <td className="p-5 font-bold text-gray-900 dark:text-white text-sm print:text-black">{project.title || project.name}<br/><span className="text-[10px] text-blue-500 bg-blue-50 dark:bg-blue-500/10 px-2 py-0.5 rounded uppercase mt-1 inline-block">{project.category || "Web App"}</span></td>
                    <td className="p-5 text-gray-600 dark:text-slate-400 text-xs print:text-black font-bold">{project.start_date || new Date(project.created_at).toLocaleDateString('en-GB')}</td>
                    <td className="p-5 text-gray-600 dark:text-slate-400 text-xs print:text-black font-bold">{project.deadline || "-"}</td>
                    <td className="p-5 font-mono font-bold text-gray-900 dark:text-white text-right print:text-black">₹{project.budget?.toLocaleString('en-IN')}</td>
                    <td className="p-5 text-center print:text-black"><span className={`px-3 py-1.5 rounded-full text-[9px] font-bold uppercase ${project.status === 'Completed' ? 'bg-green-50 text-green-600 dark:bg-green-500/10 dark:text-green-400' : project.status === 'In Progress' ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400' : 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400'}`}>{project.status}</span></td>
                    <td className="p-5 text-center print:hidden flex justify-center">
                      <button onClick={() => { setViewData(project); setShowViewModal(true); }} className="flex items-center gap-1 p-2 text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-lg">{Icons.View} View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-5 border-t border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50 flex items-center justify-between print:hidden">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase">
              <span>Show</span>
              <select value={entriesPerPage} onChange={(e) => { setEntriesPerPage(e.target.value === "All" ? "All" : Number(e.target.value)); setCurrentPage(1); }} className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg px-2 py-1 outline-none">
                <option value={10}>10</option><option value={50}>50</option><option value="All">Show All</option>
              </select>
              <span>entries</span>
            </div>
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-1 shadow-sm">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1 || entriesPerPage === "All"} className="px-4 py-1.5 text-xs font-bold text-gray-400 hover:text-blue-600 disabled:opacity-30">Prev</button>
              {entriesPerPage !== "All" && <span className="px-4 text-xs font-bold text-gray-600 dark:text-slate-400">Page {currentPage} of {totalPages || 1}</span>}
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || entriesPerPage === "All"} className="px-4 py-1.5 text-xs font-bold text-gray-400 hover:text-blue-600 disabled:opacity-30">Next</button>
            </div>
          </div>
        </div>
      </div>

      {showViewModal && viewData && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="bg-blue-600 p-8 text-white relative">
               <button onClick={() => setShowViewModal(false)} className="absolute top-4 right-4 text-blue-200 hover:text-white text-2xl">&times;</button>
               <span className="bg-blue-500 text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-3 inline-block">Project Overview</span>
               <h2 className="text-2xl font-bold mb-1">{viewData.title || viewData.name || "Unnamed Project"}</h2>
               <p className="text-blue-200 text-sm">{clientInfo?.company_name}</p>
             </div>
             <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6 bg-gray-50 dark:bg-slate-800 p-5 rounded-2xl border border-gray-100 dark:border-slate-700">
                   <div>
                     <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Status</p>
                     <p className={`text-sm font-bold ${viewData.status === 'Completed' ? 'text-green-600' : viewData.status === 'In Progress' ? 'text-blue-600' : 'text-orange-600'}`}>{viewData.status}</p>
                   </div>
                   <div>
                     <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Deadline</p>
                     <p className="text-sm font-bold text-gray-800 dark:text-white">{viewData.deadline ? new Date(viewData.deadline).toLocaleDateString('en-GB') : "-"}</p>
                   </div>
                   <div className="col-span-2 border-t border-gray-200 dark:border-slate-700 pt-4">
                     <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">Total Budget</p>
                     <p className="text-xl font-mono font-bold text-gray-900 dark:text-white">₹ {viewData.budget?.toLocaleString('en-IN')}</p>
                   </div>
                </div>
                <div>
                   <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Requirements & Details</p>
                   <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl p-4 min-h-[100px]">
                     <p className="text-sm text-gray-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{viewData.description || "No description provided."}</p>
                   </div>
                </div>
                <button onClick={() => setShowViewModal(false)} className="w-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-800 dark:text-white font-bold py-3.5 rounded-xl transition-all text-sm">Close</button>
             </div>
          </div>
        </div>
      )}
    </main>
  );
}