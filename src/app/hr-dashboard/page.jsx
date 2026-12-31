"use client";
import { useSession } from "@/context/SessionContext";
import Footer from "components/Footer";
import Header from "components/Header";
import Sidebar from "components/sidebar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";
import {
  BiCalendar,
  BiCalendarMinus,
  BiChart,
  BiCheckCircle,
  BiGroup,
  BiMoney,
  BiSend,
  BiUser,
  BiUserPlus,
  BiWallet,
} from "react-icons/bi";

// ─── Skeleton ───────────────────────────────────────────────────────────────
const DashboardSkeleton = () => (
  <div className="flex h-screen bg-[#f4f6fb]">
    <div className="hidden lg:block w-64 bg-white border-r border-slate-200 animate-pulse" />
    <div className="flex-1 flex flex-col">
      <div className="h-16 bg-white border-b border-slate-200 animate-pulse" />
      <div className="flex-1 p-6 overflow-auto space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-80 bg-slate-200 rounded-xl animate-pulse" />
          <div className="lg:col-span-5 h-80 bg-slate-200 rounded-xl animate-pulse" />
        </div>
        <div className="h-64 bg-slate-200 rounded-xl animate-pulse" />
      </div>
    </div>
  </div>
);

// ─── Mock Chart Data (Replace with API data when ready) ─────────────────────
const TREND_DATA = [
  { day: 1, bar: 22, type: "present", line: 68 },
  { day: 2, bar: 14, type: "present", line: 63 },
  { day: 3, bar: 17, type: "present", line: 60 },
  { day: 4, bar: 19, type: "present", line: 65 },
  { day: 5, bar: 13, type: "present", line: 66 },
  { day: 6, bar: 30, type: "absent", line: 54 },
  { day: 7, bar: 10, type: "half", line: 45 },
  { day: 8, bar: 29, type: "present", line: 70 },
  { day: 9, bar: 14, type: "present", line: 69 },
  { day: 10, bar: 18, type: "present", line: 63 },
  { day: 11, bar: 13, type: "present", line: 71 },
  { day: 12, bar: 16, type: "present", line: 71 },
  { day: 13, bar: 34, type: "absent", line: 68 },
  { day: 14, bar: 11, type: "half", line: 46 },
  { day: 15, bar: 14, type: "present", line: 58 },
  { day: 16, bar: 29, type: "present", line: 62 },
  { day: 17, bar: 14, type: "present", line: 64 },
  { day: 18, bar: 27, type: "present", line: 66 },
  { day: 19, bar: 14, type: "present", line: 45 },
  { day: 20, bar: 30, type: "present", line: 76 },
  { day: 21, bar: 10, type: "half", line: 34 },
  { day: 22, bar: 14, type: "present", line: 45 },
  { day: 23, bar: 29, type: "present", line: 78 },
  { day: 24, bar: 16, type: "present", line: 66 },
  { day: 25, bar: 18, type: "present", line: 64 },
];

const INITIAL_LEAVES = [
  { id: 1, name: "Rahul Verma", initials: "RV", color: "bg-blue-100 text-blue-700", time: "Dec 29 at 10:30 AM", type: "Sick Leave", status: "pending" },
  { id: 2, name: "Priya Patel", initials: "PP", color: "bg-emerald-100 text-emerald-700", time: "Dec 29 at 10:35 AM", type: "Casual Leave", status: "pending" },
  { id: 3, name: "Aanesi Sharma", initials: "AS", color: "bg-amber-100 text-amber-700", time: "Dec 29 at 11:10 AM", type: "Casual Leave", status: "pending" },
];

const RECENT_ACTIVITY = [
  { id: "22950", name: "Rahul Verma", dept: "Productivity", clockIn: "9:00 - 1:15 PM", status: "On Time" },
  { id: "22967", name: "Priya Patel", dept: "Productivity", clockIn: "8:30 - 1:45 PM", status: "Late - 20m" },
  { id: "23480", name: "Asneel Sharma", dept: "Accounting", clockIn: "8:00 - 1:20 PM", status: "Half Day" },
  { id: "23441", name: "Mainul Kerma", dept: "Administrator", clockIn: "9:00 - 1:00 PM", status: "Absent" },
];

const STATUS_BADGE = {
  "On Time": "bg-emerald-50 text-emerald-700 border border-emerald-200",
  "Late - 20m": "bg-amber-50 text-amber-700 border border-amber-200",
  "Half Day": "bg-yellow-50 text-yellow-700 border border-yellow-200",
  Absent: "bg-rose-50 text-rose-700 border border-rose-200",
};

