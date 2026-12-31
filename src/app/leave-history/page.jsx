"use client";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/sidebar";
import { useSession } from "@/context/SessionContext";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  BiCalendar,
  BiCheckCircle,
  BiErrorCircle,
  BiGridAlt,
  BiSearch,
  BiTable,
  BiTimeFive,
  BiX,
  BiXCircle,
} from "react-icons/bi";

const STATUS_CONFIG = {
  Approved: {
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  Rejected: {
    color: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
    dot: "bg-rose-500",
  },
  Pending: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  Cancelled: {
    color: "text-slate-600",
    bg: "bg-slate-100",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
};

const LEAVE_ABBR = {
  "Sick Leave": { short: "SL", color: "bg-sky-50 text-sky-700 border border-sky-200" },
  "Casual Leave": { short: "CL", color: "bg-violet-50 text-violet-700 border border-violet-200" },
  "Earned Leave": { short: "EL", color: "bg-teal-50 text-teal-700 border border-teal-200" },
  "Maternity Leave": { short: "ML", color: "bg-pink-50 text-pink-700 border border-pink-200" },
  "Paternity Leave": { short: "PL", color: "bg-blue-50 text-blue-700 border border-blue-200" },
  "Marriage Leave": { short: "MR", color: "bg-rose-50 text-rose-700 border border-rose-200" },
  "Bereavement Leave": { short: "BL", color: "bg-slate-100 text-slate-600 border border-slate-200" },
};

function StatCard({ label, value, subtext, icon: Icon, iconBg, iconColor }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          {label}
        </span>
        <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center`}>
          <Icon className={`w-4 h-4 ${iconColor}`} />
        </div>
      </div>
      <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{value}</div>
      {subtext && <p className="text-[11px] text-slate-400 mt-1">{subtext}</p>}
    </div>
  );
}

function LeaveCard({ leave, userRole, processingId, onApprove, onOpenReject }) {
  const cfg = STATUS_CONFIG[leave.status] || STATUS_CONFIG.Pending;
  const abbr = LEAVE_ABBR[leave.leave_type] || {
    short: "OT",
    color: "bg-slate-100 text-slate-600 border border-slate-200",
  };
  const canApproveReject = userRole >= 3 && leave.status === "Pending";
  const isProcessing = processingId === leave.id;

  const fmt = (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 hover:border-blue-200 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
            {leave.employee_name?.charAt(0)?.toUpperCase() || "?"}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-800 text-sm truncate leading-tight">
              {leave.employee_name}
            </p>
            <p className="text-xs text-slate-400 font-mono truncate">{leave.emp_code}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${cfg.bg} ${cfg.color} ${cfg.border}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
          {leave.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mb-3">
        <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
          <p className="text-[10px] font-semibold text-slate-400 uppercase mb-0.5">From</p>
          <p className="text-xs font-semibold text-slate-700">{fmt(leave.from_date)}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
          <p className="text-[10px] font-semibold text-slate-400 uppercase mb-0.5">To</p>
          <p className="text-xs font-semibold text-slate-700">{fmt(leave.to_date)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md shrink-0 ${abbr.color}`}>
            {abbr.short}
          </span>
          <span className="text-xs text-slate-600 truncate" title={leave.reason}>
            {leave.reason}
          </span>
        </div>
        <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0">
          {leave.total_days}d
        </span>
      </div>

      {leave.approved_by_name && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500">
          Reviewed by <span className="font-semibold text-slate-700">{leave.approved_by_name}</span>
        </div>
      )}

      {canApproveReject && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex gap-2">
          <button
            onClick={() => onApprove(leave.id ?? leave.leave_id ?? leave.request_id)}
            disabled={isProcessing}
            className="flex-1 bg-emerald-600 text-white text-xs font-semibold py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isProcessing ? "Processing..." : "Approve"}
          </button>
          <button
            onClick={() => onOpenReject(leave)}
            disabled={isProcessing}
            className="flex-1 bg-white border border-rose-200 text-rose-600 text-xs font-semibold py-2 rounded-lg hover:bg-rose-50 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Reject
          </button>
        </div>
      )}
    </div>
  );
}

function LeaveHistoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useSession();

  const [leaveHistory, setLeaveHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const [filter, setFilter] = useState({
    status: searchParams.get("status") || "",
    year: searchParams.get("year") || new Date().getFullYear().toString(),
  });
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [viewMode, setViewMode] = useState("table");

  // Shared Reject Modal state (works on both mobile & desktop)
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const userRole = user ? parseInt(user.role, 10) || 0 : 0;

  useEffect(() => {
    const params = new URLSearchParams();
    if (filter.status) params.set("status", filter.status);
    if (filter.year) params.set("year", filter.year);
    if (search) params.set("search", search);

    const newUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}`;
    window.history.replaceState({}, "", newUrl);
  }, [filter.status, filter.year, search]);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  const fetchLeaveHistory = async () => {
    try {
      setLoadingHistory(true);
      setError("");
      const params = new URLSearchParams();
      if (filter.status) params.append("status", filter.status);
      if (filter.year) params.append("year", filter.year);
      const res = await fetch(`/api/leave?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setLeaveHistory(data.data || []);
      } else {
        setError(data.error || "Failed to fetch leave history");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (user) fetchLeaveHistory();
  }, [user, filter.status, filter.year]);

  const filtered = useMemo(() => {
    if (!search.trim()) return leaveHistory;
    const q = search.toLowerCase();
    return leaveHistory.filter(
      (l) =>
        l.employee_name?.toLowerCase().includes(q) ||
        l.emp_code?.toLowerCase().includes(q) ||
        l.reason?.toLowerCase().includes(q) ||
        l.leave_type?.toLowerCase().includes(q)
    );
  }, [leaveHistory, search]);

  const stats = useMemo(
    () => ({
      approved: leaveHistory.filter((l) => l.status === "Approved").length,
      pending: leaveHistory.filter((l) => l.status === "Pending").length,
      rejected: leaveHistory.filter((l) => l.status === "Rejected").length,
      totalDays: leaveHistory.reduce((s, l) => s + (Number(l.total_days) || 0), 0),
    }),
    [leaveHistory]
  );

  const fmt = (d) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const handleApprove = async (leaveId) => {
    setProcessingId(leaveId);
    try {
      const res = await fetch("/api/leave", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leaveId, status: "Approved" }),
      });
      const data = await res.json();
      if (data.success) {
        fetchLeaveHistory();
      } else {
        setError(data.error || "Failed to approve leave request");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      alert("Please provide a reason for rejection");
      return;
    }
    setProcessingId(rejectTarget.id);
    try {
      const res = await fetch("/api/leave", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: rejectTarget.id,
          status: "Rejected",
          rejection_reason: rejectReason.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRejectTarget(null);
        setRejectReason("");
        fetchLeaveHistory();
      } else {
        setError(data.error || "Failed to reject leave request");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setProcessingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-[3px] border-slate-200 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#f4f6fb] overflow-hidden font-sans">
      <div className="flex-shrink-0 z-50">
        <Sidebar />
      </div>

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0">
          <Header />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-7 lg:py-6 pb-12">
          <div className="max-w-[1440px] mx-auto space-y-5">

            {/* ── Page Header ── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
                  Leave History &amp; Approvals
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Track, review, and manage employee leave requests
                </p>
              </div>

              {/* Year Selector Pills */}
              <div className="flex items-center gap-1 bg-white border border-slate-200/80 rounded-xl p-1 shadow-sm self-start sm:self-auto overflow-x-auto max-w-full">
                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((year) => (
                  <button
                    key={year}
                    onClick={() => setFilter((p) => ({ ...p, year: year.toString() }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${filter.year === year.toString()
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>

            {/* ── KPI Stats Grid ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <StatCard
                label="Approved"
                value={stats.approved}
                subtext={`Year ${filter.year}`}
                icon={BiCheckCircle}
                iconBg="bg-emerald-50"
                iconColor="text-emerald-600"
              />
              <StatCard
                label="Pending"
                value={stats.pending}
                subtext="Awaiting action"
                icon={BiTimeFive}
                iconBg="bg-amber-50"
                iconColor="text-amber-600"
              />
              <StatCard
                label="Rejected"
                value={stats.rejected}
                subtext={`Year ${filter.year}`}
                icon={BiXCircle}
                iconBg="bg-rose-50"
                iconColor="text-rose-600"
              />
              <StatCard
                label="Total Days"
                value={stats.totalDays}
                subtext={`${leaveHistory.length} total requests`}
                icon={BiCalendar}
                iconBg="bg-blue-50"
                iconColor="text-blue-600"
              />
            </div>

            {/* ── Filter Toolbar ── */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <BiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search by name, code, type, or reason..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all placeholder:text-slate-400"
                  />
                </div>

                {/* Status Filter */}
                <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1 overflow-x-auto">
                  {["", "Pending", "Approved", "Rejected", "Cancelled"].map((s) => (
                    <button
                      key={s}
                      onClick={() => setFilter((p) => ({ ...p, status: s }))}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${filter.status === s
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                        }`}
                    >
                      {s || "All"}
                    </button>
                  ))}
                </div>

                {/* View Toggle (desktop) */}
                <div className="hidden sm:flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1 self-start lg:self-auto">
                  <button
                    onClick={() => setViewMode("table")}
                    className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === "table"
                      ? "bg-white shadow-sm text-blue-600"
                      : "text-slate-400 hover:text-slate-600"
                      }`}
                    title="Table view"
                  >
                    <BiTable className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("cards")}
                    className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === "cards"
                      ? "bg-white shadow-sm text-blue-600"
                      : "text-slate-400 hover:text-slate-600"
                      }`}
                    title="Card view"
                  >
                    <BiGridAlt className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {(filter.status || search) && (
                <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                  {filter.status && (
                    <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-full">
                      {filter.status}
                      <button
                        onClick={() => setFilter((p) => ({ ...p, status: "" }))}
                        className="hover:text-slate-900 cursor-pointer"
                      >
                        <BiX className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  )}
                  {search && (
                    <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-full">
                      &ldquo;{search}&rdquo;
                      <button
                        onClick={() => setSearch("")}
                        className="hover:text-slate-900 cursor-pointer"
                      >
                        <BiX className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  )}
                  <span className="text-xs text-slate-400 ml-auto">
                    {filtered.length} result{filtered.length !== 1 ? "s" : ""}
                  </span>
                </div>
              )}
            </div>

            {/* ── Error Banner ── */}
            {error && (
              <div className="flex items-center gap-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 text-sm font-medium">
                <BiErrorCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* ── Content ── */}
            {loadingHistory ? (
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-10 h-10 border-[3px] border-slate-200 border-t-blue-600 rounded-full animate-spin" />
                <p className="text-sm text-slate-400 font-medium">Fetching records...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center">
                  <BiCalendar className="w-7 h-7 text-slate-400" />
                </div>
                <div className="text-center">
                  <p className="font-bold text-slate-700">No records found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Try adjusting your filters or search query.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="block sm:hidden space-y-3">
                  {filtered.map((leave) => (
                    <LeaveCard
                      key={leave.id}
                      leave={leave}
                      userRole={userRole}
                      processingId={processingId}
                      onApprove={handleApprove}
                      onOpenReject={(target) => {
                        setRejectTarget(target);
                        setRejectReason("");
                      }}
                    />
                  ))}
                </div>

                {/* Desktop Table / Cards */}
                <div className="hidden sm:block">
                  {viewMode === "cards" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filtered.map((leave) => (
                        <LeaveCard
                          key={leave.id}
                          leave={leave}
                          userRole={userRole}
                          processingId={processingId}
                          onApprove={handleApprove}
                          onOpenReject={(target) => {
                            setRejectTarget(target);
                            setRejectReason("");
                          }}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[860px] text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                              <th className="px-5 py-3.5">Employee</th>
                              <th className="px-4 py-3.5">Type</th>
                              <th className="px-4 py-3.5">Period</th>
                              <th className="px-4 py-3.5">Days</th>
                              <th className="px-4 py-3.5">Reason</th>
                              <th className="px-4 py-3.5">Status</th>
                              <th className="px-4 py-3.5">Approved By</th>
                              <th className="px-4 py-3.5">Applied</th>
                              <th className="px-5 py-3.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                            {filtered.map((leave) => {
                              const cfg = STATUS_CONFIG[leave.status] || STATUS_CONFIG.Pending;
                              const abbr = LEAVE_ABBR[leave.leave_type] || {
                                short: "OT",
                                color: "bg-slate-100 text-slate-600 border border-slate-200",
                              };
                              const canApproveReject = userRole >= 3 && leave.status === "Pending";
                              const isProcessing = processingId === leave.id;

                              return (
                                <tr
                                  key={leave.id}
                                  className="hover:bg-slate-50/70 transition-colors"
                                >
                                  <td className="px-5 py-3.5">
                                    <div className="flex items-center gap-3">
                                      <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                                        {leave.employee_name?.charAt(0)?.toUpperCase() || "?"}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="font-semibold text-slate-800 leading-tight truncate">
                                          {leave.employee_name}
                                        </p>
                                        <p className="text-[11px] text-slate-400 font-mono">
                                          {leave.emp_code}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <span
                                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${abbr.color}`}
                                      title={leave.leave_type}
                                    >
                                      {abbr.short}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap text-xs">
                                    <span>{fmt(leave.from_date)}</span>
                                    <span className="text-slate-300 mx-1.5">→</span>
                                    <span>{fmt(leave.to_date)}</span>
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                                      {leave.total_days}d
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <p
                                      className="text-xs text-slate-600 max-w-[180px] truncate"
                                      title={leave.reason}
                                    >
                                      {leave.reason}
                                    </p>
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.bg} ${cfg.color} ${cfg.border}`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                                      {leave.status}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3.5 text-xs text-slate-600">
                                    {leave.approved_by_name || (
                                      <span className="text-slate-300">—</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                                    {fmt(leave.created_at)}
                                  </td>
                                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                    {canApproveReject ? (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          onClick={() => handleApprove(leave.id ?? leave.leave_id ?? leave.request_id)}
                                          disabled={isProcessing}
                                          className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-md hover:bg-emerald-600 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                                        >
                                          {isProcessing ? "..." : "Approve"}
                                        </button>
                                        <button
                                          onClick={() => {
                                            setRejectTarget(leave);
                                            setRejectReason("");
                                          }}
                                          disabled={isProcessing}
                                          className="px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold rounded-md hover:bg-rose-600 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                                        >
                                          Reject
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-xs text-slate-300">—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of{" "}
                          <span className="font-semibold text-slate-700">{leaveHistory.length}</span> records
                        </span>
                        <span>
                          Total: <span className="font-semibold text-slate-700">{stats.totalDays} days</span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <Footer />
          </div>
        </main>
      </div>

      {/* ── Shared Reject Reason Modal ── */}
      {rejectTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Reject Leave Request</h3>
            <p className="text-xs text-slate-500 mb-4">
              Employee: <span className="font-semibold text-slate-700">{rejectTarget.employee_name}</span>
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection reason..."
              className="w-full p-3 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 resize-none"
              rows={3}
              autoFocus
            />
            <div className="flex gap-2.5 mt-4">
              <button
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReason("");
                }}
                className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={processingId === rejectTarget.id}
                className="flex-1 bg-rose-600 text-white text-sm font-semibold py-2 rounded-xl hover:bg-rose-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {processingId === rejectTarget.id ? "Processing..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LeaveHistory() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f6fb]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-[3px] border-slate-200 border-t-blue-600 rounded-full animate-spin" />
            <p className="text-sm text-slate-500 font-medium">Loading...</p>
          </div>
        </div>
      }
    >
      <LeaveHistoryContent />
    </Suspense>
  );
}