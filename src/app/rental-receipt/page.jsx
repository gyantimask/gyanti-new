// src/app/rental-receipt/page.jsx
'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';

// Helper functions
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  try {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dateString;
  }
};

const formatCurrency = (amount) => {
  if (!amount || amount === 0) return '₹0';
  return `₹${parseFloat(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
};

// Main Content Component
function RentalReceiptContent() {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const receiptRef = useRef(null);

  // Auth bypass for public access
  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('bypassAuth', 'true');
    }
  }, []);

  const fetchTripData = useCallback(async () => {
    if (!id) {
      setError('Trip ID is missing in the URL.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/rental-receipt?id=${id}`);

      if (!response.ok) {
        throw new Error(`Failed to load data: ${response.status}`);
      }

      const data = await response.json();

      if (!data.trip) {
        throw new Error('No trip data found');
      }

      setTrip(data.trip);
    } catch (err) {
      console.error('Error fetching trip:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTripData();
  }, [fetchTripData]);

  // Auto-download if download=true is in URL
  useEffect(() => {
    if (trip && !loading && searchParams.get('download') === 'true') {
      setTimeout(() => {
        downloadPDF();
      }, 1000); // Wait for rendering
    }
  }, [trip, loading, searchParams]);

  const printReceipt = () => {
    window.print();
  };

  const downloadPDF = async () => {
    const element = receiptRef.current;
    if (!element) return;

    try {
      setDownloading(true);

      // Temporarily override problematic CSS
      const originalStyle = document.createElement('style');
      originalStyle.textContent = `
        * {
          color: #000000 !important;
          background-color: #ffffff !important;
          border-color: #000000 !important;
        }
        .text-green-600, .text-green-700 { color: #16a34a !important; }
        .text-red-600, .text-red-700 { color: #dc2626 !important; }
        .text-blue-600 { color: #2563eb !important; }
        .text-orange-600 { color: #ea580c !important; }
      `;
      document.head.appendChild(originalStyle);

      // Dynamically import libraries
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      // Simple canvas capture
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        allowTaint: true,
        onclone: (clonedDoc) => {
          // Ensure all elements in clone have safe colors
          const allElements = clonedDoc.querySelectorAll('*');
          allElements.forEach(el => {
            el.style.color = '#000000';
            el.style.backgroundColor = '#ffffff';
            el.style.borderColor = '#000000';
          });
        }
      });

      // Remove temporary style
      document.head.removeChild(originalStyle);

      // Create PDF
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = pageWidth - 20; // 10mm margin each side
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 10; // 10mm top margin

      // Add image to PDF
      pdf.addImage(imgData, 'JPEG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Add new pages if content is longer
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 10, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Download PDF
      pdf.save(`Rental-Trip-Receipt-${id}.pdf`);
      
    } catch (err) {
      console.error('PDF Download failed:', err);
      alert('Failed to download PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading rental receipt...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">Error</div>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Action Buttons */}
      <div className="no-print p-4 flex justify-end gap-4 border-b bg-white">
        <button
          onClick={printReceipt}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print
        </button>
        <button
          onClick={downloadPDF}
          disabled={downloading}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium disabled:opacity-50"
        >
          {downloading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Downloading...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download PDF
            </>
          )}
        </button>
      </div>

      {/* Receipt Container */}
      <div
        ref={receiptRef}
        className="print-container max-w-[760px] mx-auto my-4 p-5 bg-white text-slate-800 font-sans text-xs leading-normal rounded-2xl shadow-sm border border-slate-200"
      >
        {/* Header Section */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
              </svg>
            </div>
            <div>
              <div className="text-lg font-extrabold text-slate-900 leading-normal">Gyanti Multiservices Pvt. Ltd.</div>
              <div className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase mt-0.5">
                MULTISERVICES &amp; LOGISTICS
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xl font-black text-slate-900 tracking-tight">RENTAL TRIP RECEIPT</div>
            <div className="inline-block mt-1 px-3 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-xs">
              TRIP ID: #{trip.id}
            </div>
          </div>
        </div>

        {/* Meta Row */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 mb-3">
          <span>
            Receipt Date: <strong className="text-slate-800">{formatDate(trip.created_at)}</strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Generated: <strong className="text-slate-800">{new Date().toLocaleString('en-IN')}</strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Status: <strong className="text-emerald-700">{trip.status || 'Open'}</strong>
          </span>
        </div>

        {/* Trip & Route Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
          <div className="rounded-xl border border-slate-200 p-4 bg-white">
            <div className="text-xs font-bold text-slate-900 mb-2.5">Trip &amp; Driver Details</div>
            <div className="space-y-1.5 text-xs">
              <div className="text-slate-500">
                Vehicle No: <span className="font-bold text-slate-900">{trip.vehicle_no || 'N/A'}</span>
              </div>
              <div className="text-slate-500">
                Driver: <span className="font-bold text-slate-900">{trip.driver_name || 'N/A'}</span>
              </div>
              <div className="text-slate-500">
                Driver Phone: <span className="font-bold text-slate-900">{trip.driver_number || 'N/A'}</span>
              </div>
              <div className="text-slate-500">
                Status: <span className="font-bold text-slate-900">{trip.status || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 bg-white">
            <div className="text-xs font-bold text-slate-900 mb-2.5">Route Information</div>
            <div className="space-y-1.5 text-xs">
              <div className="text-slate-500">
                Source: <span className="font-bold text-slate-900">{trip.source || 'N/A'}</span>
              </div>
              <div className="text-slate-500">
                Destination: <span className="font-bold text-slate-900">{trip.destination || 'N/A'}</span>
              </div>
              <div className="text-slate-500">
                State: <span className="font-bold text-slate-900">{trip.state || 'N/A'}</span>
              </div>
              <div className="text-slate-500">
                Trip Date: <span className="font-bold text-slate-900">{formatDate(trip.created_at)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Details */}
        <div className="mb-3">
          <div className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider mb-2">
            CUSTOMER DETAILS
          </div>
          <div className="rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white">
            <div>
              <div className="text-[11px] text-slate-400">Customer Name:</div>
              <div className="font-bold text-slate-900 mt-0.5">{trip.customer_name || 'N/A'}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Company:</div>
              <div className="font-bold text-slate-900 mt-0.5">{trip.customer_company || 'N/A'}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Contact Phone:</div>
              <div className="font-bold text-slate-900 mt-0.5">{trip.customer_phone || 'N/A'}</div>
            </div>
          </div>
        </div>

        {/* Financial Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="rounded-xl border border-slate-200 p-4 text-center bg-white">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">TOTAL REVENUE</div>
            <div className="text-xl font-black text-slate-900">{formatCurrency(trip.received_amount)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 text-center bg-white">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">TOTAL EXPENSES</div>
            <div className="text-xl font-black text-amber-600">{formatCurrency(trip.total_expense)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 text-center bg-white">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">NET PROFIT / LOSS</div>
            <div
              className={`inline-block px-3 py-0.5 rounded-lg text-xl font-black ${
                Number(trip.profit_loss || 0) >= 0
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-600'
              }`}
            >
              {formatCurrency(trip.profit_loss)}
            </div>
          </div>
        </div>

        {/* Expenses Table */}
        {trip.expenses && trip.expenses.length > 0 && (
          <div className="mb-4">
            <div className="text-xs font-bold text-slate-900 mb-2">Expense Details</div>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="px-3 py-2 w-12">S.NO.</th>
                    <th className="px-3 py-2">VOUCHER NO.</th>
                    <th className="px-3 py-2">EXPENSE DESCRIPTION</th>
                    <th className="px-3 py-2">DURATION / REMARKS</th>
                    <th className="px-3 py-2 text-right">AMOUNT (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {trip.expenses.map((expense, index) => (
                    <tr key={index}>
                      <td className="px-3 py-1.5 text-slate-500">{index + 1}</td>
                      <td className="px-3 py-1.5 font-medium text-slate-700">{expense.voucher_no || '—'}</td>
                      <td className="px-3 py-1.5 text-slate-800">
                        {expense.type ? `${expense.type}${expense.description ? ` - ${expense.description}` : ''}` : expense.description || '—'}
                      </td>
                      <td className="px-3 py-1.5 text-slate-500">{expense.remarks || '—'}</td>
                      <td className="px-3 py-1.5 text-right font-semibold text-slate-900">{formatCurrency(expense.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900">
                    <td colSpan={4} className="px-3 py-2 text-right">Total Expenses</td>
                    <td className="px-3 py-2 text-right">{formatCurrency(trip.total_expense)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Advances Details */}
        {trip.advances && trip.advances.length > 0 && (
          <div className="mb-6">
            <div className="text-xs font-bold text-slate-900 mb-2">Advance Payments</div>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="divide-y divide-slate-100 text-xs">
                {trip.advances.map((advance, index) => (
                  <div key={index} className="px-3 py-2 flex justify-between">
                    <span className="text-slate-700">Advance Payment {index + 1}: {advance.remarks || '—'}</span>
                    <span className="font-bold text-slate-900">{formatCurrency(advance.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Remarks */}
        {trip.remarks && (
          <div className="mb-5 rounded-xl border border-slate-200 p-3 bg-slate-50">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Remarks</div>
            <div className="text-xs text-slate-700">{trip.remarks}</div>
          </div>
        )}

        {/* Footer */}
        <div className="border-t border-slate-200 pt-4 mt-4 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-2 text-[10px] text-slate-500">
          <div>
            <div className="font-bold text-slate-700 mb-0.5">Notes / Disclaimer:</div>
            <div>This is an official computer-generated receipt issued by Gyanti Multiservices Pvt. Ltd.</div>
            <div>No physical signature is required.</div>
          </div>
          <div className="font-bold text-slate-700 uppercase tracking-wider">
            SYSTEM GENERATED • GYANTI MULTISERVICES PVT. LTD.
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          .print-container {
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}

// Main component with Suspense
export default function RentalReceipt() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <RentalReceiptContent />
    </Suspense>
  );
}
