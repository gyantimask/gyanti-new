"use client";
import { useSession } from "@/context/SessionContext";
import Footer from "components/Footer";
import Header from "components/Header";
import Sidebar from "components/sidebar";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import {
  BiCalendar,
  BiCheck,
  BiCheckCircle,
  BiDownload,
  BiGroup,
  BiRefresh,
  BiSearch,
  BiUserCheck,
} from "react-icons/bi";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ─── Loading Skeleton ───────────────────────────────────────────────────────
function PayslipGenerationLoading() {
  return (
    <div className="flex h-screen bg-[#f4f6fb]">
      <div className="hidden lg:block w-64 bg-white border-r border-slate-200 animate-pulse" />
      <div className="flex-1 flex flex-col">
        <div className="h-16 bg-white border-b border-slate-200 animate-pulse" />
        <div className="flex-1 p-6 space-y-5 overflow-auto">
          <div className="h-14 bg-slate-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
          <div className="h-72 bg-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────
function PayslipGenerationContent() {
  const { user: sessionUser, loading } = useSession();
  const router = useRouter();
  const [activePage, setActivePage] = useState("Payslip Generation");
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingState, setLoadingState] = useState(false);
  const [fetchingEmployees, setFetchingEmployees] = useState(false);

  useEffect(() => {
    if (loading) return;

    if (!sessionUser) {
      router.push("/login");
      return;
    }

    const userRole = Number(sessionUser.role);
    const allowedRoles = [5, 4, 3]; // Admin, Accountant, Team Leader

    if (allowedRoles.includes(userRole)) {
      setIsAuthorized(true);
      fetchEmployees();
    } else {
      router.push("/dashboard");
    }
  }, [sessionUser, router, loading]);

  const fetchEmployees = async () => {
    setFetchingEmployees(true);
    try {
      const response = await fetch("/api/employees");
      if (response.ok) {
        const result = await response.json();
        setEmployees(result.data || []);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
      setEmployees([]);
    } finally {
      setFetchingEmployees(false);
    }
  };

  const handleGeneratePayslips = async () => {
    if (!selectedMonth || !selectedYear || selectedEmployees.length === 0) {
      alert("Please select month, year, and at least one employee");
      return;
    }

    setLoadingState(true);
    try {
      const response = await fetch("/api/salary/payslip/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          month: selectedMonth,
          year: selectedYear,
          employeeIds: selectedEmployees,
        }),
      });

      if (response.ok) {
        const blob = await response.blob();
        if (blob.size === 0) {
          throw new Error("Received empty file");
        }

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `payslips_${selectedMonth}_${selectedYear}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        alert("Payslips generated successfully!");
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(`Error generating payslips: ${errorData.error || `Server error (${response.status})`}`);
      }
    } catch (error) {
      console.error("Error:", error);
      alert(`Error generating payslips: ${error.message}`);
    } finally {
      setLoadingState(false);
    }
  };

  const toggleEmployeeSelection = (employeeId) => {
    setSelectedEmployees((prev) =>
      prev.includes(employeeId)
        ? prev.filter((id) => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((emp) => {
      const name = String(emp.name || "").toLowerCase();
      const code = String(emp.emp_code || emp.employee_id || emp.id || "").toLowerCase();
      return name.includes(q) || code.includes(q);
    });
  }, [employees, searchQuery]);

  const allFilteredSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((emp) => selectedEmployees.includes(emp.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredEmployees.map((e) => e.id));
      setSelectedEmployees((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      const merged = new Set([
        ...selectedEmployees,
        ...filteredEmployees.map((e) => e.id),
      ]);
      setSelectedEmployees(Array.from(merged));
    }
  };

  const getInitials = (name = "") =>
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "EM";

  const step1Done = Boolean(selectedMonth && selectedYear);
  const step2Done = selectedEmployees.length > 0;
  const periodLabel = step1Done
    ? `${MONTHS[Number(selectedMonth) - 1]} ${selectedYear}`
    : "Not Selected";

  if (loading) return <PayslipGenerationLoading />;
  if (!sessionUser || !isAuthorized) return null;

  return (
    <div className="flex h-screen bg-[#f4f6fb] font-sans overflow-hidden">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0">
          <Header user={sessionUser} />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-7 lg:py-6 pb-12">
          <div className="max-w-[1440px] mx-auto space-y-5">

            {/* ── Page Header ── */}
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight">
                Bulk Payslip Generation
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Generate and download payslips for multiple employees
              </p>
            </div>

            {/* ── Stepper Bar ── */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-sm px-5 py-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 flex-1">
                  <div
                    className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${step1Done ? "bg-emerald-500 text-white" : "bg-blue-600 text-white"
                      }`}
                  >
                    {step1Done ? <BiCheck className="w-4 h-4" /> : "1"}
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-800 whitespace-nowrap">
                    Select Period
                  </span>
                  <div className={`hidden sm:block h-0.5 flex-1 ${step1Done ? "bg-emerald-400" : "bg-slate-200"}`} />
                </div>

                <div className="flex items-center gap-2.5 flex-1">
                  <div
                    className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${step2Done
                      ? "bg-emerald-500 text-white"
                      : step1Done
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                  >
                    {step2Done ? <BiCheck className="w-4 h-4" /> : "2"}
                  </div>
                  <span className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${step1Done ? "text-slate-800" : "text-slate-400"}`}>
                    Select Employees
                  </span>
                  <div className={`hidden sm:block h-0.5 flex-1 ${step2Done ? "bg-emerald-400" : "bg-slate-200"}`} />
                </div>

                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold ${step1Done && step2Done
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                  >
                    3
                  </div>
                  <span className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${step1Done && step2Done ? "text-slate-800" : "text-slate-400"}`}>
                    Generate CSV
                  </span>
                </div>
              </div>
            </section>

            {/* ── 4 Real-Time KPI Cards ── */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-500">Total Employees</span>
                  <BiGroup className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-2xl font-extrabold text-slate-900">{employees.length}</p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-500">Selected Staff</span>
                  <BiUserCheck className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-2xl font-extrabold text-blue-600">
                  {selectedEmployees.length}
                  <span className="text-sm font-medium text-slate-400 ml-1">/ {employees.length}</span>
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-500">Pay Period</span>
                  <BiCalendar className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-lg font-extrabold text-slate-900 truncate mt-0.5">{periodLabel}</p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-500">Status</span>
                  <BiCheckCircle className="w-4 h-4 text-emerald-500" />
                </div>
                <p className="text-xl font-extrabold text-slate-900">
                  {loadingState ? "Generating..." : step1Done && step2Done ? "Ready" : "Pending"}
                </p>
              </div>
            </section>

            {/* ── Filter & Action Toolbar ── */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="">Select Month</option>
                    {MONTHS.map((month, index) => (
                      <option key={month} value={index + 1}>{month}</option>
                    ))}
                  </select>

                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  >
                    <option value="">Select Year</option>
                    {[2024, 2025, 2026].map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>

                  <div className="relative flex-1 max-w-sm">
                    <BiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search name or ID..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={fetchEmployees}
                    disabled={fetchingEmployees}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <BiRefresh className={`w-4 h-4 ${fetchingEmployees ? "animate-spin" : ""}`} />
                    Refresh
                  </button>

                  <button
                    type="button"
                    onClick={toggleSelectAllFiltered}
                    disabled={filteredEmployees.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <BiUserCheck className="w-4 h-4" />
                    {allFilteredSelected ? "Clear Selection" : "Select All"}
                  </button>

                  <button
                    type="button"
                    onClick={handleGeneratePayslips}
                    disabled={loadingState}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <BiDownload className="w-4 h-4" />
                    {loadingState ? "Generating..." : "Generate Payslips"}
                  </button>
                </div>
              </div>
            </section>

            {/* ── Employee Selection Table ── */}
            <section className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm sm:text-[15px] font-bold text-slate-800">
                  Select Employees {step1Done && <span className="text-slate-400 font-medium">({periodLabel})</span>}
                </h2>
                <span className="text-xs font-semibold text-slate-500">
                  {selectedEmployees.length} selected
                </span>
              </div>

              <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider z-10">
                    <tr>
                      <th className="py-3 px-5 w-12">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                          disabled={filteredEmployees.length === 0}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Employee ID</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                    {fetchingEmployees ? (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-slate-400">
                          Loading employees...
                        </td>
                      </tr>
                    ) : filteredEmployees.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-14 text-center text-slate-400">
                          No employees found.
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((employee) => {
                        const isSelected = selectedEmployees.includes(employee.id);
                        return (
                          <tr
                            key={employee.id}
                            onClick={() => toggleEmployeeSelection(employee.id)}
                            className={`cursor-pointer transition-colors ${isSelected ? "bg-blue-50/50" : "hover:bg-slate-50/70"
                              }`}
                          >
                            <td className="py-3 px-5" onClick={(e) => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                id={`employee-${employee.id}`}
                                checked={isSelected}
                                onChange={() => toggleEmployeeSelection(employee.id)}
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                                  {getInitials(employee.name)}
                                </div>
                                <span className="font-semibold text-slate-800">{employee.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-slate-600 font-mono text-xs">
                              {employee.emp_code || employee.employee_id || `#${employee.id}`}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${isSelected
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-slate-50 text-slate-500 border-slate-200"
                                  }`}
                              >
                                {isSelected ? "Selected" : "Unselected"}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing {filteredEmployees.length} of {employees.length} employees
                </span>
                <span className="font-semibold text-slate-700">
                  Selected: {selectedEmployees.length}
                </span>
              </div>
            </section>

            <Footer />
          </div>
        </main>
      </div>
    </div>
  );
}

// Main export with Suspense boundary
export default function PayslipGeneration() {
  return (
    <Suspense fallback={<PayslipGenerationLoading />}>
      <PayslipGenerationContent />
    </Suspense>
  );
}