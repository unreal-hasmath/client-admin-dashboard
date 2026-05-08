"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase"; 
import * as XLSX from "xlsx"; 

export default function ClientPayments() {
  const [isMounted, setIsMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [billingData, setBillingData] = useState([]);
  const [rawPayments, setRawPayments] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);

  const [historyModalData, setHistoryModalData] = useState({ open: false, projectName: "", payments: [] });

  useEffect(() => { 
    setIsMounted(true);
    fetchBillingData(); 
  }, []);

  const fetchBillingData = async () => {
    setLoading(true);
    const clientId = localStorage.getItem("loggedInClientId");
    if (!clientId) return;

    const { data: projects } = await supabase.from("projects").select("*").eq("client_id", clientId);
    const { data: payments } = await supabase.from("payments").select("*").eq("client_id", clientId).order('created_at', { ascending: false });
    
    if (payments) setRawPayments(payments);

    if (projects) {
      // Group by Project
      const aggregatedData = projects.map(proj => {
        const projPayments = payments?.filter(p => p.project_id === proj.id) || [];
        const totalAmount = Number(proj.budget || 0);
        const paidAmount = projPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const pendingAmount = totalAmount - paidAmount;
        
        const latestPayment = projPayments[0];
        const validDate = latestPayment?.payment_date || latestPayment?.created_at;

        return {
          id: proj.id, 
          projectName: proj.title || proj.name || "Unnamed Project",
          totalAmount, paidAmount, pendingAmount, rawDate: validDate, 
          lastPaymentDate: validDate ? new Date(validDate).toLocaleDateString('en-GB') : "-",
          lastPaymentMode: latestPayment?.payment_mode || "-",
        };
      });
      setBillingData(aggregatedData);
    }
    setLoading(false);
  };

  const handleExport = () => {
    if (filteredData.length === 0) return alert("Export cheyyan data illa!");
    const excelRows = filteredData.map((row, index) => ({
      "S.No": index + 1,
      "Project Name": row.projectName,
      "Total Amount": row.totalAmount,
      "Paid Amount": row.paidAmount,
      "Pending Balance": row.pendingAmount,
      "Last Payment Date": row.lastPaymentDate,
      "Last Payment Mode": row.lastPaymentMode
    }));
    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "My Payments");
    XLSX.writeFile(workbook, `My_Payments_${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.xlsx`);
  };

  const handlePrint = () => window.print();

  const handleHistoryClick = (row) => {
    const projPayments = rawPayments.filter(p => p.project_id === row.id);
    setHistoryModalData({ open: true, projectName: row.projectName, payments: projPayments });
  };

  let filteredData = billingData.filter(item => item.projectName.toLowerCase().includes(searchTerm.toLowerCase()));
  if (fromDate || toDate) {
    filteredData = filteredData.filter(item => {
      if (!item.rawDate) return false;
      const itemDate = new Date(item.rawDate);
      itemDate.setHours(0,0,0,0);
      let isValid = true;
      if (fromDate) { const start = new Date(fromDate); if (itemDate < start) isValid = false; }
      if (toDate) { const end = new Date(toDate); if (itemDate > end) isValid = false; }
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
    History: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  };

  if (!isMounted) return null;

  return (
    <div suppressHydrationWarning className="p-8 animate-in fade-in duration-500 max-w-[1600px] mx-auto print:p-0">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div><h1 className="text-2xl font-bold text-gray-900 dark:text-white">Payments & Billing</h1><p className="text-sm text-gray-500">Track your project payments and balances.</p></div>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-[2rem] shadow-sm overflow-hidden flex flex-col print:border-none print:shadow-none">
        <div className="p-5 border-b border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-4 print:hidden">
           <div className="flex flex-wrap items-center gap-3 relative z-20">
             <div className="relative w-64">
               <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">{Icons.Search}</div>
               <input type="text" placeholder="Search project..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-11 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm dark:text-white" />
             </div>
             <div className="relative">
                <button onClick={() => setIsDatePopupOpen(!isDatePopupOpen)} className={`w-11 h-11 border rounded-xl flex items-center justify-center ${fromDate || toDate ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700'}`}>{Icons.Calendar}</button>
                {isDatePopupOpen && (
                  <div className="absolute top-14 left-0 w-72 bg-white dark:bg-[#1e293b] border border-gray-100 dark:border-slate-700 shadow-xl rounded-2xl p-5 z-50">
                     <h3 className="text-sm font-bold mb-4 dark:text-white">Filter by Payment Date</h3>
                     <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full mb-2 p-2 border dark:border-slate-600 rounded-xl text-sm dark:bg-slate-800 dark:text-white" />
                     <input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className="w-full mb-4 p-2 border dark:border-slate-600 rounded-xl text-sm dark:bg-slate-800 dark:text-white" />
                     <button onClick={() => setIsDatePopupOpen(false)} className="w-full bg-blue-600 text-white font-bold py-2 rounded-xl">Apply Filter</button>
                  </div>
                )}
             </div>
             {(searchTerm || fromDate || toDate) && <button onClick={() => {setSearchTerm(""); setFromDate(""); setToDate("");}} className="text-xs font-bold text-red-500 bg-red-50 dark:bg-red-500/10 px-4 py-2.5 rounded-xl border border-red-100 dark:border-red-500/20">Clear</button>}
           </div>
           <div className="flex items-center gap-3">
              <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-500/20 rounded-xl text-sm font-bold shadow-sm">{Icons.Excel} Export</button>
              <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-600 rounded-xl text-sm font-bold shadow-sm">{Icons.Print} Print</button>
           </div>
        </div>

        <div className="overflow-x-auto print:block">
          <table className="w-full text-left border-collapse print:text-xs">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700 text-[10px] uppercase text-gray-400 font-bold print:text-black print:border-black">
                <th className="p-5 text-center">S.No</th><th className="p-5">Project Name</th><th className="p-5">Last Payment</th><th className="p-5 text-right">Total</th><th className="p-5 text-right">Paid</th><th className="p-5 text-right">Pending</th><th className="p-5 text-center print:hidden">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-slate-700/50 print:divide-gray-300">
              {currentData.length === 0 ? (
                <tr><td colSpan="7" className="p-10 text-center text-gray-400 font-bold">No payments found.</td></tr>
              ) : currentData.map((row, index) => (
                <tr key={row.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors print:border-b">
                  <td className="p-5 text-center text-xs font-bold text-gray-400 dark:text-slate-500 print:text-black">{(currentPage - 1) * entriesPerPage + index + 1}</td>
                  <td className="p-5 font-bold text-gray-900 dark:text-white text-sm print:text-black">{row.projectName}</td>
                  <td className="p-5 text-xs text-gray-600 dark:text-slate-400 font-bold print:text-black">{row.lastPaymentDate} <br/><span className="text-[10px] font-bold text-blue-500">{row.lastPaymentMode}</span></td>
                  <td className="p-5 text-right font-mono font-bold text-gray-900 dark:text-white print:text-black">₹{row.totalAmount.toLocaleString('en-IN')}</td>
                  <td className="p-5 text-right font-mono font-bold text-green-600 dark:text-green-400 print:text-black">₹{row.paidAmount.toLocaleString('en-IN')}</td>
                  <td className="p-5 text-right font-mono font-bold text-orange-600 dark:text-orange-400 print:text-black">₹{row.pendingAmount.toLocaleString('en-IN')}</td>
                  <td className="p-5 text-center print:hidden flex justify-center">
                    <button onClick={() => handleHistoryClick(row)} className="flex items-center gap-1 p-2 text-xs font-bold text-purple-600 bg-purple-50 dark:bg-purple-500/10 dark:text-purple-400 hover:bg-purple-100 rounded-lg">{Icons.History} View</button>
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
          <div className="flex gap-1 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-1 shadow-sm">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1 || entriesPerPage === "All"} className="px-4 py-1.5 text-xs font-bold text-gray-400 hover:text-blue-600 disabled:opacity-30">Prev</button>
            {entriesPerPage !== "All" && <span className="px-4 text-xs font-bold text-gray-600 dark:text-slate-400 border-x border-gray-100 dark:border-slate-700">Page {currentPage} of {totalPages || 1}</span>}
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || entriesPerPage === "All"} className="px-4 py-1.5 text-xs font-bold text-gray-400 hover:text-blue-600 disabled:opacity-30">Next</button>
          </div>
        </div>
      </div>

      {historyModalData.open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-[#1e293b] w-full max-w-5xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-gradient-to-r from-purple-600 to-pink-500 p-6 text-white flex justify-between items-center shrink-0">
               <div><h2 className="text-xl font-bold">Transaction History</h2><p className="text-purple-100 text-xs mt-1">{historyModalData.projectName}</p></div>
               <button onClick={() => setHistoryModalData({ open: false, projectName: "", payments: [] })} className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors">&times;</button>
            </div>
            
            <div className="p-6 overflow-y-auto">
               {historyModalData.payments.length === 0 ? (
                  <div className="text-center p-10"><p className="text-gray-400 dark:text-slate-500 font-bold">No payments recorded yet.</p></div>
               ) : (
                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden">
                     <table className="w-full text-left border-collapse">
                        <thead>
                           <tr className="bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 text-[10px] uppercase tracking-widest text-gray-500 font-bold">
                              <th className="p-4 text-center">S.No</th><th className="p-4">Date & Time</th><th className="p-4">Mode</th><th className="p-4">Ref ID</th><th className="p-4 text-right">Amount Paid</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-sm">
                           {historyModalData.payments.map((pay, i) => {
                              const validDate = pay.payment_date || pay.created_at;
                              return (
                                 <tr key={pay.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                                    <td className="p-4 text-center font-bold text-gray-400 text-xs">{i + 1}</td>
                                    <td className="p-4 text-gray-700 dark:text-slate-300"><span className="font-bold">{new Date(validDate).toLocaleDateString('en-GB')}</span><br/><span className="text-[10px] text-gray-400">{pay.payment_time || new Date(validDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span></td>
                                    <td className="p-4"><span className="px-3 py-1 rounded-full text-[9px] font-bold border bg-purple-50 text-purple-600 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20">{pay.payment_mode}</span></td>
                                    <td className="p-4 font-mono text-xs text-gray-500 dark:text-slate-400">{pay.transaction_id || "-"}</td>
                                    <td className="p-4 text-right font-mono font-bold text-green-600 dark:text-green-400 text-base">₹{Number(pay.amount).toLocaleString('en-IN')}</td>
                                 </tr>
                              );
                           })}
                        </tbody>
                     </table>
                  </div>
               )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}