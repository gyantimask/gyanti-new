'use client';

import Header from "components/Header";
import Sidebar from "components/sidebar";
import { useEffect, useMemo, useState } from "react";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaDownload,
  FaExclamationTriangle,
  FaHistory,
  FaRoute,
  FaSearch,
  FaSyncAlt,
  FaTruck,
} from "react-icons/fa";
import { useRouter } from "next/navigation";

export default function RentalRouteHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, pages: 0, currentPage: 1 });
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetchHistory(1);
  }, []);

  const fetchHistory = async (page = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rental/trips/all-route-history?page=${page}&limit=20`);
      const result = await res.json();
      if (result.success) {
        setHistory(result.data || []);
        setPagination(result.pagination || { total: 0, pages: 0, currentPage: 1 });
      }
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return history;
    return history.filter((item) => {
      const vehicle = (item.vehicle_no || "").toLowerCase();
      const trip = `trp-${item.trip_id || ""}`.toLowerCase();
      const customer = (item.customer_name || "").toLowerCase();
      const oldDest = (item.old_destination || "").toLowerCase();
      const newDest = (item.new_destination || "").toLowerCase();
      const remarks = (item.remarks || "").toLowerCase();
      return (
        vehicle.includes(q) ||
        trip.includes(q) ||
        customer.includes(q) ||
        oldDest.includes(q) ||
        newDest.includes(q) ||
        remarks.includes(q)
      );
    });
  }, [history, searchQuery]);

  const handleExportCSV = () => {
    if (!filteredHistory.length) return;
    const headers = ["Vehicle No", "Trip ID", "Customer", "Original Route", "Diverted To", "Remarks", "Date & Time"];
    const rows = filteredHistory.map((item) => [
      item.vehicle_no || "",
      `TRP-${item.trip_id || ""}`,
      item.customer_name || "",
      item.old_destination || "",
      item.new_destination || "",
      (item.remarks || "").replace(/"/g, '""'),
      item.created_at ? new Date(item.created_at).toLocaleString() : "",
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "route-diversion-history.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 pb-20">
          <div className="max-w-7xl mx-auto space-y-5">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.back()}
                  className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-200 text-slate-500 hover:text-blue-600 transition-all"
                  title="Go Back"
                >
                  <FaArrowLeft />
                </button>
                <div>
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                    <FaRoute className="text-blue-600" /> Route Diversion History
                  </h1>
                  <p className="text-slate-500 text-sm font-medium">
                    Tracking all vehicle route changes across rental trips.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="bg-blue-50 px-4 py-2 rounded-xl border border-blue-200">
                  <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                    Total Diversions: {pagination.total}
                  </span>
                </div>
                <button
                  onClick={handleExportCSV}
                  disabled={filteredHistory.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 shadow-sm transition-all"
                >
                  <FaDownload className="text-slate-500" /> Export History
                </button>
              </div>
            </div>

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <FaRoute size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Total Diversions</p>
                  <p className="text-xl font-black text-slate-900">{pagination.total}</p>
                  <p className="text-[11px] text-slate-400">All-time route changes</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <FaExclamationTriangle size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Active Diversions</p>
                  <p className="text-xl font-black text-slate-900">{filteredHistory.length}</p>
                  <p className="text-[11px] text-slate-400">Currently tracking</p>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <FaCheckCircle size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Resolved / Approved</p>
                  <p className="text-xl font-black text-slate-900">0</p>
                  <p className="text-[11px] text-slate-400">No pending issues</p>
                </div>
              </div>
            </div>

            {/* Search & Refresh Bar */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Vehicle No., Trip ID, Customer, Route..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => fetchHistory(pagination.currentPage || 1)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all w-full sm:w-auto justify-center"
              >
                <FaSyncAlt className={loading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>

            {/* Content */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
                <p className="text-slate-500 font-semibold text-sm">Fetching history logs...</p>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-14 h-14 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
                  <FaHistory size={28} />
                </div>
                <h3 className="text-base font-bold text-slate-900">No History Found</h3>
                <p className="text-slate-500 text-sm">No route diversions have been recorded yet.</p>
              </div>
            ) : (
              <>
                {/* Diversion Cards */}
                <div className="space-y-4">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 transition-all overflow-hidden"
                    >
                      {/* Card Top Bar */}
                      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
                        <div className="flex flex-wrap items-center gap-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                              <FaTruck size={14} />
                            </div>
                            <span className="text-sm font-black text-slate-900">{item.vehicle_no}</span>
                          </div>
                          <div className="text-xs">
                            <span className="text-slate-400 font-semibold uppercase mr-1.5">Trip ID</span>
                            <span className="font-bold text-blue-600">TRP-{item.trip_id}</span>
                          </div>
                          <div className="text-xs">
                            <span className="text-slate-400 font-semibold uppercase mr-1.5">Customer</span>
                            <span className="font-bold text-slate-700">{item.customer_name || "—"}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                            <FaRoute size={10} /> Route Diverted
                          </span>
                          <span className="text-xs text-slate-500 font-medium">{formatDate(item.created_at)}</span>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                        {/* Route Timeline */}
                        <div className="lg:col-span-7">
                          <div className="flex items-center gap-4">
                            <div className="min-w-[110px]">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Original Route</p>
                              <p className="text-sm font-bold text-slate-500 line-through">{item.old_destination || "—"}</p>
                            </div>

                            <div className="flex-1 flex flex-col items-center">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 mb-1.5">
                                Diverted
                              </span>
                              <div className="w-full h-0.5 bg-gradient-to-r from-slate-300 via-amber-400 to-blue-500 relative">
                                <div className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white shadow absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
                              </div>
                            </div>

                            <div className="min-w-[110px] text-right">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Diverted To</p>
                              <p className="text-sm font-black text-blue-700">{item.new_destination || "—"}</p>
                            </div>
                          </div>
                        </div>

                        {/* Diversion Details */}
                        <div className="lg:col-span-5 bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Diversion Reason & Remarks
                          </p>
                          <p className="text-xs text-slate-700 font-medium">
                            {item.remarks ? `"${item.remarks}"` : "No remarks provided."}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Historical Route Logs Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-800">Historical Route Logs / Recent Activity</h2>
                    <span className="text-xs text-slate-500">Showing {filteredHistory.length} records</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          <th className="px-4 py-3">Vehicle No</th>
                          <th className="px-4 py-3">Trip ID</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Original Route</th>
                          <th className="px-4 py-3">Diverted To</th>
                          <th className="px-4 py-3">Remarks</th>
                          <th className="px-4 py-3">Date & Time</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {filteredHistory.map((item) => (
                          <tr key={`row-${item.id}`} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 font-bold text-slate-900">{item.vehicle_no}</td>
                            <td className="px-4 py-3 font-semibold text-blue-600">TRP-{item.trip_id}</td>
                            <td className="px-4 py-3 text-slate-700">{item.customer_name || "—"}</td>
                            <td className="px-4 py-3 text-slate-500 line-through">{item.old_destination || "—"}</td>
                            <td className="px-4 py-3 font-semibold text-blue-700">{item.new_destination || "—"}</td>
                            <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{item.remarks || "—"}</td>
                            <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{formatDate(item.created_at)}</td>
                            <td className="px-4 py-3">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                                Diverted
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
