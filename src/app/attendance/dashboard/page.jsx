// src/app/attendance/dashboard/page.jsx
"use client";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/sidebar";
import { useSession } from "@/context/SessionContext";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ROLE_TABS = [
  { label: "Dashboard", href: "/attendance/dashboard", dot: "bg-blue-600", active: true },
  { label: "Drivers", href: "/attendance/drivers", dot: "bg-sky-500" },
  { label: "Team Leaders", href: "/attendance/team-leaders", dot: "bg-emerald-500" },
  { label: "Accountants", href: "/attendance/accountants", dot: "bg-amber-500" },
  { label: "Staff", href: "/attendance/staff", dot: "bg-slate-600" },
  { label: "Incharge", href: "/attendance/incharge", dot: "bg-purple-500" },
  { label: "Admin", href: "/attendance/admin", dot: "bg-rose-500" },
  { label: "Activity Logs", href: "/attendance/activity-logs", dot: "bg-indigo-500" },
];

export default function AttendanceDashboard() {
  const router = useRouter();
  const { user, loading: authLoading } = useSession();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    pendingLeavesCount: 0,
    recentActivity: [],
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/hr-dashboard");
      const json = await res.json();
      if (json?.success && json.data) {
        setStats(json.data);
      }
    } catch (e) {
      console.error("Failed to load attendance dashboard:", e);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) loadData();
  }, [user, authLoading, router]);

  const filteredActivity = (stats.recentActivity || []).filter((row) => {
    const matchesSearch =
      !search.trim() ||
      (row.name || "").toLowerCase().includes(search.toLowerCase()) ||
      String(row.id || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "All" ||
      (row.status || "").toLowerCase().includes(statusFilter.toLowerCase());
    return matchesSearch && matchesStatus;
  });

  const attendanceRate =
    stats.totalEmployees > 0
      ? ((stats.presentToday / stats.totalEmployees) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="flex h-screen bg-[#f4f6fb] overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header user={user} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 pb-16">
          <div className="max-w-7xl mx-auto space-y-5">
            {/* Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.back()}
                  className="p-2 bg-white rounded-xl border border-slate-200 text-slate-500 hover:text-blue-600"
                >
                  ←
                </button>
                <div>
                  <h1 className="text-2xl font-black text-slate-900">Attendance Management</h1>
                  <p className="text-xs sm:text-sm text-slate-500">View and mark employee attendance</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={loadData}
                  disabled={refreshing}
                  className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {refreshing ? "Refreshing..." : "Refresh"}
                </button>
                <Link
                  href="/attendance/monthly-summary"
                  className="px-3.5 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700"
                >
                  Monthly Summary
                </Link>
              </div>
            </div>

            {/* Role Navigation Pills */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-2 flex flex-wrap gap-1.5">
              {ROLE_TABS.map((tab) => (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    tab.active
                      ? "bg-slate-100 text-slate-900"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
                  {tab.label}
                </Link>
              ))}
            </div>

            {/* 5 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <div className="text-xs font-semibold text-slate-500">Total Employees</div>
                <div className="text-2xl font-black text-slate-900 mt-1">{stats.totalEmployees}</div>
                <div className="text-[11px] text-emerald-600 font-semibold mt-1">Active roster</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <div className="text-xs font-semibold text-slate-500">Present Today</div>
                <div className="text-2xl font-black text-emerald-700 mt-1">{stats.presentToday}</div>
                <div className="text-[11px] text-slate-500 mt-1">{attendanceRate}% Attendance rate</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <div className="text-xs font-semibold text-slate-500">Absent Today</div>
                <div className="text-2xl font-black text-rose-600 mt-1">{stats.absentToday}</div>
                <div className="text-[11px] text-slate-500 mt-1">No punch / Absent</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <div className="text-xs font-semibold text-slate-500">On Leave</div>
                <div className="text-2xl font-black text-amber-600 mt-1">{stats.pendingLeavesCount}</div>
                <div className="text-[11px] text-slate-500 mt-1">Pending leave requests</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <div className="text-xs font-semibold text-slate-500">Quick Mark</div>
                <Link
                  href="/attendance"
                  className="inline-block mt-2 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
                >
                  Mark Attendance →
                </Link>
              </div>
            </div>

            {/* Bottom 2-Column Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Role-wise Breakdown */}
              <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-slate-900">Role-wise Breakdown</h2>
                  <Link href="/attendance" className="text-xs font-semibold text-blue-600 hover:underline">
                    View Details
                  </Link>
                </div>
                <div className="space-y-3">
                  {ROLE_TABS.slice(1, 7).map((role) => (
                    <Link
                      key={role.href}
                      href={role.href}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${role.dot}`} />
                        <span className="text-xs font-semibold text-slate-800">{role.label}</span>
                      </div>
                      <span className="text-xs font-semibold text-blue-600">Open →</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Right: Today's Quick Attendance */}
              <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900">Today&apos;s Quick Attendance</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search..."
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {["All", "Present", "Absent"].map((s) => (
                      <button
                        key={s}
                        onClick={() => setStatusFilter(s)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          statusFilter === s
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase">
                        <th className="px-4 py-3">Employee Name</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Check-In</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredActivity.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                            No attendance records found
                          </td>
                        </tr>
                      ) : (
                        filteredActivity.map((row, idx) => (
                          <tr key={`${row.id}-${idx}`} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-semibold text-slate-800">{row.name}</td>
                            <td className="px-4 py-3 text-slate-600">{row.dept}</td>
                            <td className="px-4 py-3 text-slate-600">{row.clockIn}</td>
                            <td className="px-4 py-3">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}
