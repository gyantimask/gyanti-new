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
  BiChevronLeft,
  BiChevronRight,
  BiDownload,
  BiFile,
  BiPrinter,
  BiRefresh,
  BiSearch,
} from "react-icons/bi";

const ROLE_TABS = [
  { label: "Dashboard", href: "/attendance/dashboard", dot: "bg-blue-600" },
  { label: "Daily Attendance", href: "/attendance", dot: "bg-teal-600" },
  { label: "All Employees", href: "/attendance/all", dot: "bg-slate-800" },
  { label: "Drivers", href: "/attendance/drivers", dot: "bg-sky-500" },
  { label: "Team Leaders", href: "/attendance/team-leaders", dot: "bg-emerald-500" },
  { label: "Accountants", href: "/attendance/accountants", dot: "bg-amber-500" },
  { label: "Staff", href: "/attendance/staff", dot: "bg-slate-600" },
  { label: "Incharge", href: "/attendance/incharge", dot: "bg-violet-500" },
  { label: "Admin", href: "/attendance/admin", dot: "bg-rose-500" },
  { label: "Payroll & Payslips", href: "/payroll", dot: "bg-indigo-600", active: true },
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

function PayrollContent() {
  const router = useRouter();
  const { user, loading: authLoading } = useSession();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [employees, setEmployees] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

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
        const list = empData.employees.filter((e) => {
          if (seen.has(e.id)) return false;
          seen.add(e.id);
          return true;
        });
        setEmployees(list);
        if (list.length > 0 && !selectedEmpId) {
          setSelectedEmpId(list[0].id);
        }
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
      console.error("Error loading payroll data:", err);
    } finally {
      setLoading(false);
    }
  }, [user, month, year, selectedEmpId]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      const r = Number(user.role);
      if (![5, 4, 3].includes(r)) {
        router.push("/dashboard");
        return;
      }
      fetchData();
    }
  }, [user, authLoading, router, fetchData]);

  const totalDays = useMemo(() => new Date(year, month, 0).getDate(), [year, month]);

  const rows = useMemo(() => {
    return employees.map((emp) => {
      const daysObj = attendanceMap[emp.id] || {};
      let present = 0, absent = 0, halfDay = 0, leave = 0;
      Object.values(daysObj).forEach((raw) => {
        const s = String(raw || "").toLowerCase();
        if (s === "present" || s === "p") present++;
        else if (s === "absent" || s === "a") absent++;
        else if (s === "half day" || s === "half_day" || s === "hd") halfDay++;
        else if (s === "leave" || s === "l") leave++;
      });
      const payableDays = present + leave + halfDay * 0.5;
      const baseSalary = Number(emp.salary || emp.monthly_salary || 18000);
      const perDayRate = totalDays > 0 ? baseSalary / totalDays : 0;
      const netPayable = Math.round(perDayRate * payableDays);
      const deductions = Math.max(0, baseSalary - netPayable);

      return {
        ...emp,
        present,
        absent,
        halfDay,
        leave,
        payableDays,
        baseSalary,
        perDayRate,
        netPayable,
        deductions,
      };
    });
  }, [employees, attendanceMap, totalDays]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const rLabel = ROLE_META[Number(r.role)]?.label?.toLowerCase() || "";
      return (
        String(r.name || "").toLowerCase().includes(q) ||
        String(r.emp_code || "").toLowerCase().includes(q) ||
        rLabel.includes(q)
      );
    });
  }, [rows, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const activeEmp = useMemo(
    () => rows.find((r) => r.id === selectedEmpId) || paginated[0] || null,
    [rows, selectedEmpId, paginated]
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

  const formatINR = (num) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num || 0);

  const handleExportCSV = () => {
    const headers = ["Employee", "Emp Code", "Role", "Payable Days", "Total Days", "Monthly Salary", "Net Payable"];
    const csvRows = filtered.map((r) => [
      r.name,
      r.emp_code || r.id,
      ROLE_META[Number(r.role)]?.label || "Employee",
      r.payableDays,
      totalDays,
      r.baseSalary,
      r.netPayable,
    ]);
    const csv = [headers, ...csvRows].map((row) => row.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll_summary_${MONTHS[month - 1]}_${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getInitials = (name = "") =>
    name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "EM";

  if (authLoading) return <LoadingFallback />;
  if (!user) return null;

  return (
    <div className="flex h-screen bg-[#f4f6fb] font-sans">
      <div className="print:hidden">
        <Sidebar activePage="Attendance" />
      </div>

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0 print:hidden">
          <Header user={user} />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-7 pb-16 bg-[#f4f6fb] print:bg-white">
          <div className="max-w-[1440px] mx-auto space-y-5">

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-3">
                <Link
                  href="/attendance/dashboard"
                  className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 shadow-sm"
                >
                  <BiArrowBack className="w-4 h-4" />
                </Link>
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                    Attendance Management
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Payroll &amp; Salary Payslip Preview
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 shadow-sm">
                  <BiCalendar className="w-4 h-4 text-slate-500" />
                  {MONTHS[month - 1]} {year}
                </div>
                <button
                  onClick={fetchData}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm cursor-pointer"
                >
                  <BiRefresh className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {/* Role Pill Bar */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-2 overflow-x-auto print:hidden">
              <div className="flex items-center gap-1 min-w-max">
                {ROLE_TABS.map((tab) => (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      tab.active
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
                    {tab.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Main 2-Column Layout */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">

              {/* Left: Payroll Sheet */}
              <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden print:hidden">
                <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {MONTHS[month - 1]} {year} Payroll Sheet
                    </h2>
                    <p className="text-xs text-slate-500">
                      Showing {paginated.length} of {filtered.length} Employees
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <BiSearch className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search employee or role..."
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setPage(1);
                        }}
                        className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 w-44 focus:outline-none"
                      />
                    </div>

                    <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                      <button onClick={prevMonth} className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer">
                        <BiChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-2 text-xs font-semibold text-slate-700">
                        {MONTHS[month - 1].slice(0, 3)} {year}
                      </span>
                      <button onClick={nextMonth} className="p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer">
                        <BiChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={handleExportCSV}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <BiDownload className="w-4 h-4" />
                      Export
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                        <th className="py-3 px-4">Employee Name</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3 text-center">Payable Days</th>
                        <th className="py-3 px-3 text-right">Monthly Salary</th>
                        <th className="py-3 px-3 text-right">Net Payable</th>
                        <th className="py-3 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400">
                            Loading payroll...
                          </td>
                        </tr>
                      ) : paginated.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400">
                            No employees found.
                          </td>
                        </tr>
                      ) : (
                        paginated.map((emp) => {
                          const rMeta = ROLE_META[Number(emp.role)] || { label: "Employee", badge: "bg-slate-100 text-slate-600 border-slate-200" };
                          const isSelected = activeEmp?.id === emp.id;
                          return (
                            <tr
                              key={emp.id}
                              onClick={() => setSelectedEmpId(emp.id)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? "bg-blue-50/60" : "hover:bg-slate-50/70"
                              }`}
                            >
                              <td className="py-2.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[11px] font-bold shrink-0">
                                    {getInitials(emp.name)}
                                  </div>
                                  <div>
                                    <div className="font-semibold text-slate-800">{emp.name}</div>
                                    <div className="text-[11px] text-slate-400">#{emp.emp_code || emp.id}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${rMeta.badge}`}>
                                  {rMeta.label}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                                {emp.payableDays} / {totalDays}
                              </td>
                              <td className="py-2.5 px-3 text-right text-slate-600">
                                {formatINR(emp.baseSalary)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                                {formatINR(emp.netPayable)}
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEmpId(emp.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  <BiFile className="w-3.5 h-3.5" />
                                  Payslip
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div>
                    Showing {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1}-
                    {Math.min(page * pageSize, filtered.length)} of {filtered.length} records
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      Prev
                    </button>
                    <span className="px-2.5 py-1 font-semibold text-slate-700">
                      {page} / {totalPages}
                    </span>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Salary Payslip Preview */}
              <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden print:border-0 print:shadow-none">
                <div className="h-1.5 bg-[#1e3a8a] w-full" />
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 mb-4">
                    <div>
                      <h2 className="text-base sm:text-lg font-extrabold text-[#1e3a8a]">
                        Gyanti Multiservices Private Limited
                      </h2>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        DSS 53, First Floor, Sector 9A, Gurugram 122001, Haryana
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#1e3a8a] overflow-hidden text-center shrink-0">
                      <div className="bg-[#1e3a8a] text-white text-[10px] font-bold px-3 py-1 tracking-wider">
                        SALARY PAYSLIP
                      </div>
                      <div className="text-[11px] font-semibold text-slate-800 px-3 py-1 bg-white">
                        {MONTHS[month - 1]} {year}
                      </div>
                    </div>
                  </div>

                {!activeEmp ? (
                  <div className="py-16 text-center text-sm text-slate-400">
                    Select an employee from the payroll sheet to preview payslip.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <div className="text-xs font-bold text-slate-800 mb-2">Employee Details</div>
                      <div className="grid grid-cols-3 gap-2.5 text-xs bg-slate-50/70 p-3 rounded-lg border border-slate-100">
                        <div>
                          <div className="text-[10px] text-slate-500">Employee Name:</div>
                          <div className="font-bold text-slate-900">{activeEmp.name}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Employee ID:</div>
                          <div className="font-bold text-slate-900">#{activeEmp.emp_code || activeEmp.id}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Designation:</div>
                          <div className="font-bold text-slate-900">{ROLE_META[Number(activeEmp.role)]?.label || "Employee"}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Location:</div>
                          <div className="font-bold text-slate-900">{activeEmp.station_name || "N/A"}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Pay Period:</div>
                          <div className="font-bold text-slate-900">{MONTHS[month - 1]} {year}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">Total Days:</div>
                          <div className="font-bold text-slate-900">{totalDays}</div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-700 mb-2">
                        Attendance Breakdown (Rule: P=1, L=1, HD=0.5, A=0)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="text-slate-500">Present</div>
                          <div className="font-bold text-slate-900">{activeEmp.present} Days</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="text-slate-500">Paid Leave</div>
                          <div className="font-bold text-slate-900">{activeEmp.leave} Days</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="text-slate-500">Half Day</div>
                          <div className="font-bold text-slate-900">{activeEmp.halfDay} Days</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="text-slate-500">Absent</div>
                          <div className="font-bold text-slate-900">{activeEmp.absent} Days</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 sm:col-span-2">
                          <div className="text-emerald-700 font-medium">Total Payable Days</div>
                          <div className="font-bold text-emerald-800">{activeEmp.payableDays} / {totalDays} Days</div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                      <div className="font-semibold text-slate-800">Earnings &amp; Salary Calculation</div>
                      <div className="flex justify-between text-slate-600">
                        <span>Basic Monthly Salary</span>
                        <span className="font-semibold text-slate-900">{formatINR(activeEmp.baseSalary)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Per Day Rate ({formatINR(activeEmp.baseSalary)} / {totalDays})</span>
                        <span className="font-semibold text-slate-900">{formatINR(activeEmp.perDayRate)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Deductions (Unpaid / Absent)</span>
                        <span className="font-semibold text-rose-600">-{formatINR(activeEmp.deductions)}</span>
                      </div>
                      <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-sm font-extrabold">
                        <span className="text-slate-900">Net Payable Salary</span>
                        <span className="text-emerald-600 text-lg">{formatINR(activeEmp.netPayable)}</span>
                      </div>
                    </div>

                    <div className="pt-6 mt-4 border-t border-slate-200 grid grid-cols-2 gap-6 text-center text-[11px] text-slate-600">
                      <div className="pt-4 border-t border-slate-300">Authorized Signatory</div>
                      <div className="pt-4 border-t border-slate-300">Employee Signature</div>
                    </div>
                    <div className="text-center text-[10px] text-slate-400 pt-1">
                      System Generated Payslip • Gyanti Multiservices Private Limited
                    </div>

                    <div className="pt-2 flex gap-2 print:hidden">
                      <button
                        onClick={() => window.print()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 shadow-sm cursor-pointer"
                      >
                        <BiPrinter className="w-4 h-4" />
                        Print / Download PDF
                      </button>
                    </div>
                  </div>
                )}
                </div>
              </div>

            </div>
          </div>
        </main>

        <div className="flex-shrink-0 print:hidden">
          <Footer />
        </div>
      </div>
    </div>
  );
}

export default function PayrollPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <PayrollContent />
    </Suspense>
  );
}
