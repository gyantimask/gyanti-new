"use client";
import CstHeader from "@/components/cstHeader";
import Sidebar from "@/components/cstsidebar";
import Footer from "@/components/Footer";
import { useEffect, useState } from "react";

export default function CstProfilePage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("customer") : null;
    if (!saved) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }
    try {
      const parsed = JSON.parse(saved);
      setUser(parsed);
      fetchProfile(parsed.id);
    } catch {
      setError("Invalid customer data");
      setLoading(false);
    }
  }, []);

  const fetchProfile = async (id) => {
    try {
      const res = await fetch(`/api/cst/profile?customer_id=${id}`, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.success) {
        setProfile(data.data);
      } else {
        throw new Error(data.message || "Failed to fetch profile");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-2">{error}</div>
          <a href="/cst/login" className="bg-blue-600 text-white px-4 py-2 rounded">Go to Login</a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <CstHeader />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 pb-16">
          <div className="max-w-5xl mx-auto space-y-5">
            {/* Page Title */}
            <div>
              <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
              <p className="text-sm text-slate-500">View and manage your account details, limits, and assigned stations</p>
            </div>

            {/* Profile Hero Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                  {(profile?.name || "U").charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-xl font-bold text-slate-900">{profile?.name || "-"}</div>
                  <div className="text-sm text-slate-500">{profile?.email || "-"}</div>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {profile?.status === 1 || profile?.status === "1" || profile?.status === "active" ? "Active" : "Inactive"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {profile?.client_type === 2 || profile?.client_type === '2' ? 'Postpaid Client' :
                        profile?.client_type === 1 || profile?.client_type === '1' ? 'Prepaid Client' :
                          profile?.client_type === 3 || profile?.client_type === '3' ? 'Day Limit Client' : 'Client'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      Role: {profile?.role_name || profile?.roleid || "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2-Column Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-base font-bold text-slate-900 mb-1">Account Information</h2>
                <p className="text-xs text-slate-500 mb-4">Personal &amp; Contact Details</p>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Full Name</span>
                    <span className="font-semibold text-slate-900">{profile?.name || "-"}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Email Address</span>
                    <span className="font-semibold text-slate-900">{profile?.email || "-"}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Phone Number</span>
                    <span className="font-semibold text-slate-900">{profile?.phone || "-"}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Account Status</span>
                    <span className="font-semibold text-emerald-700">
                      {profile?.status === 1 || profile?.status === "1" || profile?.status === "active" ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-base font-bold text-slate-900 mb-1">Business &amp; Access Details</h2>
                <p className="text-xs text-slate-500 mb-4">Company &amp; Fuel Quota</p>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Company ID</span>
                    <span className="font-semibold text-slate-900">{profile?.com_id || "-"}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Client Type</span>
                    <span className="font-semibold text-blue-700">
                      {profile?.client_type === 2 || profile?.client_type === '2' ? 'Postpaid' :
                        profile?.client_type === 1 || profile?.client_type === '1' ? 'Prepaid' :
                          profile?.client_type === 3 || profile?.client_type === '3' ? 'Day Limit' : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Daily Limit</span>
                    <span className="font-semibold text-slate-900">{profile?.day_limit || "-"}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">System Role</span>
                    <span className="font-semibold text-slate-900">{profile?.role_name || profile?.roleid || "-"}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Allowed Loading Stations */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-base font-bold text-slate-900 mb-1">Allowed Loading Stations</h2>
              <p className="text-xs text-slate-500 mb-3">Authorized locations for fuel dispatch and filling tickets</p>
              <div className="text-sm font-medium text-slate-800">
                {profile?.allowed_stations || profile?.blocklocation || "-"}
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  );
}
