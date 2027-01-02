// src/app/attendance/page.jsx
"use client";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/sidebar";
import { useSession } from "@/context/SessionContext";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BiArrowBack,
  BiCalendar,
  BiCalendarCheck,
  BiEdit,
  BiHistory,
  BiLogIn,
  BiLogOut,
  BiRefresh,
  BiWallet,
  BiX,
} from "react-icons/bi";

const ROLE_TABS = [
  { label: "Dashboard", href: "/attendance/dashboard", dot: "bg-blue-600" },
  { label: "Daily Attendance", href: "/attendance", dot: "bg-teal-600" },
  { label: "All Employees", href: "/attendance/all", dot: "bg-slate-800" },
  { label: "Drivers", href: "/attendance/drivers", dot: "bg-sky-500" },
  { label: "Team Leaders", href: "/attendance/team-leaders", dot: "bg-emerald-500" },
  { label: "Accountants", href: "/attendance/accountants", dot: "bg-amber-500" },
  { label: "Staff", href: "/attendance/staff", dot: "bg-slate-500" },
  { label: "Incharge", href: "/attendance/incharge", dot: "bg-purple-500" },
  { label: "Admin", href: "/attendance/admin", dot: "bg-rose-500" },
  { label: "Payroll & Payslips", href: "/payroll", dot: "bg-indigo-600" },
  { label: "Activity Logs", href: "/attendance/activity-logs", dot: "bg-indigo-500" },
];

