"use client";

export default function ClientDashboard() {
  return (
    <div className="min-h-screen bg-gray-50 p-10">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Client Portal</h1>
        <p className="text-gray-500">Welcome! Track your projects and payments here.</p>
        
        {/* Placeholder card */}
        <div className="mt-8 p-6 bg-green-50 border border-green-100 rounded-xl">
          <h2 className="text-xl font-semibold text-green-800">Active Projects: 0</h2>
        </div>
      </div>
    </div>
  );
}