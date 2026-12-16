"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStaffAuthStore } from "@/stores/staffAuthStore";
import Icon from "@/components/Common/Icon";

export default function StaffLoginView() {
  const router = useRouter();
  const loginWithCredentials = useStaffAuthStore((s) => s.loginWithCredentials);
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const isAuthenticated = useStaffAuthStore((s) => s.isAuthenticated);
  const logoutStaff = useStaffAuthStore((s) => s.logoutStaff);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [requiredRole, setRequiredRole] = useState<string>("");
  const [nextPath, setNextPath] = useState<string>("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setRequiredRole((params.get("requiredRole") || "").toUpperCase());
    setNextPath(params.get("next") || "");
  }, []);

  const roleLabels: Record<string, string> = {
    ADMIN: "Admin (ADMIN)",
    SALES_STAFF: "Sales Staff (NV-BH)",
    KITCHEN_STAFF: "Kitchen Staff (NV-BEP)",
    DECORATOR: "Cake Decorator (NV-DECOR)",
  };

  const canRedirectToNext = (role: string, target: string): boolean => {
    if (!target || !target.startsWith("/")) return false;
    if (role === "ADMIN") return target.startsWith("/admin");
    if (role === "SALES_STAFF") return target.startsWith("/sales");
    if (role === "KITCHEN_STAFF") return target.startsWith("/kitchen");
    if (role === "DECORATOR") return target.startsWith("/decorator") || target.startsWith("/decor");
    return false;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!identifier.trim() || !password) {
      setErrorMsg("Please enter both your staff identifier and password.");
      return;
    }
    setIsSubmitting(true);
    const result = await loginWithCredentials(identifier, password);
    setIsSubmitting(false);

    if (!result.ok || !result.staff) {
      setErrorMsg(result.message || "Invalid staff credentials.");
      return;
    }

    const destination = canRedirectToNext(result.staff.role, nextPath)
      ? nextPath
      : result.redirectPath || "/admin/dashboard";

    setSuccessMsg(
      `Authenticated as ${result.staff.fullName} [${result.staff.roleCode}]. Opening workstation...`
    );
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.location.assign(destination);
      } else {
        router.push(destination);
      }
    }, 200);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#280006] flex flex-col justify-between relative overflow-hidden">
      {/* Subtle Pastel Decorative Accents (Matching Customer Login) */}
      <div className="absolute -top-16 -right-16 w-96 h-96 bg-[#EDCDBE]/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -left-20 w-80 h-80 bg-[#C9A45C]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 right-1/4 w-96 h-96 bg-[#EDCDBE]/30 rounded-full blur-3xl pointer-events-none" />

      {/* Top Atelier Navigation Bar */}
      <header className="relative z-10 w-full border-b border-[#7A3E2D]/15 bg-white/70 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4] text-xs font-bold text-[#4C0816] shadow-xs hover:shadow transition-all group cursor-pointer"
          >
            <Icon name="storefront" className="text-[16px] text-[#7A3E2D] group-hover:text-[#4C0816]" />
            <span>Customer Login</span>
            <Icon name="arrow_forward" className="text-[13px] text-[#7A3E2D] group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </header>

      {/* Main Single Centered Secure Sign In Card */}
      <main className="relative z-10 w-full max-w-md mx-auto my-auto py-10 px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border-2 border-[#7A3E2D]/15 shadow-xl relative overflow-hidden space-y-6">
          {/* Subtle internal glow */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#EDCDBE]/30 rounded-full blur-xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-28 h-28 bg-[#C9A45C]/15 rounded-full blur-xl pointer-events-none" />

          {/* Header Branding */}
          <div className="text-center space-y-2 relative">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#4C0816] text-[#FFF8F4] text-xl shadow-md">
              <Icon name="lock" className="text-[22px]" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold tracking-widest text-[#C9A45C] uppercase block">
                Internal Personnel Only
              </span>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816]">
                Workstation Sign In
              </h1>
            </div>
          </div>

          {/* Status Alerts */}

          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-[#BA1A1A]/10 border border-[#BA1A1A]/30 text-xs text-[#BA1A1A] font-semibold flex items-center gap-2.5">
              <Icon name="error" className="text-[18px] text-[#BA1A1A] shrink-0" />
              <span>{typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg)}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2.5">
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
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-[#71594D]">
                  <Icon name="badge" className="text-[18px]" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter staff username or email"
                  autoComplete="username"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm font-medium text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                Workstation Password
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-[#71594D]">
                  <Icon name="key" className="text-[18px]" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-11 pr-14 py-2.5 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] bg-[#FFF8F4]/50 text-sm font-medium text-[#280006] placeholder-[#71594D]/50 outline-none transition-all"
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

          {/* Active Session Status & Clear Option */}
          <div className="pt-4 border-t border-[#7A3E2D]/15">
            {isAuthenticated && currentStaff?.fullName ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <p className="text-xs font-bold text-[#280006] truncate">
                      {currentStaff.fullName}
                    </p>
                    <p className="text-[11px] text-[#71594D] truncate mt-0.5">
                      {currentStaff.roleCode}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => logoutStaff()}
                    className="h-7 px-2.5 rounded-full border border-[#BA1A1A]/30 bg-[#FFF8F4] text-[11px] font-semibold text-[#BA1A1A] hover:bg-[#BA1A1A]/10 transition-colors whitespace-nowrap cursor-pointer"
                    title="Sign out of this session"
                  >
                    Sign Out
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target =
                        currentStaff.role === "ADMIN"
                          ? "/admin/dashboard"
                          : currentStaff.role === "SALES_STAFF"
                          ? "/sales/dashboard"
                          : currentStaff.role === "KITCHEN_STAFF"
                          ? "/kitchen/board"
                          : "/decorator/board";
                      window.location.assign(target);
                    }}
                    className="h-7 px-3 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-[11px] font-bold transition-colors whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Enter</span>
                    <Icon name="north_east" className="text-[12px]" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-1.5 text-xs text-[#71594D]">
                <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                <span>Ready for Staff Authentication</span>
              </div>
            )}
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
