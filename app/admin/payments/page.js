"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase"; 
import * as XLSX from "xlsx"; // 🔥 Added Excel Library 🔥

export default function AdminPayments() {
  const [billingData, setBillingData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Raw Data
  const [rawClients, setRawClients] = useState([]);
  const [rawProjects, setRawProjects] = useState([]);
  const [rawPayments, setRawPayments] = useState([]);
  
  // Controls
  const [searchTerm, setSearchTerm] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals States
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isDatePopupOpen, setIsDatePopupOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [viewModalData, setViewModalData] = useState(null); // Stores client info for View
  const [historyModalData, setHistoryModalData] = useState({ open: false, companyName: "", payments: [] });

  const [newPayment, setNewPayment] = useState({
    client_id: "", project_id: "", total_amount: 0, pending_amount: 0,
    amount: "", payment_mode: "UPI", transaction_id: "", mobile: "",
    remarks: "", sendReceipt: true, isFromRow: false
  });

  useEffect(() => {
    fetchBillingData();
  }, []);

  const fetchBillingData = async () => {
    setLoading(true);
    const { data: clients } = await supabase.from("clients").select("id, company_name, phone");
    const { data: projects } = await supabase.from("projects").select("*");
    const { data: payments } = await supabase.from("payments").select("*").order('created_at', { ascending: false });

    if (clients) setRawClients(clients);
    if (projects) setRawProjects(projects);
    if (payments) setRawPayments(payments);

    if (projects && clients) {
      // 🔥 GROUP BY CLIENT INSTEAD OF PROJECT 🔥
      const aggregatedData = clients.map(client => {
        const clientProjects = projects.filter(p => p.client_id === client.id) || [];
        const clientPayments = payments?.filter(p => p.client_id === client.id) || [];
        
        const totalAmount = clientProjects.reduce((sum, p) => sum + Number(p.budget || 0), 0);
        const paidAmount = clientPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
        const pendingAmount = totalAmount - paidAmount;

        const latestPayment = clientPayments[0];
        const validDate = latestPayment?.payment_date || latestPayment?.created_at;

        return {
          id: client.id, 
          client_id: client.id, 
          companyName: client.company_name || "Unknown",
          phone: client.phone || "", 
          totalAmount, 
          paidAmount, 
          pendingAmount, 
          rawDate: validDate, 
          lastPaymentDate: validDate ? new Date(validDate).toLocaleDateString('en-GB') : "-",
          lastPaymentTime: validDate ? new Date(validDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "-",
          lastPaymentMode: latestPayment?.payment_mode || "-",
        };
      });
      // Filter out clients with no projects to keep table clean
      setBillingData(aggregatedData.filter(d => d.totalAmount > 0 || d.paidAmount > 0));
    }
    setLoading(false);
  };

  // 🔥 ROW ACTIONS 🔥
  const handleRowPayClick = (row) => {
    if (row.pendingAmount <= 0) return; // Button is disabled visually anyway
    setNewPayment({
       client_id: row.client_id, project_id: "", total_amount: 0, pending_amount: 0,
       amount: "", payment_mode: "UPI", transaction_id: "", mobile: row.phone || "",
       remarks: "", sendReceipt: true, isFromRow: true
    });
    setIsAddPaymentOpen(true);
  };

  const handleHistoryClick = (row) => {
    const projPayments = rawPayments.filter(p => p.client_id === row.client_id);
    setHistoryModalData({
       open: true,
       companyName: row.companyName,
       payments: projPayments
    });
  };

  // 🔥 FORM LOGIC 🔥
  const handleClientChange = (clientId) => {
    const client = rawClients.find(c => c.id === clientId);
    setNewPayment({...newPayment, client_id: clientId, project_id: "", total_amount: 0, pending_amount: 0, mobile: client?.phone || "", amount: "", transaction_id: "", remarks: "", isFromRow: false});
  };

  const handleProjectChange = (projectId) => {
    const project = rawProjects.find(p => p.id === projectId);
    const projPayments = rawPayments.filter(p => p.project_id === projectId);
    const paid = projPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const total = Number(project?.budget || 0);
    setNewPayment({ ...newPayment, project_id: projectId, total_amount: total, pending_amount: total - paid, amount: "" });
  };

  const handleAmountChange = (e) => {
    let val = Number(e.target.value);
    if (val > newPayment.pending_amount) {
       alert(`Over-payment is not allowed! Maximum pending balance is ₹${newPayment.pending_amount.toLocaleString('en-IN')}`);
       val = newPayment.pending_amount;
    }
    setNewPayment({...newPayment, amount: val || ""});
  };

  const submitPayment = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const { error } = await supabase.from("payments").insert({
      client_id: newPayment.client_id, project_id: newPayment.project_id, amount: newPayment.amount,
      payment_mode: newPayment.payment_mode, transaction_id: newPayment.payment_mode !== 'Cash' ? newPayment.transaction_id : null,
      payment_date: new Date().toISOString().split('T')[0], payment_time: new Date().toLocaleTimeString('en-GB', { hour12: false })
    });
    if (error) alert("Error adding payment: " + error.message);
    else { alert("Payment Added Successfully! ✅"); setIsAddPaymentOpen(false); fetchBillingData(); }
    setIsSubmitting(false);
  };

  // 🔥 FILTER & PAGINATION 🔥
  let filteredData = billingData.filter(item => item.companyName.toLowerCase().includes(searchTerm.toLowerCase()));
  if (fromDate || toDate) {
    filteredData = filteredData.filter(item => {
      if (!item.rawDate) return false;
      const itemDate = new Date(item.rawDate);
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

  // 🔥 EXCEL EXPORT LOGIC UPDATED 🔥
  const handleExport = () => {
    if (filteredData.length === 0) {
      alert("Export panna records ethuvum illa bro!");
      return;
    }

    const excelRows = filteredData.map((row, index) => ({
      "S.No": index + 1,
      "Company Name": row.companyName,
      "Mobile": row.phone,
      "Total Budget": row.totalAmount,
      "Paid Amount": row.paidAmount,
      "Pending Balance": row.pendingAmount,
      "Last Payment Date": row.lastPaymentDate,
      "Payment Mode": row.lastPaymentMode
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Payments Report");

    XLSX.writeFile(workbook, `Payments_Report_${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.xlsx`);
  };

  const Icons = {
    Search: <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>,
    Calendar: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>,
    Print: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>,
    Excel: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>,
    View: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>,
    Pay: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>,
    History: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>,
    Plus: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
  };

  const availableProjects = rawProjects.filter(p => p.client_id === newPayment.client_id);
  const isFullyPaid = newPayment.project_id && newPayment.pending_amount <= 0;

  return (
    <div className="p-8 animate-in fade-in duration-500 max-w-[1600px] mx-auto relative print:p-0 print:m-0">
      
      {/* HEADER (Hidden in Print) */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Payments & Billing</h1>
          <p className="text-sm text-gray-500 mt-1">Manage all client transactions and outstanding balances.</p>
        </div>
        <button onClick={() => {
           setNewPayment({ client_id: "", project_id: "", total_amount: 0, pending_amount: 0, amount: "", payment_mode: "UPI", transaction_id: "", mobile: "", remarks: "", sendReceipt: true, isFromRow: false });
           setIsAddPaymentOpen(true);
        }} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-md">
          {Icons.Plus} Add Payment
        </button>
      </div>

      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-visible print:border-none print:shadow-none print:rounded-none">
        
        {/* TOP FILTERS (Hidden in Print) */}
        <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-4 print:hidden">
           <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto relative z-20">
             <div className="relative w-full md:w-64">
               <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">{Icons.Search}</div>
               <input type="text" placeholder="Search company..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-sm" />
             </div>
             
             {/* 🔥 CORRECTED DATE FILTER POPUP 🔥 */}
             <div className="relative">
                <button onClick={() => setIsDatePopupOpen(!isDatePopupOpen)} className={`flex items-center justify-center w-11 h-11 border rounded-xl shadow-sm transition-all ${isDatePopupOpen || fromDate || toDate ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300'}`} title="Filter by Date">
                   {Icons.Calendar}
                </button>
                {isDatePopupOpen && (
                  <div className="absolute top-14 left-0 w-72 bg-white border border-gray-100 shadow-xl rounded-2xl p-5 z-50 animate-in fade-in zoom-in-95 duration-200">
                     <div className="flex justify-between items-center mb-4">
                        <h3 className="text-sm font-bold text-gray-900">Select Date Range</h3>
                        <button onClick={() => setIsDatePopupOpen(false)} className="text-gray-400 hover:text-red-500 text-xl leading-none">&times;</button>
                     </div>
                     <div className="space-y-4">
                        <div>
                           <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">From Date</label>
                           <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-1" />
                        </div>
                        <div>
                           <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">To Date</label>
                           <input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} className="w-full py-2 px-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-1" />
                        </div>
                        <button onClick={() => setIsDatePopupOpen(false)} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl text-sm transition-all mt-2">Apply Filter</button>
                     </div>
                  </div>
                )}
             </div>

             {(fromDate || toDate) && (
               <span className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-sm font-bold shadow-sm">
                 {fromDate ? new Date(fromDate).toLocaleDateString('en-GB') : "Any"} <span className="text-blue-400">→</span> {toDate ? new Date(toDate).toLocaleDateString('en-GB') : "Any"}
               </span>
             )}
             {(searchTerm || fromDate || toDate) && (
               <button onClick={handleClearFilters} className="text-xs font-bold text-red-500 hover:text-white hover:bg-red-500 bg-red-50 px-4 py-2.5 rounded-xl transition-colors border border-red-100 shadow-sm">Clear Filters</button>
             )}
           </div>

           <div className="flex items-center gap-3">
              <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 rounded-xl text-sm font-bold transition-all shadow-sm">{Icons.Excel} Export</button>
              <button onClick={handlePrint} className="flex items-center gap-2 px-4 py-2.5 bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold transition-all shadow-sm">{Icons.Print} Print</button>
           </div>
        </div>

        {/* MAIN TABLE (Printable area) */}
        <div className="overflow-x-auto print:overflow-visible print:w-full print:block">
          <table className="w-full text-left border-collapse print:text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-[10px] uppercase tracking-widest text-gray-500 font-bold print:bg-transparent print:border-black print:text-black">
                <th className="p-5 text-center print:p-2 border-b">S.No</th>
                <th className="p-5 print:p-2 border-b">Company Name</th>
                <th className="p-5 print:p-2 border-b">Date / Time</th>
                <th className="p-5 print:p-2 border-b">Payment Mode</th>
                <th className="p-5 text-right print:p-2 border-b">Total Amount</th>
                <th className="p-5 text-right print:p-2 border-b">Paid</th>
                <th className="p-5 text-right print:p-2 border-b">Pending</th>
                <th className="p-5 text-center print:hidden border-b">Action</th>
                <th className="p-5 text-center print:hidden border-b">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 print:divide-gray-300">
              {loading ? (
                <tr><td colSpan="9" className="p-10 text-center text-gray-400 font-bold">Loading records...</td></tr>
              ) : currentData.length === 0 ? (
                <tr><td colSpan="9" className="p-10 text-center text-gray-400 font-bold">No records found.</td></tr>
              ) : (
                currentData.map((row, index) => (
                  <tr key={row.id} className="hover:bg-gray-50/50 transition-colors group print:border-b print:border-gray-200">
                    <td className="p-5 text-center text-xs font-bold text-gray-400 print:p-2 print:text-black">{(currentPage === 1 || entriesPerPage === "All") ? index + 1 : (currentPage - 1) * entriesPerPage + index + 1}</td>
                    <td className="p-5 print:p-2"><p className="font-bold text-gray-900 text-sm print:text-black">{row.companyName}</p></td>
                    <td className="p-5 text-xs text-gray-600 print:p-2 print:text-black"><p className="font-bold">{row.lastPaymentDate}</p><p className="text-[10px] text-gray-400 print:text-gray-800">{row.lastPaymentTime}</p></td>
                    <td className="p-5 print:p-2"><span className="px-3 py-1 rounded-full text-[9px] font-bold border bg-gray-100 text-gray-600 border-gray-200 print:border-none print:p-0 print:text-black">{row.lastPaymentMode}</span></td>
                    <td className="p-5 text-right font-mono font-bold text-gray-900 print:p-2 print:text-black">₹{row.totalAmount.toLocaleString('en-IN')}</td>
                    <td className="p-5 text-right font-mono font-bold text-green-600 print:p-2 print:text-black">₹{row.paidAmount.toLocaleString('en-IN')}</td>
                    <td className="p-5 text-right font-mono font-bold text-orange-600 print:p-2 print:text-black">₹{row.pendingAmount.toLocaleString('en-IN')}</td>
                    
                    {/* Actions Hidden in Print */}
                    <td className="p-5 print:hidden">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setViewModalData(row)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors tooltip-trigger" title="View Details">{Icons.View}</button>
                        <button 
                          onClick={() => handleRowPayClick(row)} 
                          disabled={row.pendingAmount <= 0}
                          className={`p-2 rounded-lg transition-colors ${row.pendingAmount <= 0 ? 'text-gray-300 cursor-not-allowed' : 'text-emerald-600 hover:bg-emerald-50'}`} 
                          title={row.pendingAmount <= 0 ? "Fully Paid" : "Add Payment"}>
                            {Icons.Pay}
                        </button>
                      </div>
                    </td>
                    <td className="p-5 text-center print:hidden"><button onClick={() => handleHistoryClick(row)} className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors inline-block" title="View History">{Icons.History}</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* BOTTOM PAGINATION (Hidden in Print) */}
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

      {/* ========================================================= */}
      {/* 🪟 MODAL 1: VIEW DETAILS (WORD DOC EXACT TABLE FORMAT) */}
      {/* ========================================================= */}
      {viewModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white w-full max-w-6xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-cyan-500 p-6 text-white flex justify-between items-center">
               <h2 className="text-xl font-bold">Project Payment Summary</h2>
               <button onClick={() => setViewModalData(null)} className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors">&times;</button>
            </div>
            <div className="p-8 overflow-y-auto max-h-[80vh]">
               <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                  <table className="w-full text-left bg-white border-collapse">
                     <thead>
                        <tr className="bg-gray-50 border-b border-gray-200 text-[11px] uppercase tracking-widest text-gray-500 font-bold">
                           <th className="p-4 text-center border-r border-gray-100">S.no</th>
                           <th className="p-4 border-r border-gray-100">Companyname<br/><span className="text-[9px] text-gray-400 normal-case">with mobile no</span></th>
                           <th className="p-4 border-r border-gray-100">Project name</th>
                           <th className="p-4 border-r border-gray-100">Total budget</th>
                           <th className="p-4 border-r border-gray-100">paid</th>
                           <th className="p-4 border-r border-gray-100">Payment mode</th>
                           <th className="p-4 border-r border-gray-100">Pending amount</th>
                           <th className="p-4">Status</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-gray-100 text-sm">
                        {rawProjects.filter(p => p.client_id === viewModalData.client_id).map((proj, idx) => {
                           const projPays = rawPayments.filter(pmt => pmt.project_id === proj.id);
                           const projPaid = projPays.reduce((sum, pmt) => sum + Number(pmt.amount || 0), 0);
                           const projTotal = Number(proj.budget || 0);
                           const projPending = projTotal - projPaid;
                           
                           let pStatus = "Pending";
                           if (projTotal > 0 && projPending <= 0) pStatus = "Completed";
                           else if (projPaid > 0) pStatus = "Partially Completed";

                           const pMode = projPays[0]?.payment_mode || "-";

                           return (
                              <tr key={proj.id} className="hover:bg-gray-50 transition-colors">
                                 <td className="p-4 text-center border-r border-gray-100">{idx + 1}</td>
                                 <td className="p-4 border-r border-gray-100">
                                    <p className="font-bold text-gray-900">{viewModalData.companyName}</p>
                                    <p className="text-[10px] text-gray-500 font-mono mt-1">{viewModalData.phone}</p>
                                 </td>
                                 <td className="p-4 font-bold text-gray-900 border-r border-gray-100">{proj.project_name || proj.name || "Untitled"}</td>
                                 <td className="p-4 font-mono font-bold text-gray-900 border-r border-gray-100">₹{projTotal.toLocaleString('en-IN')}</td>
                                 <td className="p-4 font-mono font-bold text-green-600 border-r border-gray-100">₹{projPaid.toLocaleString('en-IN')}</td>
                                 <td className="p-4 text-gray-700 font-bold border-r border-gray-100">{pMode}</td>
                                 <td className="p-4 font-mono font-bold text-orange-600 border-r border-gray-100">₹{projPending.toLocaleString('en-IN')}</td>
                                 <td className="p-4 font-bold text-gray-900">{pStatus}</td>
                              </tr>
                           )
                        })}
                        {rawProjects.filter(p => p.client_id === viewModalData.client_id).length === 0 && (
                           <tr><td colSpan="8" className="p-8 text-center text-gray-400 font-bold">No projects found for this company.</td></tr>
                        )}
                     </tbody>
                  </table>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 🪟 MODAL 2: TRANSACTION HISTORY (TABLE FORMAT NO CONTACT) */}
      {/* ========================================================= */}
      {historyModalData.open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white w-full max-w-5xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            <div className="bg-gradient-to-r from-purple-600 to-pink-500 p-6 text-white flex justify-between items-center shrink-0">
               <div>
                 <h2 className="text-xl font-bold">Transaction History</h2>
                 <p className="text-purple-100 text-xs mt-1">{historyModalData.companyName}</p>
               </div>
               <button onClick={() => setHistoryModalData({ open: false, companyName: "", payments: [] })} className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors">&times;</button>
            </div>
            
            <div className="p-6 overflow-y-auto bg-gray-50/30">
               {historyModalData.payments.length === 0 ? (
                  <div className="text-center bg-white p-10 rounded-2xl border border-gray-100 shadow-sm">
                     <p className="text-gray-400 font-bold">No payments recorded yet.</p>
                  </div>
               ) : (
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                     <table className="w-full text-left border-collapse">
                        <thead>
                           <tr className="bg-gray-50 border-b border-gray-200 text-[10px] uppercase tracking-widest text-gray-500 font-bold">
                              <th className="p-4 text-center">S.No</th>
                              <th className="p-4">Date & Time</th>
                              <th className="p-4">Company Name</th>
                              <th className="p-4">Project Name</th>
                              <th className="p-4">Mode</th>
                              <th className="p-4">Ref ID</th>
                              <th className="p-4 text-right">Amount Paid</th>
                              {/* 🔥 Added Status here after Amount Paid 🔥 */}
                              <th className="p-4 text-center">Status</th> 
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 text-sm">
                           {historyModalData.payments.map((pay, i) => {
                              const validDate = pay.payment_date || pay.created_at;
                              const pProject = rawProjects.find(p => p.id === pay.project_id);
                              
                              // Calculate Project Status for this specific row
                              const projPays = historyModalData.payments.filter(pmt => pmt.project_id === pay.project_id);
                              const projPaid = projPays.reduce((sum, pmt) => sum + Number(pmt.amount || 0), 0);
                              const projTotal = Number(pProject?.budget || 0);
                              let pStatus = "Pending";
                              if (projTotal > 0 && (projTotal - projPaid) <= 0) pStatus = "Completed";
                              else if (projPaid > 0) pStatus = "Partially";

                              return (
                                 <tr key={pay.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="p-4 text-center font-bold text-gray-400 text-xs">{i + 1}</td>
                                    <td className="p-4 text-gray-700">
                                       <span className="font-bold">{new Date(validDate).toLocaleDateString('en-GB')}</span><br/>
                                       <span className="text-[10px] text-gray-400">{pay.payment_time || new Date(validDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    </td>
                                    <td className="p-4 font-bold text-gray-900">{historyModalData.companyName}</td>
                                    <td className="p-4 font-bold text-gray-600 text-xs uppercase">{pProject?.project_name || pProject?.name || "Untitled"}</td>
                                    <td className="p-4">
                                       <span className="px-3 py-1 rounded-full text-[9px] font-bold border bg-purple-50 text-purple-600 border-purple-200">{pay.payment_mode}</span>
                                    </td>
                                    <td className="p-4 font-mono text-xs text-gray-500">{pay.transaction_id || "-"}</td>
                                    <td className="p-4 text-right font-mono font-bold text-green-600 text-base">₹{Number(pay.amount).toLocaleString('en-IN')}</td>
                                    <td className="p-4 text-center">
                                       <span className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-widest ${pStatus === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{pStatus}</span>
                                    </td>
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

      {/* ========================================================= */}
      {/* 🪟 MODAL 3: ADD PAYMENT (SMART FORM) */}
      {/* ========================================================= */}
      {isAddPaymentOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div className="bg-white w-full max-w-3xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="bg-gradient-to-r from-emerald-600 to-teal-500 p-6 text-white flex justify-between items-center">
               <div>
                 <h2 className="text-xl font-bold">Record Payment</h2>
                 <p className="text-emerald-100 text-xs mt-1">Add a manual payment entry for a client.</p>
               </div>
               <button onClick={() => setIsAddPaymentOpen(false)} className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors">&times;</button>
            </div>

            <form onSubmit={submitPayment} className="p-8">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Company Name *</label>
                    <select required disabled={newPayment.isFromRow} value={newPayment.client_id} onChange={(e) => handleClientChange(e.target.value)} className="w-full py-3 px-4 border border-gray-200 rounded-xl text-sm font-bold text-gray-800 outline-none focus:border-emerald-500 bg-gray-50 disabled:opacity-70 disabled:cursor-not-allowed">
                       <option value="" disabled>Select a Company</option>
                       {rawClients.map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
                     </select>
                 </div>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Project *</label>
                    <select required disabled={!newPayment.client_id} value={newPayment.project_id} onChange={(e) => handleProjectChange(e.target.value)} className="w-full py-3 px-4 border border-gray-200 rounded-xl text-sm font-bold text-gray-800 outline-none focus:border-emerald-500 bg-gray-50 disabled:opacity-70">
                       <option value="" disabled>{newPayment.client_id ? "Select Project" : "First select a company"}</option>
                       {availableProjects.map(p => <option key={p.id} value={p.id} className="text-gray-900">{p.project_name || p.name || p.title || "Unnamed Project"}</option>)}
                    </select>
                 </div>
                 <div className="md:col-span-2 bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex gap-6">
                    <div className="flex-1">
                      <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Total Project Budget (Locked)</p>
                      <p className="text-xl font-mono font-bold text-gray-900">₹{newPayment.total_amount.toLocaleString('en-IN')}</p>
                     </div>
                    <div className="w-px bg-emerald-200"></div>
                    <div className="flex-1">
                      <p className="text-[10px] font-bold text-orange-500 uppercase tracking-widest mb-1">Pending Balance</p>
                      <p className={`text-xl font-mono font-bold ${isFullyPaid ? 'text-green-600' : 'text-orange-600'}`}>₹{Math.max(0, newPayment.pending_amount).toLocaleString('en-IN')}</p>
                    </div>
                 </div>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Paying Amount (₹) *</label>
                    <input required type="number" min="1" value={newPayment.amount} onChange={handleAmountChange} className="w-full py-3 px-4 border border-gray-200 rounded-xl text-sm font-mono font-bold text-green-600 outline-none focus:border-emerald-500 bg-gray-50 disabled:opacity-50" placeholder="e.g. 50000" disabled={availableProjects.length === 0 || !newPayment.project_id || isFullyPaid} />
                 </div>
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Payment Mode *</label>
                    <select value={newPayment.payment_mode} disabled={isFullyPaid} onChange={(e) => setNewPayment({...newPayment, payment_mode: e.target.value})} className="w-full py-3 px-4 border border-gray-200 rounded-xl text-sm font-bold text-gray-800 outline-none focus:border-emerald-500 bg-gray-50 disabled:opacity-50">
                       <option value="UPI">UPI (GPay/PhonePe)</option><option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option><option value="Cash">Cash</option>
                    </select>
                 </div>
                 {newPayment.payment_mode !== 'Cash' && (
                    <div>
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Transaction ID / UTR *</label>
                      <input required type="text" disabled={isFullyPaid} value={newPayment.transaction_id} onChange={(e) => setNewPayment({...newPayment, transaction_id: e.target.value})} className="w-full py-3 px-4 border border-gray-200 rounded-xl text-sm font-mono outline-none focus:border-emerald-500 bg-gray-50 disabled:opacity-50" placeholder="e.g. TXN987654321" />
                   </div>
                 )}
                 <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Contact Number (Editable)</label>
                    <input type="tel" maxLength="10" disabled={isFullyPaid} value={newPayment.mobile} onChange={(e) => setNewPayment({...newPayment, mobile: e.target.value.replace(/\D/g, '')})} className="w-full py-3 px-4 border border-gray-200 rounded-xl text-sm font-mono outline-none focus:border-emerald-500 bg-white shadow-sm border-blue-200 focus:ring-2 disabled:opacity-50" placeholder="10 Digit Number" />
                 </div>
               </div>
               <div className="flex items-center justify-between pt-6 border-t border-gray-100">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" disabled={isFullyPaid} checked={newPayment.sendReceipt} onChange={(e) => setNewPayment({...newPayment, sendReceipt: e.target.checked})} className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500" />
                    <span className="text-sm font-bold text-gray-700">Send Email Receipt to Client</span>
                  </label>
                  <div className="flex gap-3">
                     <button type="button" onClick={() => setIsAddPaymentOpen(false)} className="px-6 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-all text-sm">Cancel</button>
                     <button type="submit" disabled={isSubmitting || availableProjects.length === 0 || !newPayment.project_id || isFullyPaid} className="px-8 py-3 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all text-sm">
                       {isSubmitting ? 'Saving...' : 'Record Payment'}
                     </button>
                  </div>
               </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}