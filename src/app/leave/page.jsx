"use client";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Sidebar from "@/components/sidebar";
import { useSession } from "@/context/SessionContext";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BiArrowBack,
  BiCalendar,
  BiCheckCircle,
  BiDownload,
  BiErrorCircle,
  BiPrinter,
  BiReset,
  BiSend,
  BiUser,
} from "react-icons/bi";

export default function LeaveApplicationForm() {
  const router = useRouter();
  const { user, loading: authLoading } = useSession();
  const printRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const today = new Date().toISOString().split("T")[0];

  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [formData, setFormData] = useState({
    employee_id: "",
    leave_type: "Sick Leave",
    from_date: "",
    to_date: "",
    reason: "",
  });

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      fetchEmployees();
    }
  }, [user, authLoading, router]);

  const fetchEmployees = async () => {
    try {
      const response = await fetch("/api/employees");
      const result = await response.json();
      if (result.success) {
        setEmployees(result.data || []);
      }
    } catch (err) {
      console.error("Fetch Error:", err);
    }
  };

  const totalDays = () => {
    if (!formData.from_date || !formData.to_date) return 0;
    const from = new Date(formData.from_date);
    const to = new Date(formData.to_date);
    const diff = Math.ceil((to - from) / (1000 * 60 * 60 * 24)) + 1;
    return diff > 0 ? diff : 0;
  };

  const days = totalDays();

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employee_id) {
      setError("Please select an employee.");
      return;
    }
    if (!formData.leave_type) {
      setError("Please select a leave type.");
      return;
    }
    if (!formData.from_date || !formData.to_date) {
      setError("Please select dates.");
      return;
    }
    if (days <= 0) {
      setError("To Date must be on or after From Date.");
      return;
    }
    if (!formData.reason.trim()) {
      setError("Please provide a reason.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      const res = await fetch("/api/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: selectedEmployee?.id || formData.employee_id,
          leave_type: formData.leave_type,
          from_date: formData.from_date,
          to_date: formData.to_date,
          reason: formData.reason.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSubmitted(true);
        setTimeout(() => {
          handleDownload();
        }, 1000);
        setTimeout(() => {
          setSubmitted(false);
          handleReset();
        }, 3000);
      } else {
        setError(data.error || "Submission failed.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => window.print();

  const handleDownload = () => {
    const content = `
LEAVE APPLICATION - GYANTI MULTISERVICES PVT LTD
NAKHA NO 1, MOHARIPUR, GORAKHPUR - 273001, Uttar Pradesh

Employee Name: ${selectedEmployee?.name || "N/A"}
Employee ID: ${selectedEmployee?.emp_code || "N/A"}
Email: ${selectedEmployee?.email || "N/A"}
Phone: ${selectedEmployee?.phone || "N/A"}

Leave Type: ${formData.leave_type}
From Date: ${formData.from_date}
To Date: ${formData.to_date}
No. of Days: ${days}

Reason: ${formData.reason}

Application Date: ${today}
Status: Pending Approval

Digital Signatures:
_________________________
Employee Signature

_________________________
HR / Admin Signature

_________________________
Manager Approval
    `.trim();

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `leave-application-${selectedEmployee?.emp_code || "employee"}-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFormData({
      employee_id: "",
      leave_type: "Sick Leave",
      from_date: "",
      to_date: "",
      reason: "",
    });
    setSelectedEmployee(null);
    setSubmitted(false);
    setError("");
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

  const leaveTypes = [
    { value: "Sick Leave", code: "SL", desc: "Medical / Health" },
    { value: "Casual Leave", code: "CL", desc: "Personal Work" },
    { value: "Unpaid Leave", code: "UL", desc: "Loss of Pay" },
  ];

  return (
    <div className="flex h-screen bg-[#f4f6fb] overflow-hidden font-sans">
      <div className="flex-shrink-0 z-50 no-print">
        <Sidebar />
      </div>

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <div className="flex-shrink-0 no-print">
          <Header />
        </div>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 lg:px-8 lg:py-6 pb-12">
          <div className="max-w-4xl mx-auto">
            {/* ── Top Action Bar ── */}
            <div className="no-print mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  title="Back"
                >
                  <BiArrowBack className="w-4 h-4" />
                </button>
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight leading-tight">
                    Leave Application
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Submit a new leave request or print the official form
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!formData.employee_id}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <BiDownload className="w-4 h-4" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <BiPrinter className="w-4 h-4" />
                  Print / PDF
                </button>
              </div>
            </div>

            {/* ── Printable Leave Form Card ── */}
            <div
              ref={printRef}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden print-container"
            >
              {/* Company Header */}
              <div className="bg-white border-b border-slate-200 px-6 sm:px-8 py-6 flex items-center gap-5 print-header">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0 print-logo">
                  <svg viewBox="0 0 60 60" className="w-9 h-9" fill="none">
                    <circle cx="30" cy="30" r="28" fill="#dbeafe" />
                    <path
                      d="M30 12 C30 12,14 28,14 38 a16 16 0 0 0 32 0 C46 28 30 12 30 12Z"
                      fill="#2563eb"
                      opacity="0.92"
                    />
                    <path
                      d="M30 22 C30 22,22 33,22 39 a8 8 0 0 0 16 0 C38 33 30 22 30 22Z"
                      fill="#eff6ff"
                      opacity="0.85"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h2 className="text-slate-900 text-lg sm:text-xl font-extrabold tracking-tight print-company-name">
                    Gyanti Multiservices Pvt Ltd
                  </h2>
                  <p className="text-slate-500 text-xs mt-1 tracking-wide print-address">
                    NAKHA NO 1, MOHARIPUR, GORAKHPUR – 273001 &nbsp;|&nbsp; State: Uttar Pradesh
                  </p>
                </div>
              </div>

              {/* Title Strip */}
              <div className="bg-slate-50 border-b border-slate-200/80 py-2.5 px-6 text-center print-title-strip">
                <span className="text-slate-700 font-bold tracking-[0.18em] uppercase text-xs">
                  Leave Application Form
                </span>
              </div>

              {/* Success Banner */}
              {submitted && (
                <div className="mx-6 mt-6 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3.5 flex items-start gap-3 no-print">
                  <BiCheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-emerald-800 text-sm">
                      Leave request submitted successfully!
                    </p>
                    <p className="text-emerald-700 text-xs mt-0.5">
                      Status: Pending approval. Downloading copy shortly.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="px-6 sm:px-8 py-7 space-y-7 print-form">
                {/* ── 1. Employee Info ── */}
                <Section title="1. Employee Information" icon={BiUser}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    <Field label="Select Employee *">
                      <select
                        value={formData.employee_id}
                        onChange={(e) => {
                          const empId = e.target.value;
                          handleChange("employee_id", empId);
                          const emp = employees.find(
                            (item) => String(item.id) === String(empId)
                          );
                          setSelectedEmployee(emp || null);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all print-input"
                        required
                      >
                        <option value="">Select Employee</option>
                        {employees.map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employee.name} ({employee.emp_code})
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Employee ID">
                      <FormInput
                        readOnly
                        value={selectedEmployee?.emp_code || ""}
                        placeholder="EMP-XXXX"
                      />
                    </Field>

                    <Field label="Email Address">
                      <FormInput
                        readOnly
                        value={selectedEmployee?.email || ""}
                        placeholder="Email Address"
                      />
                    </Field>

                    <Field label="Phone Number">
                      <FormInput
                        readOnly
                        value={selectedEmployee?.phone || ""}
                        placeholder="Phone Number"
                      />
                    </Field>
                  </div>
                </Section>

                {/* ── 2. Leave Type ── */}
                <Section title="2. Type of Leave">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {leaveTypes.map(({ value, code, desc }) => {
                      const active = formData.leave_type === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => handleChange("leave_type", value)}
                          className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer print-radio-card ${active
                            ? "border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                            }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${active ? "border-blue-600 bg-blue-600" : "border-slate-300"
                              }`}
                          >
                            {active && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`font-bold text-sm leading-tight ${active ? "text-blue-700" : "text-slate-700"
                                }`}
                            >
                              {value}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 print-hide-desc">
                              {code} · {desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Section>

                {/* ── 3. Leave Period ── */}
                <Section title="3. Leave Period" icon={BiCalendar}>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4 items-end">
                    <Field label="From Date *">
                      <FormInput
                        type="date"
                        value={formData.from_date}
                        onChange={(v) => handleChange("from_date", v)}
                        min={today}
                        required
                      />
                    </Field>

                    <Field label="To Date *">
                      <FormInput
                        type="date"
                        value={formData.to_date}
                        onChange={(v) => handleChange("to_date", v)}
                        min={formData.from_date || today}
                        required
                      />
                    </Field>

                    <Field label="Total Days">
                      <div className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50/60 text-center text-sm font-extrabold text-blue-700">
                        {days > 0 ? `${days} ${days === 1 ? "Day" : "Days"}` : "0 Days"}
                      </div>
                    </Field>
                  </div>
                </Section>

                {/* ── 4. Reason ── */}
                <Section title="4. Reason for Leave">
                  <Field label="Please describe the reason *">
                    <textarea
                      value={formData.reason}
                      onChange={(e) => handleChange("reason", e.target.value)}
                      required
                      rows={4}
                      placeholder="Write the reason for your leave request..."
                      className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white placeholder:text-slate-400 resize-none transition print-textarea"
                    />
                  </Field>
                </Section>

                {/* ── 5. Declaration & Signatures ── */}
                <Section title="5. Declaration & Signatures">
                  <div className="space-y-5">
                    <div className="max-w-xs">
                      <Field label="Application Date">
                        <FormInput type="date" value={today} readOnly />
                      </Field>
                    </div>

                    <div className="grid grid-cols-3 gap-6 pt-2">
                      {["Employee Signature", "HR / Admin Signature", "Manager Approval"].map(
                        (sig) => (
                          <div key={sig} className="flex flex-col items-center gap-2">
                            <div className="w-full h-14 border-b border-dashed border-slate-300 print-sig-line" />
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 text-center leading-tight">
                              {sig}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </Section>

                {/* Error */}
                {error && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 text-sm flex items-center gap-2 no-print">
                    <BiErrorCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Form Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100 no-print">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="sm:flex-none px-5 py-2.5 border border-slate-200 bg-white text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition-colors text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BiReset className="w-4 h-4" />
                    Reset
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="sm:flex-none px-5 py-2.5 border border-slate-300 bg-slate-50 text-slate-700 rounded-xl font-semibold hover:bg-slate-100 transition-colors text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BiPrinter className="w-4 h-4" />
                    Print / Save PDF
                  </button>

                  {!submitted && (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                    >
                      {submitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <BiSend className="w-4 h-4" />
                          Submit Leave Request
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>

              {/* Document Footer */}
              <div className="bg-slate-50 border-t border-slate-100 py-3 px-6 text-center text-[11px] text-slate-400 print-footer">
                Gyanti Multiservices Pvt Ltd &nbsp;|&nbsp; NAKHA NO 1, MOHARIPUR, GORAKHPUR-273001, UP
              </div>
            </div>

            <div className="mt-6 no-print">
              <Footer />
            </div>
          </div>
        </main>
      </div>

      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }

          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }

          html,
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
            font-size: 10px !important;
          }

          main {
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
          }

          .print-container {
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            border-radius: 0 !important;
            border: 1px solid #e2e8f0 !important;
            box-shadow: none !important;
          }

          .print-header {
            padding: 8px 14px !important;
            gap: 10px !important;
          }

          .print-logo {
            width: 36px !important;
            height: 36px !important;
          }

          .print-logo svg {
            width: 24px !important;
            height: 24px !important;
          }

          .print-company-name {
            font-size: 14px !important;
            margin: 0 !important;
          }

          .print-address {
            font-size: 8px !important;
            margin-top: 1px !important;
          }

          .print-title-strip {
            padding: 4px 0 !important;
          }

          .print-form {
            padding: 10px 16px !important;
          }

          .print-form > * + * {
            margin-top: 10px !important;
          }

          .print-input {
            padding: 4px 8px !important;
            font-size: 10px !important;
            border-radius: 6px !important;
          }

          .print-textarea {
            font-size: 10px !important;
            min-height: 44px !important;
            max-height: 60px !important;
            padding: 4px 8px !important;
            overflow: hidden !important;
          }

          .print-radio-card {
            padding: 6px 8px !important;
            border-radius: 6px !important;
          }

          .print-hide-desc {
            display: none !important;
          }

          .print-sig-line {
            height: 28px !important;
          }

          .print-footer {
            padding: 4px 12px !important;
            font-size: 8px !important;
          }
        }
      `}</style>
    </div>
  );
}

/* ─── Reusable Sub-components ─── */

function Section({ title, icon: Icon, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-slate-100">
        {Icon && <Icon className="w-4 h-4 text-blue-600" />}
        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold text-slate-500">{label}</label>
      {children}
    </div>
  );
}

function FormInput({ value, onChange, readOnly, placeholder, type = "text", min, required }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange ? (e) => onChange(e.target.value) : undefined}
      readOnly={readOnly}
      placeholder={placeholder}
      min={min}
      required={required}
      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition-all print-input ${readOnly
        ? "bg-slate-50 border-slate-200 text-slate-500 cursor-default"
        : "bg-white border-slate-200 text-slate-800 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
        } placeholder:text-slate-400`}
    />
  );
}