// src/app/attendance/all/page.jsx
"use client";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/sidebar";
import { useSession } from "@/context/SessionContext";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  BiArrowBack,
  BiCalendar,
  BiCheckCircle,
  BiChevronLeft,
  BiChevronRight,
  BiDownload,
  BiPlus,
  BiRefresh,
  BiSearch,
} from "react-icons/bi";

const ROLE_TABS = [
  { label: "Dashboard", href: "/attendance/dashboard", dot: "bg-blue-600" },
  { label: "Daily Attendance", href: "/attendance", dot: "bg-teal-600" },
  { label: "All Employees", href: "/attendance/all", dot: "bg-slate-800", active: true },
  { label: "Drivers", href: "/attendance/drivers", dot: "bg-sky-500" },
  { label: "Team Leaders", href: "/attendance/team-leaders", dot: "bg-emerald-500" },
  { label: "Accountants", href: "/attendance/accountants", dot: "bg-amber-500" },
  { label: "Staff", href: "/attendance/staff", dot: "bg-slate-600" },
  { label: "Incharge", href: "/attendance/incharge", dot: "bg-violet-500" },
  { label: "Admin", href: "/attendance/admin", dot: "bg-rose-500" },
  { label: "Payroll & Payslips", href: "/payroll", dot: "bg-indigo-600" },
  { label: "Activity Logs", href: "/attendance/activity-logs", dot: "bg-indigo-500" },
];