// ─── Trend Chart Component (Pure SVG, Responsive) ───────────────────────────
const AttendanceTrendChart = () => {
  const width = 620;
  const height = 210;
  const padL = 28;
  const padR = 12;
  const padT = 16;
  const padB = 26;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const stepX = chartW / (TREND_DATA.length - 1);

  const linePoints = TREND_DATA.map((d, i) => ({
    x: padL + i * stepX,
    y: padT + chartH - (d.line / 100) * chartH,
  }));

  const linePath = linePoints
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = linePoints[i - 1];
      const cx = (prev.x + p.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(" ");

  const areaPath = `${linePath} L ${linePoints[linePoints.length - 1].x} ${padT + chartH} L ${linePoints[0].x} ${padT + chartH} Z`;

  const barColor = (type) => {
    if (type === "absent") return "#f07167";
    if (type === "half") return "#f4a261";
    return "#5e72e4";
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[15px] font-bold text-slate-800">
          Attendance &amp; Productivity Trend (Dec 2026)
        </h2>
      </div>

      <div className="relative flex-1 w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 min-w-[460px]">
          <defs>
            <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {[0, 25, 50, 75, 100].map((val) => {
            const y = padT + chartH - (val / 100) * chartH;
            return (
              <g key={val}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
                  {val}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          <path d={areaPath} fill="url(#trendArea)" />

          {/* Vertical Bars */}
          {TREND_DATA.map((d, i) => {
            const x = padL + i * stepX - 4.5;
            const bH = (d.bar / 100) * chartH;
            const y = padT + chartH - bH;
            return (
              <rect
                key={d.day}
                x={x}
                y={y}
                width="9"
                height={bH}
                rx="2.5"
                fill={barColor(d.type)}
                opacity="0.9"
              />
            );
          })}

          {/* Smooth Line */}
          <path d={linePath} fill="none" stroke="#4f6bd6" strokeWidth="2" strokeLinecap="round" />

          {/* Highlight dot on Day 14 */}
          <circle
            cx={linePoints[13].x}
            cy={linePoints[13].y}
            r="4.5"
            fill="#4f6bd6"
            stroke="#ffffff"
            strokeWidth="2"
          />

          {/* Floating Tooltip Callout */}
          <g transform={`translate(${linePoints[13].x + 12}, ${linePoints[13].y - 54})`}>
            <rect width="92" height="40" rx="8" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
            <text x="10" y="17" fontSize="11" fontWeight="700" fill="#1e293b">
              Present
            </text>
            <text x="10" y="31" fontSize="9.5" fontWeight="600" fill="#10b981">
              +14 this month
            </text>
          </g>

          {/* X-Axis Day Labels */}
          {TREND_DATA.map((d, i) => (
            <text
              key={d.day}
              x={padL + i * stepX}
              y={height - 8}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
            >
              {d.day}
            </text>
          ))}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 pt-2 text-xs text-slate-600 font-medium">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#5e72e4]" />
          Present
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#f07167]" />
          Absent
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#f4a261]" />
          Half-day
        </span>
      </div>
    </div>
  );
};

// ─── Main Dashboard Content ───────────────────────────────────────────────────
const HRDashboardContent = () => {
  const { user: sessionUser, loading } = useSession();
  const router = useRouter();
  const [activePage, setActivePage] = useState("HR Dashboard");
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    totalPayroll: 0,
    pendingLeavesCount: 0,
    recentActivity: [],
  });

  useEffect(() => {
    if (!sessionUser) return;
    fetch("/api/hr-dashboard")
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && res.data) {
          setStats(res.data);
          setLeaveRequests(res.data.pendingLeaves || []);
        }
      })
      .catch((err) => console.error("HR stats fetch error:", err));
  }, [sessionUser]);

  useEffect(() => {
    if (loading) return;
    if (!sessionUser) {
      router.push("/login");
      return;
    }
    const userRole = Number(sessionUser.role);
    if (![5, 4, 3].includes(userRole)) {
      router.push("/dashboard");
    }
  }, [sessionUser, router, loading]);

  const handleLeaveAction = (id, status) => {
    setLeaveRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  if (loading) return <DashboardSkeleton />;
  if (!sessionUser) return null;

  const userRole = Number(sessionUser.role);
  if (![5, 4, 3].includes(userRole)) {
    return (
      <div className="flex h-screen bg-[#f4f6fb] items-center justify-center p-4">
        <div className="text-center bg-white p-8 rounded-2xl shadow-lg border border-slate-100 max-w-sm w-full">
          <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M5.07 19H19a2 2 0 001.73-3L13.73 4a2 2 0 00-3.46 0L3.27 16a2 2 0 001.8 3z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">Access Denied</h1>
          <p className="text-slate-500 text-sm mb-5">
            You don&apos;t have permission to access the HR Dashboard.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const moduleLinks = [
    { title: "Salary Management", href: "/salary-management", icon: BiMoney, color: "text-emerald-600 bg-emerald-50" },
    { title: "Manual Salary", href: "/manual-salary", icon: BiWallet, color: "text-violet-600 bg-violet-50" },
    { title: "Advances", href: "/advances", icon: BiMoney, color: "text-amber-600 bg-amber-50" },
    { title: "Payment Release", href: "/payment-release", icon: BiSend, color: "text-rose-600 bg-rose-50" },
    { title: "Attendance", href: "/attendance", icon: BiCheckCircle, color: "text-emerald-600 bg-emerald-50" },
    { title: "Monthly Summary", href: "/attendance/monthly-summary", icon: BiCalendar, color: "text-sky-600 bg-sky-50" },
    { title: "Leave Management", href: "/leave", icon: BiCalendarMinus, color: "text-violet-600 bg-violet-50" },
    { title: "Leave History", href: "/leave-history", icon: BiCalendar, color: "text-amber-600 bg-amber-50" },
    { title: "My Salary", href: "/my-salary", icon: BiUser, color: "text-blue-600 bg-blue-50" },
    { title: "Employee Reports", href: "/employee-reports", icon: BiChart, color: "text-emerald-600 bg-emerald-50" },
    { title: "HR Letters", href: "/hr-letters", icon: BiSend, color: "text-indigo-600 bg-indigo-50" },
    { title: "Generate Payslips", href: "/payslip-generation", icon: BiSend, color: "text-blue-600 bg-blue-50" },
    { title: "Attendance Reports", href: "/attendance-reports", icon: BiCalendar, color: "text-violet-600 bg-violet-50" },
    { title: "Employee Directory", href: "/employee-directory", icon: BiGroup, color: "text-emerald-600 bg-emerald-50" },
  ];

  return (
    <div className="flex h-screen bg-[#f4f6fb] font-sans">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0">
          <Header user={sessionUser} />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-7 lg:py-6 pb-12">
          <div className="max-w-[1440px] mx-auto space-y-5">

            {/* ── Row 1: Top 4 KPI Cards ── */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Employees */}
              <Link
                href="/employee-directory"
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-600">Total Employees</span>
                  <BiGroup className="w-5 h-5 text-blue-600" />
                </div>
                <p className="text-3xl font-extrabold text-slate-900 tracking-tight">{stats.totalEmployees}</p>
                <p className="text-xs font-semibold text-emerald-600 mt-1.5">Active employees</p>
              </Link>

              {/* Present Today */}
              <Link
                href="/attendance"
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 hover:border-emerald-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-600">Present Today</span>
                  <BiCheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <p className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {stats.presentToday} <span className="text-base font-medium text-slate-400">/ {stats.totalEmployees}</span>
                </p>
                <p className="text-xs mt-1.5">
                  <span className="font-medium text-slate-500">
                    {stats.totalEmployees > 0 ? Math.round((stats.presentToday / stats.totalEmployees) * 100) : 0}% Attendance
                  </span>
                </p>
              </Link>

              {/* On Leave / Absent */}
              <Link
                href="/leave-history"
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 hover:border-rose-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-600">On Leave / Absent</span>
                  <BiCalendarMinus className="w-5 h-5 text-rose-500" />
                </div>
                <p className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {stats.pendingLeavesCount} <span className="text-sm font-medium text-slate-500">Pending Leaves</span>
                </p>
                <p className="text-xs font-semibold mt-1.5">
                  <span className="text-rose-500">{stats.absentToday} Absent Today</span>
                </p>
              </Link>

              {/* Monthly Payroll */}
              <Link
                href="/salary-management"
                className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-600">Monthly Payroll (Est.)</span>
                  <BiWallet className="w-5 h-5 text-slate-600" />
                </div>
                <p className="text-2xl xl:text-[26px] font-extrabold text-slate-900 tracking-tight">
                  ₹{Number(stats.totalPayroll || 0).toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-slate-500 mt-1.5">
                  Total Monthly Base Salary
                </p>
              </Link>
            </section>

            {/* ── Row 2: Trend Chart + Quick Actions & Pending Approvals ── */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left: Chart */}
              <div className="lg:col-span-7">
                <AttendanceTrendChart />
              </div>

              {/* Right: Quick Actions & Pending Leave Requests */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col">
                <h2 className="text-[15px] font-bold text-slate-800 mb-3.5">
                  Quick Actions &amp; Pending Approvals
                </h2>

                {/* Action Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5">
                  <Link
                    href="/employee-directory"
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:border-blue-300 transition-colors"
                  >
                    <BiUserPlus className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">Add Employee</span>
                  </Link>
                  <Link
                    href="/attendance"
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:border-emerald-300 transition-colors"
                  >
                    <BiCheckCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">Bulk Attendance</span>
                  </Link>
                  <Link
                    href="/salary-management"
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:border-indigo-300 transition-colors"
                  >
                    <BiMoney className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">Process Payroll</span>
                  </Link>
                </div>

                {/* Pending Leave Requests */}
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-slate-700">Pending Leave Requests</h3>
                  <Link href="/leave-history" className="text-[11px] font-semibold text-blue-600 hover:underline">
                    View All
                  </Link>
                </div>

                <div className="divide-y divide-slate-100 flex-1">
                  {leaveRequests.map((req, idx) => (
                    <div key={`${req.id}-${idx}`} className="py-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${req.color}`}>
                          {req.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{req.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{req.time}</p>
                        </div>
                      </div>

                      <span className="hidden sm:inline-block text-[11px] font-medium text-slate-600 shrink-0">
                        {req.type}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {req.status === "pending" ? (
                          <>
                            <button
                              onClick={() => handleLeaveAction(req.id, "approved")}
                              className="px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50/60 text-emerald-700 text-[11px] font-semibold hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleLeaveAction(req.id, "rejected")}
                              className="px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50/60 text-rose-600 text-[11px] font-semibold hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize ${req.status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                              }`}
                          >
                            {req.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ── Row 3: Recent Activity & Attendance Alerts Table ── */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-slate-800">
                  Recent Activity &amp; Attendance Alerts
                </h2>
                <Link
                  href="/attendance/monthly-summary"
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Full Report →
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-5">Employee ID</th>
                      <th className="py-3 px-5">Name</th>
                      <th className="py-3 px-5">Department</th>
                      <th className="py-3 px-5">Clock-In</th>
                      <th className="py-3 px-5">Status</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {(stats.recentActivity.length > 0 ? stats.recentActivity : RECENT_ACTIVITY).map((row, idx) => (
                      <tr key={`${row.id}-${idx}`} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-5 font-semibold text-slate-700">{row.id}</td>
                        <td className="py-3.5 px-5 font-medium text-slate-800">{row.name}</td>
                        <td className="py-3.5 px-5 text-slate-600">{row.dept}</td>
                        <td className="py-3.5 px-5 text-slate-600">{row.clockIn}</td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE[row.status] ?? "bg-slate-100 text-slate-700"
                              }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <Link
                            href="/attendance/monthly-summary"
                            className="inline-flex items-center px-3 py-1 rounded-md border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* ── Row 4: All HR Module Shortcuts (Preserves Every Existing Route) ── */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
              <h2 className="text-sm font-bold text-slate-800 mb-3.5">All HR &amp; Payroll Modules</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {moduleLinks.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <Link
                      key={mod.href + mod.title}
                      href={mod.href}
                      className="flex flex-col items-center text-center gap-2 p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-slate-50/70 transition-all"
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${mod.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-700 leading-tight">
                        {mod.title}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>

            <Footer />
          </div>
        </main>
      </div>
    </div>
  );
};

// ─── Error Boundary ───────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, info) {
    console.error("Dashboard error:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen bg-[#f4f6fb] items-center justify-center p-4">
          <div className="text-center bg-white p-8 rounded-2xl shadow-lg max-w-sm w-full">
            <h1 className="text-xl font-bold text-rose-600 mb-2">Something went wrong</h1>
            <p className="text-slate-500 text-sm mb-5">
              There was an error loading the dashboard.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ─── Default Export ───────────────────────────────────────────────────────────
export default function HRDashboard() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<DashboardSkeleton />}>
        <HRDashboardContent />
      </Suspense>
    </ErrorBoundary>
  );
}
