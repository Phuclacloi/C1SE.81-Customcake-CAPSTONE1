"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStaffAuthStore } from "@/stores/staffAuthStore";
import Icon from "@/components/Common/Icon";

interface DirectoryStaffItem {
  id: string;
  staffCode: string;
  fullName: string;
  email: string;
  role: string;
  roleBadge: string;
  workstation: string;
  status: string;
}

export default function StaffLoginView() {
  const router = useRouter();
  const loginWithCredentials = useStaffAuthStore((s) => s.loginWithCredentials);
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const isAuthenticated = useStaffAuthStore((s) => s.isAuthenticated);
  const logoutStaff = useStaffAuthStore((s) => s.logoutStaff);

  const [identifier, setIdentifier] = useState("nguyenhuuphuc@123");
  const [password, setPassword] = useState("1234565");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [directory, setDirectory] = useState<DirectoryStaffItem[]>([]);

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/admin/staff")
      .then((r) => r.json())
      .then((res) => {
        if (res.status === 1 && Array.isArray(res.data)) {
          setDirectory(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!identifier.trim() || !password) {
      setErrorMsg("Please enter both your staff account ID/email and password.");
      return;
    }
    setIsSubmitting(true);
    const result = await loginWithCredentials(identifier, password);
    setIsSubmitting(false);

    if (!result.ok || !result.staff) {
      setErrorMsg(result.message || "Authentication failed.");
      return;
    }

    setSuccessMsg(
      `Authenticated as ${result.staff.fullName} [${result.staff.roleCode}]. Routing to ${result.redirectPath}...`
    );
    setTimeout(() => {
      router.push(result.redirectPath || "/admin/dashboard");
    }, 350);
  };

  const handleSelectQuickAccount = (accEmail: string, accPass: string) => {
    setIdentifier(accEmail);
    setPassword(accPass);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const getRolePillStyle = (badge: string) => {
    if (badge === "ADMIN") return "bg-[#4C0816] text-[#FFDEA4] border-[#C9A45C]/40";
    if (badge === "NV-BH") return "bg-amber-100 text-amber-900 border-amber-300";
    if (badge === "NV-BEP") return "bg-orange-100 text-orange-900 border-orange-300";
    return "bg-emerald-100 text-emerald-900 border-emerald-300";
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#280006] flex flex-col justify-between relative overflow-hidden">
      {/* Subtle Pastel Decorative Accents (Matching Customer Login) */}
      <div className="absolute -top-16 -right-16 w-96 h-96 bg-[#EDCDBE]/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -left-20 w-80 h-80 bg-[#C9A45C]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 right-1/4 w-96 h-96 bg-[#EDCDBE]/30 rounded-full blur-3xl pointer-events-none" />

      {/* Top Atelier Navigation Bar */}
      <header className="relative z-10 w-full border-b border-[#7A3E2D]/15 bg-white/70 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#4C0816] text-[#FFF8F4] flex items-center justify-center shadow-md">
              <span className="text-xl">🎂</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-headline text-base font-bold text-[#4C0816] tracking-tight">
                  CustomCakeAI
                </span>
                <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase px-2 py-0.5 rounded-full bg-[#4C0816]/5 border border-[#C9A45C]/30">
                  Operations Gate
                </span>
              </div>
              <span className="text-[11px] text-[#71594D] block font-medium">
                Atelier Workstation Authentication Portal
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4] text-xs font-bold text-[#4C0816] shadow-xs hover:shadow transition-all group"
          >
            <Icon name="storefront" className="text-[16px] text-[#7A3E2D] group-hover:text-[#4C0816]" />
            <span>Customer Login</span>
            <Icon name="arrow_forward" className="text-[13px] text-[#7A3E2D] group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </header>

      {/* Main Dual-Card Authentication Container */}
      <main className="relative z-10 max-w-6xl w-full mx-auto my-auto py-8 sm:py-12 px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Left Column: Sign In Form (Card 1) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/15 shadow-xl relative overflow-hidden flex flex-col justify-between space-y-6">
            {/* Subtle internal glow */}
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#EDCDBE]/30 rounded-full blur-xl pointer-events-none" />

            <div>
              {/* Card Header Branding */}
              <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#7A3E2D]/15">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
                    Internal Access Only
                  </span>
                  <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
                    Workstation Sign In
                  </h1>
                  <p className="text-xs text-[#71594D] mt-1">
                    Sign in to access your designated role portal
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center shrink-0 shadow-xs">
                  <Icon name="lock" className="text-[#4C0816] text-[20px]" />
                </div>
              </div>

              {/* Status Alerts */}
              {errorMsg && (
                <div className="mb-4 p-3.5 rounded-2xl bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 text-xs text-[#BA1A1A] font-semibold flex items-center gap-2.5">
                  <Icon name="error" className="text-[18px] text-[#BA1A1A] shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2.5">
                  <Icon name="check_circle" className="text-[18px] text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Form Controls */}
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                    Staff ID, Email or Username
                  </label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#71594D]">
                      <Icon name="badge" className="text-[18px]" />
                    </div>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="nguyenhuuphuc@123 or sales@customcake.vn"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm font-medium text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                    Workstation Password
                  </label>
                  <div className="relative">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#71594D]">
                      <Icon name="key" className="text-[18px]" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm font-medium text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#71594D] hover:text-[#4C0816] font-semibold cursor-pointer"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <span>Verifying Workstation Role...</span>
                    ) : (
                      <>
                        <span>Authenticate &amp; Open Workstation</span>
                        <Icon name="arrow_forward" className="text-[16px]" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Active Session Status Footer */}
            <div className="pt-4 border-t border-[#7A3E2D]/15 flex items-center justify-between text-xs text-[#71594D]">
              {isAuthenticated && currentStaff?.fullName ? (
                <>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span className="truncate">
                      Active Session: <strong className="text-[#280006]">{currentStaff.fullName}</strong> ({currentStaff.roleCode})
                    </span>
                    <button
                      type="button"
                      onClick={() => logoutStaff()}
                      className="text-[11px] text-[#BA1A1A] hover:underline font-medium ml-1 cursor-pointer"
                      title="Clear session and sign in with another account"
                    >
                      (Sign Out)
                    </button>
                  </div>
                  <Link
                    href={
                      currentStaff.role === "ADMIN"
                        ? "/admin/dashboard"
                        : currentStaff.role === "SALES_STAFF"
                        ? "/sales/dashboard"
                        : currentStaff.role === "KITCHEN_STAFF"
                        ? "/kitchen/board"
                        : "/decorator/board"
                    }
                    className="text-xs text-[#4C0816] font-bold hover:underline shrink-0 ml-2 inline-flex items-center gap-0.5"
                  >
                    <span>Resume Portal</span>
                    <Icon name="north_east" className="text-[12px]" />
                  </Link>
                </>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-[#71594D]">
                  <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                  <span>Ready for Staff Authentication</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Pre-Provisioned Accounts Roster (Card 2) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 border-2 border-[#7A3E2D]/15 shadow-xl relative overflow-hidden flex flex-col justify-between">
            {/* Subtle internal glow */}
            <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-[#C9A45C]/15 rounded-full blur-xl pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#7A3E2D]/15">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                    Pre-Provisioned Roster
                  </span>
                  <h2 className="font-headline text-xl font-bold text-[#4C0816]">
                    Workstation Quick Select
                  </h2>
                  <p className="text-xs text-[#71594D] mt-0.5">
                    Click any provisioned staff account to autofill credentials
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[11px] font-mono font-bold text-[#4C0816]">
                  Pass: 1234565
                </span>
              </div>

              {/* Roster Cards List */}
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {/* Admin Pre-Provisioned Card */}
                <button
                  type="button"
                  onClick={() => handleSelectQuickAccount("nguyenhuuphuc@123", "1234565")}
                  className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                    identifier === "nguyenhuuphuc@123"
                      ? "bg-[#FFF1EB] border-2 border-[#4C0816] shadow-xs"
                      : "bg-[#FFF8F4]/70 border-[#7A3E2D]/20 hover:bg-[#FFF1EB]/80 hover:border-[#4C0816]/40"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#280006] truncate">Nguyen Huu Phuc</span>
                      <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-[#4C0816] text-[#FFDEA4] border border-[#C9A45C]/40">
                        ADMIN
                      </span>
                    </div>
                    <div className="text-[11px] text-[#71594D] font-mono truncate mt-0.5">
                      ID: nguyenhuuphuc@123 • Executive Atelier
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#4C0816] bg-white px-2.5 py-1 rounded-full border border-[#7A3E2D]/20 shrink-0 shadow-2xs">
                    → /admin/dashboard
                  </span>
                </button>

                {/* Staff Roster Cards from PostgreSQL */}
                {directory.map((item) => {
                  const targetRoute =
                    item.roleBadge === "NV-BH"
                      ? "/sales/dashboard"
                      : item.roleBadge === "NV-BEP"
                      ? "/kitchen/board"
                      : "/decorator/board";
                  const isSelected = identifier === item.email;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectQuickAccount(item.email, "1234565")}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-[#FFF1EB] border-2 border-[#4C0816] shadow-xs"
                          : "bg-[#FFF8F4]/70 border-[#7A3E2D]/20 hover:bg-[#FFF1EB]/80 hover:border-[#4C0816]/40"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#280006] truncate">{item.fullName}</span>
                          <span
                            className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${getRolePillStyle(
                              item.roleBadge
                            )}`}
                          >
                            {item.roleBadge}
                          </span>
                          {item.status !== "ACTIVE" && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold rounded-full bg-red-100 text-red-700 border border-red-300">
                              LOCKED
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#71594D] font-mono truncate mt-0.5">
                          {item.email} • {item.workstation}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#4C0816] bg-white px-2.5 py-1 rounded-full border border-[#7A3E2D]/20 shrink-0 shadow-2xs">
                        → {targetRoute}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Note & Policy */}
            <div className="mt-4 pt-3 border-t border-[#7A3E2D]/15 text-[11px] text-[#71594D] leading-relaxed">
              Role permissions modified in <strong className="text-[#4C0816]">/admin/staff</strong> automatically update PostgreSQL and instantly re-route the corresponding staff member upon sign in.
            </div>
          </div>
        </div>
      </main>

      {/* Elegant Bottom Footer */}
      <footer className="relative z-10 w-full text-center text-xs text-[#71594D] py-4 border-t border-[#7A3E2D]/15 bg-white/50 backdrop-blur-xs">
        <p>CustomCakeAI Atelier • Internal Operations &amp; Workstations • Da Nang Haute Pâtisserie</p>
      </footer>
    </div>
  );
}
