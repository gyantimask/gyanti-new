// src/app/attendance/drivers/page.jsx
"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/sidebar";
import { useSession } from "@/context/SessionContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Loading component for Suspense
function LoadingFallback() {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <div className="hidden lg:block fixed left-0 top-0 h-screen z-50">
        <Sidebar />
      </div>
      <div className="lg:ml-64 flex-1 flex flex-col min-h-screen">
        <div className="flex-shrink-0">
          <Header />
        </div>
        <main className="flex-1 overflow-y-auto overflow-x-hidden pb-16 bg-[#f4f6fb]">
          <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 lg:px-8 max-w-7xl">
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading driver attendance page...</p>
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

// Main component content
function DriverAttendanceContent() {
  const router = useRouter();
  const { user, loading: authLoading } = useSession();

  const [drivers, setDrivers] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [selectedStation, setSelectedStation] = useState("");
  const [selectedDrivers, setSelectedDrivers] = useState(new Set());
  const [attendanceData, setAttendanceData] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);

  const [attendanceStats, setAttendanceStats] = useState([]);
  const [currentMonthStats, setCurrentMonthStats] = useState([]);
  const [statsLoading, setStatsLoading] = useState(false);

  // UI Tabs & Salary/Payslip State
  const [activeTab, setActiveTab] = useState("mark"); // 'mark' | 'report'
  const [defaultMonthlySalary, setDefaultMonthlySalary] = useState(18000);
  const [customSalaries, setCustomSalaries] = useState({});
  const [payslipDriver, setPayslipDriver] = useState(null);
  const [markPage, setMarkPage] = useState(1);
  const [reportPage, setReportPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }

    if (user) {
      // Check if user has access (not staff)
      if (user.role === 1) {
        router.push("/dashboard");
        return;
      }
      fetchStations();
      fetchDrivers();
      fetchAttendanceStatistics();
    }
  }, [user, authLoading, router, selectedStation, selectedDate, selectedMonth]);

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
    } catch (error) {
      console.error("Error fetching stations:", error);
      setStations([]);
    }
  };

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      setError("");

      const url = "/api/attendance/drivers";
      const params = new URLSearchParams();
      if (selectedStation) params.append("station_id", selectedStation);

      const response = await fetch(`${url}?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        const allDrivers = data.allDrivers || [];
        setDrivers(allDrivers);
      } else {
        setError(data.error || "Failed to fetch drivers");
      }
    } catch (error) {
      console.error("Error fetching drivers:", error);
      setError("Failed to load driver data");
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
      if (selectedMonth) {
        params.append("month", selectedMonth);
      }

      const response = await fetch(`/api/attendance/statistics?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setAttendanceStats(data.statistics || []);
        setCurrentMonthStats(data.currentMonthSummary || []);
      } else {
        console.error("Failed to fetch statistics:", data.error);
      }
    } catch (error) {
      console.error("Error fetching attendance statistics:", error);
    } finally {
      setStatsLoading(false);
    }
  };

  // Filter stations based on user role
  const getAvailableStations = () => {
    if (user?.role === 4 || user?.role === 5) return [];
    if (user?.role === 3) return stations;
    if (user?.role === 2 || user?.role === 1) {
      if (!user.fs_id) return [];
      const stationIds = user.fs_id
        .toString()
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id);
      return stations.filter((s) => stationIds.includes(s.id.toString()));
    }
    return [];
  };

  const availableStations = getAvailableStations();

  const filteredDrivers = useMemo(() => {
    return drivers.filter((driver, index, self) => {
      const matchesSearch =
        driver.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        driver.emp_code?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesAvailability = !showOnlyAvailable || !selectedDrivers.has(driver.id);
      const isUnique = self.findIndex((d) => d.id === driver.id) === index;
      return matchesSearch && matchesAvailability && isUnique;
    });
  }, [drivers, searchTerm, showOnlyAvailable, selectedDrivers]);

  // Month days count (28/29/30/31)
  const totalDaysInMonth = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    if (!year || !month) return 30;
    return new Date(year, month, 0).getDate();
  }, [selectedMonth]);

  const formattedMonthLabel = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    if (!year || !month) return selectedMonth;
    return new Date(year, month - 1, 1).toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });
  }, [selectedMonth]);

  // Merge driver list with statistics from /api/attendance/statistics for Monthly Report & Salary
  const reportRows = useMemo(() => {
    const statsList = [...(currentMonthStats || []), ...(attendanceStats || [])];

    return filteredDrivers.map((driver) => {
      const stat =
        statsList.find(
          (s) =>
            String(s.employee_id || s.id) === String(driver.id) ||
            (s.emp_code && driver.emp_code && s.emp_code === driver.emp_code)
        ) || {};

      const present = Number(stat.present_days ?? stat.present ?? stat.P ?? driver.present_days ?? 0);
      const absent = Number(stat.absent_days ?? stat.absent ?? stat.A ?? driver.absent_days ?? 0);
      const halfDay = Number(stat.half_days ?? stat.half_day ?? stat.HD ?? driver.half_days ?? 0);
      const leave = Number(stat.leave_days ?? stat.leave ?? stat.L ?? driver.leave_days ?? 0);

      // P = 1, L = 1, HD = 0.5, A = 0
      const payableDays = present + leave + halfDay * 0.5;
      const markedDays = present + absent + halfDay + leave;

      const baseSalary = Number(
        customSalaries[driver.id] ?? driver.monthly_salary ?? driver.salary ?? defaultMonthlySalary
      );
      const perDaySalary = totalDaysInMonth > 0 ? baseSalary / totalDaysInMonth : 0;
      const netPayable = Math.round(perDaySalary * payableDays);

      return {
        ...driver,
        present,
        absent,
        halfDay,
        leave,
        markedDays,
        payableDays,
        baseSalary,
        perDaySalary,
        netPayable,
      };
    });
  }, [filteredDrivers, currentMonthStats, attendanceStats, customSalaries, defaultMonthlySalary, totalDaysInMonth]);

  const reportTotals = useMemo(() => {
    return reportRows.reduce(
      (acc, r) => {
        acc.present += r.present;
        acc.absent += r.absent;
        acc.halfDay += r.halfDay;
        acc.leave += r.leave;
        acc.payableDays += r.payableDays;
        acc.netPayable += r.netPayable;
        return acc;
      },
      { present: 0, absent: 0, halfDay: 0, leave: 0, payableDays: 0, netPayable: 0 }
    );
  }, [reportRows]);

  const totalMarkPages = Math.max(1, Math.ceil(filteredDrivers.length / pageSize));
  const paginatedDrivers = filteredDrivers.slice((markPage - 1) * pageSize, markPage * pageSize);

  const totalReportPages = Math.max(1, Math.ceil(reportRows.length / pageSize));
  const paginatedReportRows = reportRows.slice((reportPage - 1) * pageSize, reportPage * pageSize);

  const toggleDriverSelection = (driverId) => {
    const newSelected = new Set(selectedDrivers);
    if (newSelected.has(driverId)) {
      newSelected.delete(driverId);
      const newAttendanceData = { ...attendanceData };
      delete newAttendanceData[driverId];
      setAttendanceData(newAttendanceData);
    } else {
      newSelected.add(driverId);
      setAttendanceData({
        ...attendanceData,
        [driverId]: {
          status: "Present",
          check_in_time: "",
          check_out_time: "",
          remarks: "",
        },
      });
    }
    setSelectedDrivers(newSelected);
  };

  const toggleAllDrivers = () => {
    const availableDrivers = filteredDrivers.filter((driver) => !selectedDrivers.has(driver.id));

    if (availableDrivers.length === 0) {
      setSelectedDrivers(new Set());
      setAttendanceData({});
    } else {
      const newSelected = new Set(selectedDrivers);
      const newAttendanceData = { ...attendanceData };

      availableDrivers.forEach((driver) => {
        newSelected.add(driver.id);
        if (!newAttendanceData[driver.id]) {
          newAttendanceData[driver.id] = {
            status: "Present",
            check_in_time: "",
            check_out_time: "",
            remarks: "",
          };
        }
      });

      setSelectedDrivers(newSelected);
      setAttendanceData(newAttendanceData);
    }
  };

  const updateAttendanceData = (driverId, field, value) => {
    setAttendanceData({
      ...attendanceData,
      [driverId]: {
        ...attendanceData[driverId],
        [field]: value,
      },
    });
  };

  const handleSubmitBulkAttendance = async () => {
    if (selectedDrivers.size === 0) {
      setError("Please select at least one driver");
      return;
    }

    if (availableStations.length > 0 && !selectedStation) {
      setError("Please select a station");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const attendanceArray = Array.from(selectedDrivers).map((driverId) => ({
        employee_id: driverId,
        ...attendanceData[driverId],
      }));

      const response = await fetch("/api/attendance/bulk-mark", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          attendance_data: attendanceArray,
          date: selectedDate,
          station_id: selectedStation || null,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(
          `Attendance processed successfully! ${data.summary.successful} drivers marked, ${data.summary.failed} failed.`
        );
        setSelectedDrivers(new Set());
        setAttendanceData({});
        fetchDrivers();
        fetchAttendanceStatistics();
      } else {
        setError(data.error || "Failed to process attendance");
      }
    } catch (error) {
      console.error("Error submitting bulk attendance:", error);
      setError("Failed to process attendance");
    } finally {
      setSubmitting(false);
    }
  };

  const markAllPresent = () => {
    const newAttendanceData = { ...attendanceData };
    selectedDrivers.forEach((driverId) => {
      newAttendanceData[driverId] = {
        ...newAttendanceData[driverId],
        status: "Present",
        check_in_time: new Date().toTimeString().slice(0, 5),
        check_out_time: "",
        remarks: "Bulk marked as present",
      };
    });
    setAttendanceData(newAttendanceData);
  };

  const markAllAbsent = () => {
    const newAttendanceData = { ...attendanceData };
    selectedDrivers.forEach((driverId) => {
      newAttendanceData[driverId] = {
        status: "Absent",
        check_in_time: "",
        check_out_time: "",
        remarks: "Bulk marked as absent",
      };
    });
    setAttendanceData(newAttendanceData);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportDriversCSV = () => {
    const headers = [
      "Sr No",
      "Driver Name",
      "EMP Code",
      "Station",
      "Present",
      "Absent",
      "Half Day",
      "Leave",
      "Payable Days",
      "Total Days",
      "Monthly Salary",
      "Net Payable",
    ];
    const rows = reportRows.map((r, idx) => [
      idx + 1,
      r.name,
      r.emp_code || "",
      r.station_name || "",
      r.present,
      r.absent,
      r.halfDay,
      r.leave,
      r.payableDays,
      totalDaysInMonth,
      r.baseSalary,
      r.netPayable,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(row ? v : "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `drivers_attendance_salary_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatINR = (num) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar - Hidden on Print */}
      <div className="hidden lg:block fixed left-0 top-0 h-screen z-50 print:hidden">
        <Sidebar />
      </div>

      <div className="lg:ml-64 print:ml-0 flex-1 flex flex-col min-h-screen">
        <div className="flex-shrink-0 print:hidden">
          <Header />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden pb-16 bg-[#f4f6fb] print:bg-white print:pb-0">
          <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 lg:px-8 max-w-7xl">
            {/* Top Navigation Row */}
            <div className="flex items-center justify-between mb-4 print:hidden">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.back()}
                  className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 transition-colors"
                  title="Go Back"
                >
                  ←
                </button>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                    🚛 Driver Attendance Management
                  </h1>
                  <p className="text-gray-500 text-xs sm:text-sm">
                    Mark attendance, view monthly summary, calculate salary & download payslips
                  </p>
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                <Link
                  href="/attendance"
                  className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  📝 Regular Attendance
                </Link>
              </div>
            </div>

            {/* Clean Pill Tabs Bar */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-1.5 mb-6 inline-flex flex-wrap gap-1 print:hidden">
              <button
                onClick={() => setActiveTab("mark")}
                className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors ${
                  activeTab === "mark"
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                Mark Attendance
              </button>
              {Number(user?.role) !== 2 && (
                <button
                  onClick={() => setActiveTab("report")}
                  className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors ${
                    activeTab === "report"
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  Monthly Report & Salary
                </button>
              )}
            </div>

            {/* Success/Error Messages */}
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 print:hidden">
                {success}
              </div>
            )}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 print:hidden">
                {error}
              </div>
            )}

            {/* ===================== TAB 1: MARK ATTENDANCE ===================== */}
            {activeTab === "mark" && (
              <>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {availableStations.length > 0 && (
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Station <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={selectedStation}
                          onChange={(e) => setSelectedStation(e.target.value)}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select Station</option>
                          {availableStations.map((station) => (
                            <option key={station.id} value={station.id}>
                              {station.station_name || station.name || `Station ${station.id}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Search Drivers
                      </label>
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by name or code..."
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Selected Drivers
                      </label>
                      <div className="bg-blue-50 text-blue-700 border border-blue-200 px-4 py-2 rounded-lg font-semibold text-center">
                        {selectedDrivers.size} / {filteredDrivers.length}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-4">
                    <button
                      onClick={toggleAllDrivers}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
                    >
                      {filteredDrivers.filter((d) => !selectedDrivers.has(d.id)).length === 0
                        ? "Deselect All"
                        : "Select All"}
                    </button>
                    {selectedDrivers.size > 0 && (
                      <>
                        <button
                          onClick={markAllPresent}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm"
                        >
                          ✓ Mark All Present
                        </button>
                        <button
                          onClick={markAllAbsent}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-sm"
                        >
                          ✗ Mark All Absent
                        </button>
                      </>
                    )}
                    <label className="flex items-center gap-2 cursor-pointer ml-auto">
                      <input
                        type="checkbox"
                        checked={showOnlyAvailable}
                        onChange={(e) => setShowOnlyAvailable(e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Show only available drivers</span>
                    </label>
                  </div>
                </div>

                {loading ? (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-3 text-gray-600">Loading drivers...</p>
                  </div>
                ) : filteredDrivers.length === 0 ? (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-500">
                    <p className="text-lg">No drivers found</p>
                    <p className="text-sm mt-1">Try adjusting your search or station filter</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                      <h3 className="text-base font-semibold text-gray-900">
                        Available Drivers ({filteredDrivers.length})
                      </h3>
                      <div className="text-sm text-gray-600">
                        {selectedDrivers.size} selected for attendance
                      </div>
                    </div>

                    <div className="divide-y divide-gray-200 max-h-[500px] overflow-y-auto">
                      {paginatedDrivers.map((driver) => (
                        <div
                          key={`${driver.id}-${driver.station_id}`}
                          className="p-4 hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex flex-col md:flex-row md:items-center gap-4">
                            <div className="flex items-center gap-3 flex-1">
                              <input
                                type="checkbox"
                                checked={selectedDrivers.has(driver.id)}
                                onChange={() => toggleDriverSelection(driver.id)}
                                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                              />
                              <span className="text-2xl">🚛</span>
                              <div>
                                <div className="font-medium text-gray-900">{driver.name}</div>
                                <div className="text-sm text-gray-500">
                                  {driver.emp_code} • {driver.station_name}
                                </div>
                              </div>
                            </div>

                            {selectedDrivers.has(driver.id) && (
                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  value={attendanceData[driver.id]?.status || "Present"}
                                  onChange={(e) =>
                                    updateAttendanceData(driver.id, "status", e.target.value)
                                  }
                                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                  <option value="Present">Present (P=1)</option>
                                  <option value="Absent">Absent (A=0)</option>
                                  <option value="Half Day">Half Day (HD=0.5)</option>
                                  <option value="Leave">Leave (L=1)</option>
                                </select>

                                <input
                                  type="time"
                                  value={attendanceData[driver.id]?.check_in_time || ""}
                                  onChange={(e) =>
                                    updateAttendanceData(driver.id, "check_in_time", e.target.value)
                                  }
                                  className="px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <input
                                  type="time"
                                  value={attendanceData[driver.id]?.check_out_time || ""}
                                  onChange={(e) =>
                                    updateAttendanceData(driver.id, "check_out_time", e.target.value)
                                  }
                                  className="px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />

                                <input
                                  type="text"
                                  value={attendanceData[driver.id]?.remarks || ""}
                                  onChange={(e) =>
                                    updateAttendanceData(driver.id, "remarks", e.target.value)
                                  }
                                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-36"
                                  placeholder="Remarks"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-600">
                      <div>
                        Showing {filteredDrivers.length === 0 ? 0 : (markPage - 1) * pageSize + 1}-
                        {Math.min(markPage * pageSize, filteredDrivers.length)} of {filteredDrivers.length} drivers
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setMarkPage((p) => Math.max(1, p - 1))}
                          disabled={markPage === 1}
                          className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                        >
                          Previous
                        </button>
                        <span className="px-3 py-1 font-semibold text-gray-800">
                          {markPage} / {totalMarkPages}
                        </span>
                        <button
                          onClick={() => setMarkPage((p) => Math.min(totalMarkPages, p + 1))}
                          disabled={markPage === totalMarkPages}
                          className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {selectedDrivers.size > 0 && (
                  <div className="mt-6 flex justify-center">
                    <button
                      onClick={handleSubmitBulkAttendance}
                      disabled={submitting || (availableStations.length > 0 && !selectedStation)}
                      className="px-8 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold text-base shadow-sm"
                    >
                      {submitting
                        ? "Processing..."
                        : `🚛 Mark Attendance for ${selectedDrivers.size} Drivers`}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ===================== TAB 2: MONTHLY REPORT & SALARY ===================== */}
            {activeTab === "report" && (
              <div className="space-y-6">
                {/* Report Filter Bar */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 print:hidden">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Select Month
                      </label>
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {availableStations.length > 0 && (
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                          Station
                        </label>
                        <select
                          value={selectedStation}
                          onChange={(e) => setSelectedStation(e.target.value)}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">All Stations</option>
                          {availableStations.map((station) => (
                            <option key={station.id} value={station.id}>
                              {station.station_name || station.name || `Station ${station.id}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Search Driver
                      </label>
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Name or EMP code..."
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                        Default Monthly Salary (₹)
                      </label>
                      <input
                        type="number"
                        value={defaultMonthlySalary}
                        onChange={(e) => setDefaultMonthlySalary(Number(e.target.value) || 0)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleExportDriversCSV}
                        className="w-full px-3 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm font-medium transition-colors"
                      >
                        📥 Export Excel
                      </button>
                      <button
                        onClick={handlePrint}
                        className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors"
                      >
                        🖨️ Print / PDF
                      </button>
                    </div>
                  </div>
                </div>

                {/* KPI Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="text-xs font-medium text-gray-500">Month Days</div>
                    <div className="text-2xl font-bold text-gray-900 mt-1">{totalDaysInMonth}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{formattedMonthLabel}</div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="text-xs font-medium text-green-600">Total Present (P=1)</div>
                    <div className="text-2xl font-bold text-green-700 mt-1">{reportTotals.present}</div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="text-xs font-medium text-red-600">Total Absent (A=0)</div>
                    <div className="text-2xl font-bold text-red-700 mt-1">{reportTotals.absent}</div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="text-xs font-medium text-blue-600">Total Payable Days</div>
                    <div className="text-2xl font-bold text-blue-700 mt-1">
                      {reportTotals.payableDays}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-gray-200 p-4 col-span-2 md:col-span-1">
                    <div className="text-xs font-medium text-emerald-600">Total Net Payable</div>
                    <div className="text-2xl font-bold text-emerald-700 mt-1">
                      {formatINR(reportTotals.netPayable)}
                    </div>
                  </div>
                </div>

                {/* Printable Header */}
                <div className="hidden print:block mb-4 border-b pb-3">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Driver Monthly Attendance & Salary Report
                  </h2>
                  <p className="text-sm text-gray-600">
                    Month: {formattedMonthLabel} • Total Days: {totalDaysInMonth} • Rule: P=1, L=1,
                    HD=0.5, A=0
                  </p>
                </div>

                {/* Monthly Attendance & Salary Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900">
                      Driver Salary Sheet — {formattedMonthLabel} ({reportRows.length})
                    </h3>
                    {statsLoading && (
                      <span className="text-xs text-blue-600 font-medium">Refreshing stats...</span>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-3">Driver</th>
                          <th className="px-3 py-3 text-center">P (1)</th>
                          <th className="px-3 py-3 text-center">A (0)</th>
                          <th className="px-3 py-3 text-center">HD (0.5)</th>
                          <th className="px-3 py-3 text-center">L (1)</th>
                          <th className="px-3 py-3 text-center">Payable Days</th>
                          <th className="px-3 py-3 text-right">Monthly Salary (₹)</th>
                          <th className="px-3 py-3 text-right">Net Payable</th>
                          <th className="px-4 py-3 text-center print:hidden">Payslip</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {paginatedReportRows.map((row) => (
                          <tr key={row.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div className="font-medium text-gray-900">{row.name}</div>
                              <div className="text-xs text-gray-500">
                                {row.emp_code} • {row.station_name}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                                {row.present}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                                {row.absent}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                                {row.halfDay}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                                {row.leave}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center font-semibold text-gray-900">
                              {row.payableDays} / {totalDaysInMonth}
                            </td>
                            <td className="px-3 py-3 text-right">
                              <input
                                type="number"
                                value={row.baseSalary}
                                onChange={(e) =>
                                  setCustomSalaries({
                                    ...customSalaries,
                                    [row.id]: Number(e.target.value) || 0,
                                  })
                                }
                                className="w-24 text-right border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 print:border-0"
                              />
                            </td>
                            <td className="px-3 py-3 text-right font-bold text-emerald-700">
                              {formatINR(row.netPayable)}
                            </td>
                            <td className="px-4 py-3 text-center print:hidden">
                              <button
                                onClick={() => setPayslipDriver(row)}
                                className="px-3 py-1 bg-white border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors"
                              >
                                📄 Payslip
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-600 print:hidden">
                    <div>
                      Showing {reportRows.length === 0 ? 0 : (reportPage - 1) * pageSize + 1}-
                      {Math.min(reportPage * pageSize, reportRows.length)} of {reportRows.length} drivers
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                        disabled={reportPage === 1}
                        className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      <span className="px-3 py-1 font-semibold text-gray-800">
                        {reportPage} / {totalReportPages}
                      </span>
                      <button
                        onClick={() => setReportPage((p) => Math.min(totalReportPages, p + 1))}
                        disabled={reportPage === totalReportPages}
                        className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        <div className="flex-shrink-0 print:hidden">
          <Footer />
        </div>
      </div>

      {/* ===================== PAYSLIP / PRINT MODAL ===================== */}
      {payslipDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 print:static print:bg-white print:p-0">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg overflow-hidden print:shadow-none print:border print:max-w-full">
            <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Salary Payslip</h3>
                <p className="text-xs text-gray-500">{formattedMonthLabel}</p>
              </div>
              <button
                onClick={() => setPayslipDriver(null)}
                className="text-gray-400 hover:text-gray-700 text-xl font-bold print:hidden"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                <div>
                  <span className="text-gray-500 text-xs block">Employee Name</span>
                  <span className="font-semibold text-gray-900">{payslipDriver.name}</span>
                </div>
                <div>
                  <span className="text-gray-500 text-xs block">EMP Code</span>
                  <span className="font-semibold text-gray-900">{payslipDriver.emp_code}</span>
                </div>
                <div>
                  <span className="text-gray-500 text-xs block">Station</span>
                  <span className="font-semibold text-gray-900">
                    {payslipDriver.station_name || "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 text-xs block">Month Days</span>
                  <span className="font-semibold text-gray-900">{totalDaysInMonth} Days</span>
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-600">
                    <tr>
                      <th className="px-3 py-2 text-left">Attendance Summary</th>
                      <th className="px-3 py-2 text-right">Count / Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="px-3 py-2">Present (P = 1)</td>
                      <td className="px-3 py-2 text-right font-medium text-green-700">
                        {payslipDriver.present}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">Absent (A = 0)</td>
                      <td className="px-3 py-2 text-right font-medium text-red-700">
                        {payslipDriver.absent}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">Half Day (HD = 0.5)</td>
                      <td className="px-3 py-2 text-right font-medium text-yellow-700">
                        {payslipDriver.halfDay}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">Paid Leave (L = 1)</td>
                      <td className="px-3 py-2 text-right font-medium text-blue-700">
                        {payslipDriver.leave}
                      </td>
                    </tr>
                    <tr className="bg-blue-50/60 font-semibold">
                      <td className="px-3 py-2">Total Payable Days</td>
                      <td className="px-3 py-2 text-right text-blue-800">
                        {payslipDriver.payableDays} / {totalDaysInMonth}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>Monthly Basic Salary</span>
                  <span>{formatINR(payslipDriver.baseSalary)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Per Day Rate ({totalDaysInMonth} days)</span>
                  <span>{formatINR(payslipDriver.perDaySalary)}</span>
                </div>
                <div className="border-t border-gray-200 pt-2 flex justify-between text-base font-bold text-emerald-700">
                  <span>Net Payable Salary</span>
                  <span>{formatINR(payslipDriver.netPayable)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-2 print:hidden">
              <button
                onClick={() => setPayslipDriver(null)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-100"
              >
                Close
              </button>
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                🖨️ Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Main export with Suspense
export default function DriverAttendancePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <DriverAttendanceContent />
    </Suspense>
  );
}