export default function AttendancePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useSession();

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stations, setStations] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState([]);
  const [currentMonthStats, setCurrentMonthStats] = useState([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [dailySalaryData, setDailySalaryData] = useState([]);
  const [salaryLoading, setSalaryLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recordsPage, setRecordsPage] = useState(1);
  const recordsPageSize = 10;
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedStation, setSelectedStation] = useState("");
  const [showMarkModal, setShowMarkModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formData, setFormData] = useState({
    employee_id: "",
    station_id: "",
    attendance_date: new Date().toISOString().split("T")[0],
    check_in_time: "",
    check_out_time: "",
    status: "Present",
    remarks: "",
  });
  const [editFormData, setEditFormData] = useState({
    id: "",
    check_in_time: "",
    check_out_time: "",
    status: "Present",
    remarks: "",
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }

    if (user) {
      if (user.role === 1) {
        router.push("/dashboard");
        return;
      }
      fetchStations();
      fetchEmployees();
      fetchAttendance();
      fetchDailySalaryData();
    }
  }, [user, authLoading, router, selectedStation, selectedDate]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user && user.role !== 1) {
        fetchAttendance();
        fetchAttendanceStatistics();
        fetchDailySalaryData();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [user, selectedStation, selectedDate]);

  useEffect(() => {
    const handleFocus = () => {
      if (user && user.role !== 1) {
        fetchAttendance();
      }
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [user, selectedStation, selectedDate]);

  const fetchStations = async () => {
    try {
      const url = user ? `/api/stations?user_id=${user.id}&role=${user.role}` : "/api/stations";
      const response = await fetch(url);
      const data = await response.json();

      if (data.success && data.stations) {
        setStations(data.stations);
      } else if (Array.isArray(data)) {
        setStations(data);
      } else {
        setStations([]);
      }
    } catch (err) {
      console.error("Error fetching stations:", err);
      setStations([]);
    }
  };

  const fetchEmployees = async () => {
    try {
      const url = selectedStation
        ? `/api/attendance/employees?station_id=${selectedStation}`
        : "/api/attendance/employees";
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setEmployees(data.employees || []);
      }
    } catch (err) {
      console.error("Error fetching employees:", err);
    }
  };

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      setError("");
      let url = `/api/attendance?date=${selectedDate}`;
      if (selectedStation) {
        url += `&station_id=${selectedStation}`;
      }
      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setAttendanceRecords(data.data || []);
      } else {
        setError(data.error || "Failed to fetch attendance");
      }
    } catch (err) {
      console.error("Error fetching attendance:", err);
      setError("Failed to load attendance data");
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceStatistics = async () => {
    try {
      setStatsLoading(true);
      const params = new URLSearchParams();
      params.append("user_id", user.id);
      params.append("role", user.role);
      if (selectedStation) {
        params.append("station_id", selectedStation);
      }

      const response = await fetch(`/api/attendance/statistics?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setAttendanceStats(data.statistics || []);
        setCurrentMonthStats(data.currentMonthSummary || []);
      }
    } catch (err) {
      console.error("Error fetching attendance statistics:", err);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchDailySalaryData = async () => {
    try {
      setSalaryLoading(true);
      const params = new URLSearchParams();
      params.append("user_id", user.id);
      params.append("role", user.role);
      params.append("month", selectedDate);
      if (selectedStation) {
        params.append("station_id", selectedStation);
      }

      const response = await fetch(`/api/salary/calculate?${params.toString()}`);
      const data = await response.json();

      if (data.success && Array.isArray(data.individual_calculations)) {
        const dailyData = {};
        data.individual_calculations.forEach((employee) => {
          (employee.daily_breakdown || []).forEach((day) => {
            if (!dailyData[day.date]) {
              dailyData[day.date] = {
                date: day.date,
                total_salary: 0,
                employees: [],
              };
            }
            dailyData[day.date].employees.push({
              name: employee.name,
              role: employee.role_name,
              daily_salary: day.daily_salary,
              status: day.status,
            });
            dailyData[day.date].total_salary += day.daily_salary;
          });
        });

        const sortedDailyData = Object.values(dailyData).sort(
          (a, b) => new Date(a.date) - new Date(b.date)
        );
        setDailySalaryData(sortedDailyData);
      } else {
        setDailySalaryData([]);
      }
    } catch (err) {
      console.error("Error fetching daily salary data:", err);
      setDailySalaryData([]);
    } finally {
      setSalaryLoading(false);
    }
  };

  const handleMarkAttendance = async (e) => {
    e.preventDefault();
    try {
      setError("");
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setShowMarkModal(false);
        setFormData({
          employee_id: "",
          station_id: selectedStation || "",
          attendance_date: new Date().toISOString().split("T")[0],
          check_in_time: "",
          check_out_time: "",
          status: "Present",
          remarks: "",
        });
        fetchAttendance();
        fetchEmployees();
        fetchDailySalaryData();
      } else {
        setError(data.error || "Failed to mark attendance");
      }
    } catch (err) {
      console.error("Error marking attendance:", err);
      setError("Failed to mark attendance");
    }
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    setEditFormData({
      id: record.id,
      check_in_time: record.check_in_time || "",
      check_out_time: record.check_out_time || "",
      status: record.status || "Present",
      remarks: record.remarks || "",
    });
    setShowEditModal(true);
  };

  const handleUpdateAttendance = async (e) => {
    e.preventDefault();
    try {
      setError("");
      const response = await fetch("/api/attendance/edit", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });

      const data = await response.json();

      if (data.success) {
        setShowEditModal(false);
        setEditingRecord(null);
        fetchAttendance();
        fetchDailySalaryData();
      } else {
        setError(data.error || "Failed to update attendance");
      }
    } catch (err) {
      console.error("Error updating attendance:", err);
      setError("Failed to update attendance");
    }
  };

  const handleQuickIn = async (employeeId, stationId) => {
    try {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now
        .getMinutes()
        .toString()
        .padStart(2, "0")}`;

      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: employeeId,
          station_id: stationId,
          attendance_date: new Date().toISOString().split("T")[0],
          check_in_time: currentTime,
          check_out_time: "",
          status: "Present",
          remarks: "",
        }),
      });

      const data = await response.json();
      if (data.success) {
        fetchAttendance();
      } else {
        setError(data.error || "Failed to mark check-in");
      }
    } catch (err) {
      console.error("Error marking check-in:", err);
      setError("Failed to mark check-in");
    }
  };

  const handleQuickOut = async (record) => {
    try {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now
        .getMinutes()
        .toString()
        .padStart(2, "0")}`;

      const response = await fetch("/api/attendance/edit", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: record.id,
          check_in_time: record.check_in_time,
          check_out_time: currentTime,
          status: record.status,
          remarks: record.remarks,
        }),
      });

      const data = await response.json();
      if (data.success) {
        fetchAttendance();
      } else {
        setError(data.error || "Failed to mark check-out");
      }
    } catch (err) {
      console.error("Error marking check-out:", err);
      setError("Failed to mark check-out");
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      Present: "bg-emerald-50 text-emerald-700 border border-emerald-200",
      Absent: "bg-rose-50 text-rose-700 border border-rose-200",
      "Half Day": "bg-amber-50 text-amber-700 border border-amber-200",
      Leave: "bg-blue-50 text-blue-700 border border-blue-200",
    };
    return badges[status] || "bg-slate-100 text-slate-700 border border-slate-200";
  };

  const getRoleBadge = (role) => {
    const badges = {
      1: { name: "Staff", color: "bg-slate-100 text-slate-700 border-slate-200" },
      2: { name: "Incharge", color: "bg-purple-50 text-purple-700 border-purple-200" },
      3: { name: "Team Leader", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
      4: { name: "Accountant", color: "bg-amber-50 text-amber-700 border-amber-200" },
      5: { name: "Admin", color: "bg-rose-50 text-rose-700 border-rose-200" },
      6: { name: "Driver", color: "bg-sky-50 text-sky-700 border-sky-200" },
    };
    return badges[role] || { name: "Unknown", color: "bg-slate-100 text-slate-700 border-slate-200" };
  };

  const getRolePillByName = (roleName) => {
    const map = {
      Staff: "bg-slate-100 text-slate-700 border-slate-200",
      Incharge: "bg-purple-50 text-purple-700 border-purple-200",
      "Team Leader": "bg-emerald-50 text-emerald-700 border-emerald-200",
      Accountant: "bg-amber-50 text-amber-700 border-amber-200",
      Admin: "bg-rose-50 text-rose-700 border-rose-200",
      Driver: "bg-sky-50 text-sky-700 border-sky-200",
    };
    return map[roleName] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const calculateWorkingHours = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return "-";
    try {
      const [inHours, inMinutes] = checkIn.split(":").map(Number);
      const [outHours, outMinutes] = checkOut.split(":").map(Number);
      let diffMinutes = outHours * 60 + outMinutes - (inHours * 60 + inMinutes);
      if (diffMinutes < 0) diffMinutes += 24 * 60;
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;
      if (hours === 0 && minutes === 0) return "0 hrs";
      if (minutes === 0) return `${hours} hrs`;
      return `${hours} hrs ${minutes} mins`;
    } catch {
      return "-";
    }
  };

  const getAvailableStations = () => {
    if (user?.role === 5 || user?.role === 4 || user?.role === 3) {
      return stations;
    }
    if (user?.role === 2) {
      if (!user.fs_id) return [];
      const stationIds = user.fs_id
        .toString()
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
      return stations.filter((s) => stationIds.includes(s.id.toString()));
    }
    return [];
  };

  const availableStations = getAvailableStations();

  return (
    <div className="flex h-screen bg-[#f4f6fb] overflow-hidden font-sans">
      <div className="flex-shrink-0 z-50">
        <Sidebar />
      </div>

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0">
          <Header />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-8 lg:py-6 pb-12">
          <div className="max-w-[1440px] mx-auto space-y-5">

            {/* ── Page Header ── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.back()}
                  className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                  title="Go Back"
                >
                  <BiArrowBack className="w-4 h-4" />
                </button>
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight leading-tight">
                    Attendance Management
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    View and mark employee attendance
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <button
                  onClick={() => {
                    fetchAttendance();
                    fetchDailySalaryData();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
                >
                  <BiRefresh className="w-4 h-4" />
                  Refresh
                </button>
                <Link
                  href="/attendance/activity-logs"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors shadow-sm"
                >
                  <BiHistory className="w-4 h-4" />
                  Activity Logs
                </Link>
              </div>
            </div>

            {/* ── Unified Role Navigation Pill Bar ── */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-2 overflow-x-auto">
              <div className="flex items-center gap-1 min-w-max">
                {ROLE_TABS.map((tab) => (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
                  >
                    <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
                    {tab.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* ── Role Color Legend ── */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <span className="text-xs font-bold text-slate-700 mr-1">Role Legend:</span>
                {[
                  { pill: "Staff", desc: "Staff Members", cls: "bg-slate-100 text-slate-700 border-slate-200" },
                  { pill: "Incharge", desc: "Supervisors", cls: "bg-purple-50 text-purple-700 border-purple-200" },
                  { pill: "Team Leader", desc: "Team Leaders", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                  { pill: "Accountant", desc: "Finance Team", cls: "bg-amber-50 text-amber-700 border-amber-200" },
                  { pill: "Driver", desc: "Drivers", cls: "bg-sky-50 text-sky-700 border-sky-200" },
                  { pill: "Admin", desc: "Administrators", cls: "bg-rose-50 text-rose-700 border-rose-200" },
                ].map((item) => (
                  <div key={item.pill} className="inline-flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${item.cls}`}>
                      {item.pill}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Filter & Action Toolbar ── */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Station
                  </label>
                  <select
                    value={selectedStation}
                    onChange={(e) => {
                      setSelectedStation(e.target.value);
                      setFormData((prev) => ({ ...prev, station_id: e.target.value }));
                    }}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  >
                    <option value="">All Stations</option>
                    {availableStations.map((station) => (
                      <option key={station.id} value={station.id}>
                        {station.station_name || station.name || `Station ${station.id}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <button
                    onClick={() => setShowMarkModal(true)}
                    className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl hover:bg-blue-700 transition-colors text-sm font-semibold shadow-sm cursor-pointer"
                  >
                    <BiCalendarCheck className="w-4 h-4" />
                    Mark Attendance
                  </button>
                </div>
              </div>
            </div>

            {/* ── Error Banner ── */}
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm font-medium">
                {error}
              </div>
            )}

            {/* ── Daily Salary Calculation Card ── */}
            {false && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                  <BiWallet className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    Daily Salary Calculation — {selectedDate}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Day-by-day salary calculation based on attendance
                  </p>
                </div>
              </div>

              {salaryLoading ? (
                <div className="py-12 text-center">
                  <div className="w-8 h-8 border-[3px] border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto" />
                  <p className="mt-2.5 text-slate-500 text-xs font-medium">
                    Calculating daily salaries...
                  </p>
                </div>
              ) : dailySalaryData.length > 0 ? (
                <div className="max-h-96 overflow-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[600px]">
                    <thead className="bg-slate-50/90 sticky top-0 border-b border-slate-200/80">
                      <tr className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="px-5 py-3">Date</th>
                        <th className="px-4 py-3 text-center">Total Salary</th>
                        <th className="px-5 py-3">Employees</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dailySalaryData.map((dayData, index) => (
                        <tr key={index} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3 text-slate-800 font-semibold whitespace-nowrap">
                            {new Date(dayData.date).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-emerald-600 whitespace-nowrap">
                            ₹{Number(dayData.total_salary || 0).toLocaleString("en-IN", {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex flex-wrap gap-2">
                              {dayData.employees.map((employee, empIndex) => (
                                <div
                                  key={empIndex}
                                  className="inline-flex items-center gap-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                                >
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full font-semibold border text-[10px] ${getRolePillByName(
                                      employee.role
                                    )}`}
                                  >
                                    {employee.name}
                                  </span>
                                  <span className="text-slate-500">{employee.status}</span>
                                  <span className="text-slate-900 font-bold">
                                    ₹{Number(employee.daily_salary || 0).toLocaleString("en-IN", {
                                      minimumFractionDigits: 2,
                                    })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 px-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                    <BiCalendar className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    No salary data available for the selected period
                  </p>
                </div>
              )}
            </div>
            )}

            {/* ── Attendance Records Table ── */}
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">
                  Attendance Records — {selectedDate}
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {attendanceRecords.length} record{attendanceRecords.length !== 1 ? "s" : ""}
                </span>
              </div>

              {loading ? (
                <div className="py-14 text-center">
                  <div className="w-9 h-9 border-[3px] border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto" />
                  <p className="mt-3 text-slate-500 text-xs font-medium">Loading attendance...</p>
                </div>
              ) : attendanceRecords.length === 0 ? (
                <div className="py-14 px-4 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
                    <BiCalendarCheck className="w-6 h-6 text-slate-400" />
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    No attendance records found for the selected date
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <tr>
                          <th className="px-5 py-3.5">Employee</th>
                          <th className="px-4 py-3.5">Role</th>
                          <th className="px-4 py-3.5">Station</th>
                          <th className="px-4 py-3.5">Date</th>
                          <th className="px-4 py-3.5">Check In</th>
                          <th className="px-4 py-3.5">Check Out</th>
                          <th className="px-4 py-3.5">Hours</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Remarks</th>
                          <th className="px-4 py-3.5">Marked By</th>
                          <th className="px-5 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                        {attendanceRecords
                          .slice((recordsPage - 1) * recordsPageSize, recordsPage * recordsPageSize)
                          .map((record, idx) => (
                          <tr
                            key={`${record.id}-${idx}`}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-slate-800">{record.employee_name}</div>
                              <div className="text-[11px] text-slate-400 font-mono">{record.emp_code}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${getRoleBadge(record.role).color
                                  }`}
                              >
                                {getRoleBadge(record.role).name}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-slate-700 text-xs">
                              {record.station_name}
                            </td>
                            <td className="px-4 py-3.5 text-slate-700 text-xs whitespace-nowrap">
                              {new Date(record.attendance_date).toLocaleDateString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 text-slate-700 text-xs whitespace-nowrap">
                              {record.check_in_time || "-"}
                            </td>
                            <td className="px-4 py-3.5 text-slate-700 text-xs whitespace-nowrap">
                              {record.check_out_time || "-"}
                            </td>
                            <td className="px-4 py-3.5 text-slate-800 text-xs font-semibold whitespace-nowrap">
                              {calculateWorkingHours(record.check_in_time, record.check_out_time)}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${getStatusBadge(
                                  record.status
                                )}`}
                              >
                                {record.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-slate-600 text-xs max-w-[140px] truncate">
                              {record.remarks || "-"}
                            </td>
                            <td className="px-4 py-3.5 text-slate-600 text-xs">
                              {record.marked_by_name || "-"}
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {!record.check_in_time ? (
                                  <button
                                    onClick={() => handleQuickIn(record.employee_id, record.station_id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-md hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                                    title="Mark Check-In"
                                  >
                                    <BiLogIn className="w-3.5 h-3.5" />
                                    In
                                  </button>
                                ) : !record.check_out_time ? (
                                  <>
                                    <button
                                      onClick={() => handleQuickOut(record)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold rounded-md hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                                      title="Mark Check-Out"
                                    >
                                      <BiLogOut className="w-3.5 h-3.5" />
                                      Out
                                    </button>
                                    <button
                                      onClick={() => handleEdit(record)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                                      title="Edit"
                                    >
                                      <BiEdit className="w-3.5 h-3.5" />
                                      Edit
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    onClick={() => handleEdit(record)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                                    title="Edit"
                                  >
                                    <BiEdit className="w-3.5 h-3.5" />
                                    Edit
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="lg:hidden space-y-3 p-4">
                    {attendanceRecords
                      .slice((recordsPage - 1) * recordsPageSize, recordsPage * recordsPageSize)
                      .map((record, idx) => (
                      <div
                        key={`${record.id}-${idx}`}
                        className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm"
                      >
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <div>
                            <div className="font-bold text-sm text-slate-800">{record.employee_name}</div>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getRoleBadge(record.role).color
                                  }`}
                              >
                                {getRoleBadge(record.role).name}
                              </span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {record.emp_code}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">{record.station_name}</div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getStatusBadge(
                              record.status
                            )}`}
                          >
                            {record.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs mb-3 bg-slate-50 rounded-lg p-3 border border-slate-100">
                          <div>
                            <div className="text-slate-400 text-[10px] uppercase font-semibold">Date</div>
                            <div className="font-semibold text-slate-700 mt-0.5">
                              {new Date(record.attendance_date).toLocaleDateString("en-IN")}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-[10px] uppercase font-semibold">Hours</div>
                            <div className="font-semibold text-slate-700 mt-0.5">
                              {calculateWorkingHours(record.check_in_time, record.check_out_time)}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-[10px] uppercase font-semibold">Check In</div>
                            <div className="font-semibold text-slate-700 mt-0.5">
                              {record.check_in_time || "-"}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-[10px] uppercase font-semibold">Check Out</div>
                            <div className="font-semibold text-slate-700 mt-0.5">
                              {record.check_out_time || "-"}
                            </div>
                          </div>
                          {record.remarks && (
                            <div className="col-span-2">
                              <div className="text-slate-400 text-[10px] uppercase font-semibold">Remarks</div>
                              <div className="text-slate-700 mt-0.5">{record.remarks}</div>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2">
                          {!record.check_in_time ? (
                            <button
                              onClick={() => handleQuickIn(record.employee_id, record.station_id)}
                              className="flex-1 px-3 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer"
                            >
                              Mark Check-In
                            </button>
                          ) : !record.check_out_time ? (
                            <>
                              <button
                                onClick={() => handleQuickOut(record)}
                                className="flex-1 px-3 py-2 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 transition-colors cursor-pointer"
                              >
                                Mark Check-Out
                              </button>
                              <button
                                onClick={() => handleEdit(record)}
                                className="flex-1 px-3 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                              >
                                Edit
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleEdit(record)}
                              className="w-full px-3 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {attendanceRecords.length > 0 && (
                    <div className="px-4 py-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                      <div>
                        Showing {(recordsPage - 1) * recordsPageSize + 1}-
                        {Math.min(recordsPage * recordsPageSize, attendanceRecords.length)} of{" "}
                        {attendanceRecords.length} records
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setRecordsPage((p) => Math.max(1, p - 1))}
                          disabled={recordsPage === 1}
                          className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          Previous
                        </button>
                        <span className="px-3 py-1 font-semibold text-slate-700">
                          {recordsPage} / {Math.max(1, Math.ceil(attendanceRecords.length / recordsPageSize))}
                        </span>
                        <button
                          onClick={() =>
                            setRecordsPage((p) =>
                              Math.min(Math.max(1, Math.ceil(attendanceRecords.length / recordsPageSize)), p + 1)
                            )
                          }
                          disabled={recordsPage >= Math.ceil(attendanceRecords.length / recordsPageSize)}
                          className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <Footer />
          </div>
        </main>
      </div>

      {/* ── Mark Attendance Modal ── */}
      {showMarkModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800">Mark Attendance</h2>
              <button
                onClick={() => {
                  setShowMarkModal(false);
                  setError("");
                }}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <BiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMarkAttendance} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Station <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.station_id}
                  onChange={(e) => setFormData({ ...formData, station_id: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="">Select Station</option>
                  {availableStations.map((station) => (
                    <option key={station.id} value={station.id}>
                      {station.station_name || station.name || `Station ${station.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Employee <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                  required
                  disabled={!formData.station_id}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:bg-slate-50"
                >
                  <option value="">Select Employee</option>
                  {employees
                    .filter((emp) => {
                      if (!formData.station_id) return true;
                      return emp.station_id?.toString() === formData.station_id.toString();
                    })
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.emp_code})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={formData.attendance_date}
                  onChange={(e) => setFormData({ ...formData, attendance_date: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Check In Time
                  </label>
                  <input
                    type="time"
                    value={formData.check_in_time}
                    onChange={(e) => setFormData({ ...formData, check_in_time: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Check Out Time
                  </label>
                  <input
                    type="time"
                    value={formData.check_out_time}
                    onChange={(e) => setFormData({ ...formData, check_out_time: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Status <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  required
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Leave">Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Remarks
                </label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  rows={3}
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                  placeholder="Optional remarks..."
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowMarkModal(false);
                    setError("");
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  Mark Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Attendance Modal ── */}
      {showEditModal && editingRecord && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800">Edit Attendance</h2>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingRecord(null);
                  setError("");
                }}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <BiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
                <p className="text-slate-500">
                  Employee: <span className="font-semibold text-slate-800">{editingRecord.employee_name}</span>
                </p>
                <p className="text-slate-500">
                  Station: <span className="font-semibold text-slate-800">{editingRecord.station_name}</span>
                </p>
                <p className="text-slate-500">
                  Date:{" "}
                  <span className="font-semibold text-slate-800">
                    {new Date(editingRecord.attendance_date).toLocaleDateString("en-IN")}
                  </span>
                </p>
              </div>

              <form onSubmit={handleUpdateAttendance} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Check In Time
                    </label>
                    <input
                      type="time"
                      value={editFormData.check_in_time}
                      onChange={(e) => setEditFormData({ ...editFormData, check_in_time: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Check Out Time
                    </label>
                    <input
                      type="time"
                      value={editFormData.check_out_time}
                      onChange={(e) => setEditFormData({ ...editFormData, check_out_time: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                    required
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                    <option value="Half Day">Half Day</option>
                    <option value="Leave">Leave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Remarks
                  </label>
                  <textarea
                    value={editFormData.remarks}
                    onChange={(e) => setEditFormData({ ...editFormData, remarks: e.target.value })}
                    rows={3}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                    placeholder="Optional remarks..."
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingRecord(null);
                      setError("");
                    }}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 cursor-pointer"
                  >
                    Update Attendance
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}