const ROLE_META = {
  1: { label: "Staff", badge: "bg-slate-100 text-slate-700 border-slate-200" },
  2: { label: "Incharge", badge: "bg-violet-50 text-violet-700 border-violet-200" },
  3: { label: "Team Leader", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  4: { label: "Accountant", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  5: { label: "Admin", badge: "bg-rose-50 text-rose-700 border-rose-200" },
  6: { label: "Driver", badge: "bg-sky-50 text-sky-700 border-sky-200" },
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function LoadingFallback() {
  return (
    <div className="flex h-screen bg-[#f4f6fb]">
      <div className="hidden lg:block w-64 bg-white border-r border-slate-200 animate-pulse" />
      <div className="flex-1 flex flex-col">
        <div className="h-16 bg-white border-b border-slate-200 animate-pulse" />
        <div className="flex-1 p-6 space-y-4">
          <div className="h-14 bg-slate-200 rounded-xl animate-pulse" />
          <div className="h-96 bg-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function AllAttendanceContent() {
  const router = useRouter();
  const { user, loading: authLoading } = useSession();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [employees, setEmployees] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const pageSize = 10;

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const [empRes, repRes] = await Promise.all([
        fetch("/api/attendance/employees"),
        fetch(`/api/attendance/reports?month=${month}&year=${year}&daily=true`),
      ]);

      const empData = await empRes.json();
      if (empData.success && Array.isArray(empData.employees)) {
        const seen = new Set();
        setEmployees(
          empData.employees.filter((e) => {
            if (seen.has(e.id)) return false;
            seen.add(e.id);
            return true;
          })
        );
      } else {
        setEmployees([]);
      }

      if (repRes.ok) {
        const repData = await repRes.json();
        const map = {};
        const records = repData.records || repData.data || [];
        if (Array.isArray(records)) {
          records.forEach((r) => {
            const empId = r.employee_id || r.emp_id;
            const dStr = r.attendance_date || r.date;
            if (!empId || !dStr) return;
            const day = new Date(dStr).getDate();
            if (!map[empId]) map[empId] = {};
            map[empId][day] = r.status;
          });
        }
        setAttendanceMap(map);
      }
    } catch (err) {
      console.error("Error loading all attendance:", err);
      showToast("error", "Failed to load attendance data");
    } finally {
      setLoading(false);
    }
  }, [user, month, year]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      if (Number(user.role) === 1) {
        router.push("/dashboard");
        return;
      }
      fetchData();
    }
  }, [user, authLoading, router, fetchData]);

  const daysInMonth = useMemo(() => new Date(year, month, 0).getDate(), [year, month]);
  const daysList = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const d = i + 1;
        const dt = new Date(year, month - 1, d);
        const dow = dt.getDay();
        return { day: d, label: DAY_NAMES[dow], isWeekend: dow === 0 };
      }),
    [year, month, daysInMonth]
  );

  const prevMonth = () => {
    setPage(1);
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    setPage(1);
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  };

  const getBadge = (empId, day, isWeekend) => {
    const raw = attendanceMap[empId]?.[day];
    if (raw) {
      const s = String(raw).toLowerCase();
      if (s === "present" || s === "p") return { code: "P", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };
      if (s === "absent" || s === "a") return { code: "A", cls: "bg-rose-50 text-rose-700 border-rose-200" };
      if (s === "half day" || s === "half_day" || s === "leave" || s === "l")
        return { code: "L", cls: "bg-amber-50 text-amber-700 border-amber-200" };
    }
    if (isWeekend) return { code: "H", cls: "bg-blue-50 text-blue-600 border-blue-200" };
    return { code: "—", cls: "bg-slate-50 text-slate-300 border-slate-100" };
  };

  const getSummary = (empId) => {
    let p = 0, a = 0, l = 0, h = 0;
    daysList.forEach(({ day, isWeekend }) => {
      const { code } = getBadge(empId, day, isWeekend);
      if (code === "P") p++;
      else if (code === "A") a++;
      else if (code === "L") l++;
      else if (code === "H") h++;
    });
    const working = p + a + l;
    const rate = working > 0 ? Math.round((p / working) * 100) : 0;
    return { p, a, l, h, rate };
  };

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((e) => {
      const matchSearch =
        !q ||
        String(e.name || "").toLowerCase().includes(q) ||
        String(e.emp_code || "").toLowerCase().includes(q) ||
        String(e.station_name || "").toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (roleFilter !== "all" && String(e.role) !== roleFilter) return false;
      if (statusFilter !== "all") {
        const todayDay = now.getMonth() + 1 === month && now.getFullYear() === year ? now.getDate() : 1;
        const todayStatus = String(attendanceMap[e.id]?.[todayDay] || "").toLowerCase();
        if (todayStatus !== statusFilter) return false;
      }
      return true;
    });
  }, [employees, searchTerm, roleFilter, statusFilter, attendanceMap, month, year]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleMarkAllPresentToday = async () => {
    if (filtered.length === 0) return;
    setMarkingAll(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];
      const res = await fetch("/api/attendance/bulk-mark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendance_data: filtered.map((e) => ({
            employee_id: e.id,
            status: "Present",
            check_in_time: "",
            check_out_time: "",
            remarks: "Marked all present from All Employees list",
          })),
          date: todayStr,
          station_id: null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("success", `Marked ${filtered.length} employees present for today`);
        fetchData();
      } else {
        showToast("error", data.error || "Failed to mark attendance");
      }
    } catch {
      showToast("error", "Error marking bulk attendance");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleExportCSV = () => {
    const activeOnly = filtered.filter((e) => e.status === undefined || Number(e.status) === 1);
    const totalCols = 5 + daysList.length + 5;
    const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const dateCells = daysList
      .map((d) => `<th style="border:1px solid #cbd5e1;padding:4px 6px;background:#f1f5f9;text-align:center;">${d.day}</th>`)
      .join("");
    const weekCells = daysList
      .map((d) => `<th style="border:1px solid #cbd5e1;padding:3px 6px;background:#f8fafc;font-size:11px;text-align:center;">${d.label}</th>`)
      .join("");

    const bodyRows = activeOnly
      .map((e, idx) => {
        const s = getSummary(e.id);
        const rLabel = ROLE_META[Number(e.role)]?.label || "Employee";
        const dayTds = daysList
          .map((d) => {
            const code = getBadge(e.id, d.day, d.isWeekend).code;
            return `<td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${esc(code)}</td>`;
          })
          .join("");
        return `<tr>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;">${esc(e.name)}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${esc(e.emp_code || "")}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${esc(rLabel)}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;">${esc(e.station_name || "")}</td>
          ${dayTds}
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;color:#047857;">${s.p}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;color:#be123c;">${s.a}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;color:#b45309;">${s.l}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;color:#1d4ed8;">${s.h}</td>
          <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${s.rate}%</td>
        </tr>`;
      })
      .join("");

    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8" /></head>
      <body>
        <table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
          <tr>
            <th colspan="${totalCols}" style="font-size:18px;font-weight:bold;text-align:center;padding:12px;background:#1e3a8a;color:#ffffff;border:1px solid #1e3a8a;">
              ATTENDANCE SHEET &mdash; ${esc(MONTHS[month - 1].toUpperCase())} ${year}
            </th>
          </tr>
          <tr>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Sr No</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Employee Name</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Emp Code</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Role</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Station</th>
            ${dateCells}
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Present</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Absent</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Leave/Half</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Holiday</th>
            <th rowspan="2" style="border:1px solid #cbd5e1;padding:6px;background:#f1f5f9;">Rate %</th>
          </tr>
          <tr>${weekCells}</tr>
          ${bodyRows}
        </table>
      </body>
    </html>`;

    const blob = new Blob(["\uFEFF" + html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_sheet_${MONTHS[month - 1]}_${year}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getInitials = (name = "") =>
    name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "EM";

  if (authLoading) return <LoadingFallback />;
  if (!user) return null;

  return (
    <div className="flex h-screen bg-[#f4f6fb] font-sans">
      <Sidebar activePage="Attendance" />

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0">
          <Header user={user} />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-7 pb-16 bg-[#f4f6fb]">
          <div className="max-w-[1440px] mx-auto space-y-5">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link
                  href="/attendance"
                  className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 shadow-sm"
                >
                  <BiArrowBack className="w-4 h-4" />
                </Link>
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    Attendance Management
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    View and mark employee attendance
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={fetchData}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm cursor-pointer"
                >
                  <BiRefresh className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                </button>
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 shadow-sm">
                  <BiCalendar className="w-4 h-4 text-slate-500" />
                  {MONTHS[month - 1]} {year}
                </div>
                <button
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm cursor-pointer"
                >
                  <BiDownload className="w-4 h-4" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Role Navigation Pill Bar */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-2 overflow-x-auto">
              <div className="flex items-center gap-1 min-w-max">
                {ROLE_TABS.map((tab) => (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      tab.active
                        ? "bg-slate-100 text-slate-900 shadow-xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
                    {tab.label}
                  </Link>
                ))}
              </div>
            </div>

            {toast && (
              <div
                className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-medium border ${
                  toast.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {toast.text}
              </div>
            )}

            {/* Main Card */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                  <div className="relative flex-1 max-w-xs">
                    <BiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search all employees..."
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setPage(1);
                      }}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <select
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                      setPage(1);
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none"
                  >
                    <option value="all">All Roles</option>
                    <option value="6">Driver</option>
                    <option value="3">Team Leader</option>
                    <option value="4">Accountant</option>
                    <option value="1">Staff</option>
                    <option value="2">Incharge</option>
                    <option value="5">Admin</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="present">Present Today</option>
                    <option value="absent">Absent Today</option>
                    <option value="half day">Half Day / Leave</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                    <button onClick={prevMonth} className="p-2 text-slate-600 hover:bg-slate-50 rounded-l-lg cursor-pointer">
                      <BiChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-xs sm:text-sm font-semibold text-slate-700 min-w-[120px] text-center">
                      {MONTHS[month - 1]} {year}
                    </span>
                    <button onClick={nextMonth} className="p-2 text-slate-600 hover:bg-slate-50 rounded-r-lg cursor-pointer">
                      <BiChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={handleMarkAllPresentToday}
                    disabled={markingAll || filtered.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    <BiCheckCircle className="w-4 h-4 text-emerald-600" />
                    {markingAll ? "Marking..." : "Mark All Present (Today)"}
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <BiDownload className="w-4 h-4" />
                    Export CSV
                  </button>

                  <Link
                    href="/employees/add"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm"
                  >
                    <BiPlus className="w-4 h-4" />
                    Add Employee
                  </Link>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                      <th className="py-3 px-4 min-w-[250px] sticky left-0 bg-slate-50 z-10 border-r border-slate-100">
                        Employee details
                      </th>
                      {daysList.map((d) => (
                        <th
                          key={d.day}
                          className={`py-2 px-1 text-center min-w-[32px] ${d.isWeekend ? "bg-blue-50/50 text-blue-600" : ""}`}
                        >
                          <div className="text-slate-700 font-bold">{d.day}</div>
                          <div className="text-[10px] font-normal">{d.label}</div>
                        </th>
                      ))}
                      <th className="py-2 px-3 text-center min-w-[140px] border-l border-slate-100">
                        <div>Summary</div>
                        <div className="text-[10px] font-normal tracking-wider">P / A / L / H &nbsp; Rate</div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {loading ? (
                      <tr>
                        <td colSpan={daysInMonth + 2} className="py-12 text-center text-slate-400">
                          Loading employees...
                        </td>
                      </tr>
                    ) : paginated.length === 0 ? (
                      <tr>
                        <td colSpan={daysInMonth + 2} className="py-12 text-center text-slate-400">
                          No employees found.
                        </td>
                      </tr>
                    ) : (
                      paginated.map((emp) => {
                        const sum = getSummary(emp.id);
                        const rMeta = ROLE_META[Number(emp.role)] || { label: "Employee", badge: "bg-slate-100 text-slate-600 border-slate-200" };
                        return (
                          <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-2.5 px-4 sticky left-0 bg-white z-10 border-r border-slate-100">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                                    {getInitials(emp.name)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-800 truncate">{emp.name}</div>
                                    <div className="text-[11px] text-slate-400 truncate">
                                      #{emp.emp_code || emp.id}
                                    </div>
                                  </div>
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${rMeta.badge}`}>
                                  {rMeta.label}
                                </span>
                              </div>
                            </td>

                            {daysList.map((d) => {
                              const b = getBadge(emp.id, d.day, d.isWeekend);
                              return (
                                <td key={d.day} className={`py-2 px-1 text-center ${d.isWeekend ? "bg-blue-50/30" : ""}`}>
                                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md border text-[11px] font-bold ${b.cls}`}>
                                    {b.code}
                                  </span>
                                </td>
                              );
                            })}

                            <td className="py-2.5 px-3 text-center border-l border-slate-100 whitespace-nowrap font-semibold">
                              <span className="text-emerald-600">{sum.p}</span>
                              <span className="text-slate-300 mx-1">/</span>
                              <span className="text-rose-500">{sum.a}</span>
                              <span className="text-slate-300 mx-1">/</span>
                              <span className="text-amber-500">{sum.l}</span>
                              <span className="text-slate-300 mx-1">/</span>
                              <span className="text-blue-500">{sum.h}</span>
                              <span className="ml-2.5 text-slate-800 font-bold">{sum.rate}%</span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-4 py-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                <div>
                  Showing {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1}-
                  {Math.min(page * pageSize, filtered.length)} of {filtered.length} Employees
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 font-semibold text-slate-700">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

          </div>
        </main>

        <div className="flex-shrink-0">
          <Footer />
        </div>
      </div>
    </div>
  );
}

export default function AllAttendancePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AllAttendanceContent />
    </Suspense>
  );
}
