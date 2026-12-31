'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function PayslipPrintContent() {
  const searchParams = useSearchParams();
  const name = searchParams.get('name') || 'Employee Name';
  const empCode = searchParams.get('emp_code') || 'EMP-000';
  const designation = searchParams.get('designation') || 'Staff';
  const department = searchParams.get('department') || 'Operations';
  const monthNum = Number(searchParams.get('month') || new Date().getMonth() + 1);
  const year = searchParams.get('year') || new Date().getFullYear();
  const monthName = MONTHS[monthNum - 1] || 'Month';
  const payableDays = searchParams.get('days') || '0';
  const totalDays = searchParams.get('total_days') || '31';
  const bankAc = searchParams.get('bank_ac') || '—';
  const pan = searchParams.get('pan') || '—';

  const basic = Number(searchParams.get('basic') || 0);
  const hra = Number(searchParams.get('hra') || 0);
  const conveyance = Number(searchParams.get('conveyance') || 0);
  const special = Number(searchParams.get('special') || 0);
  const bonus = Number(searchParams.get('bonus') || 0);
  const gross = Number(searchParams.get('gross') || basic + hra + conveyance + special + bonus);

  const pf = Number(searchParams.get('pf') || 0);
  const esi = Number(searchParams.get('esi') || 0);
  const pt = Number(searchParams.get('pt') || 0);
  const lop = Number(searchParams.get('lop') || 0);
  const advance = Number(searchParams.get('advance') || 0);
  const totalDeductions = Number(searchParams.get('deductions') || pf + esi + pt + lop + advance);
  const net = Number(searchParams.get('net') || Math.max(0, gross - totalDeductions));

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 print:bg-white print:p-0">
      <div className="max-w-[780px] mx-auto mb-4 flex justify-end gap-2 print:hidden">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 shadow-sm cursor-pointer"
        >
          Print / Save PDF
        </button>
      </div>

      <div className="max-w-[780px] mx-auto bg-white p-8 shadow-sm border border-slate-200 print:shadow-none print:border-0 text-slate-900 font-sans">
        {/* Header */}
        <div className="flex items-center gap-4 pb-4 border-b border-slate-200">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-xl shrink-0">
            G
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900">
              GYANTI MULTISERVICES PVT LTD
            </h1>
            <p className="text-xs text-slate-500">
              NAKHA NO 1, MOHARIPUR, GORAKHPUR – 273001, Uttar Pradesh
            </p>
          </div>
        </div>

        {/* Title Banner */}
        <div className="my-4 py-2 px-4 bg-blue-50 text-center rounded">
          <h2 className="text-sm font-extrabold tracking-wide text-slate-900 uppercase">
            SALARY PAYSLIP – {monthName.toUpperCase()} {year}
          </h2>
        </div>

        {/* Employee Info Grid */}
        <div className="grid grid-cols-2 border border-slate-300 text-xs mb-5">
          <div className="border-r border-slate-300 divide-y divide-slate-200">
            <div className="px-3 py-2"><span className="font-bold">Employee Name:</span> {name}</div>
            <div className="px-3 py-2"><span className="font-bold">Employee ID:</span> {empCode}</div>
            <div className="px-3 py-2"><span className="font-bold">Designation:</span> {designation}</div>
            <div className="px-3 py-2"><span className="font-bold">Department:</span> {department}</div>
          </div>
          <div className="divide-y divide-slate-200">
            <div className="px-3 py-2"><span className="font-bold">Pay Period:</span> {monthName} {year}</div>
            <div className="px-3 py-2"><span className="font-bold">Payable Days:</span> {payableDays} / {totalDays}</div>
            <div className="px-3 py-2"><span className="font-bold">Bank A/C:</span> {bankAc}</div>
            <div className="px-3 py-2"><span className="font-bold">PAN:</span> {pan}</div>
          </div>
        </div>

        {/* Earnings & Deductions */}
        <div className="grid grid-cols-2 gap-4 mb-5 text-xs">
          <table className="w-full border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300">
                <th colSpan={2} className="py-2 px-3 text-center font-bold text-slate-800">EARNINGS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr><td className="px-3 py-2">Basic Salary</td><td className="px-3 py-2 text-right font-medium">{fmt(basic)}</td></tr>
              <tr><td className="px-3 py-2">HRA</td><td className="px-3 py-2 text-right font-medium">{fmt(hra)}</td></tr>
              <tr><td className="px-3 py-2">Conveyance Allowance</td><td className="px-3 py-2 text-right font-medium">{fmt(conveyance)}</td></tr>
              <tr><td className="px-3 py-2">Special Allowance</td><td className="px-3 py-2 text-right font-medium">{fmt(special)}</td></tr>
              <tr><td className="px-3 py-2">Overtime / Bonus</td><td className="px-3 py-2 text-right font-medium">{fmt(bonus)}</td></tr>
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 border-t border-slate-300 font-bold">
                <td className="px-3 py-2">Gross Earnings</td>
                <td className="px-3 py-2 text-right">{fmt(gross)}</td>
              </tr>
            </tfoot>
          </table>

          <table className="w-full border border-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300">
                <th colSpan={2} className="py-2 px-3 text-center font-bold text-slate-800">DEDUCTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr><td className="px-3 py-2">Provident Fund (PF)</td><td className="px-3 py-2 text-right font-medium">{fmt(pf)}</td></tr>
              <tr><td className="px-3 py-2">ESI</td><td className="px-3 py-2 text-right font-medium">{fmt(esi)}</td></tr>
              <tr><td className="px-3 py-2">Professional Tax</td><td className="px-3 py-2 text-right font-medium">{fmt(pt)}</td></tr>
              <tr><td className="px-3 py-2">Loss of Pay (LOP)</td><td className="px-3 py-2 text-right font-medium">{fmt(lop)}</td></tr>
              <tr><td className="px-3 py-2">Advance / Other</td><td className="px-3 py-2 text-right font-medium">{fmt(advance)}</td></tr>
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 border-t border-slate-300 font-bold">
                <td className="px-3 py-2">Total Deductions</td>
                <td className="px-3 py-2 text-right">{fmt(totalDeductions)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Net Payable */}
        <div className="bg-blue-50 border border-blue-100 rounded p-4 mb-10">
          <div className="text-base font-extrabold text-slate-900">
            Net Payable Salary: {fmt(net)}
          </div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-3 gap-8 pt-6 text-center text-xs text-slate-700">
          <div className="border-t border-dashed border-slate-400 pt-2">Employee Signature</div>
          <div className="border-t border-dashed border-slate-400 pt-2">HR / Admin Signature</div>
          <div className="border-t border-dashed border-slate-400 pt-2">Authorized Signatory</div>
        </div>

        <p className="text-center text-[10px] text-slate-500 mt-6">
          This is a computer-generated payslip and does not require a physical signature.
        </p>
      </div>
    </div>
  );
}

export default function PayslipPrintPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading payslip...</div>}>
      <PayslipPrintContent />
    </Suspense>
  );
}
