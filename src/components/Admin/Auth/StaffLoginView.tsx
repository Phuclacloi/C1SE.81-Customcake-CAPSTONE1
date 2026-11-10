"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStaffAuthStore } from "@/stores/staffAuthStore";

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
    <div className="min-h-screen bg-[#280006] text-[#FFF8F4] flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2 border-b border-[#C9A45C]/20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#4C0816] border border-[#C9A45C]/50 flex items-center justify-center">
            <span className="material-symbols-outlined text-[#C9A45C] text-[18px]">shield_person</span>
          </div>
          <div>
            <span className="font-headline text-sm font-bold text-[#FFF8F4] block leading-none">
              CustomCakeAI — Internal Workstation Portal
            </span>
            <span className="text-[10px] text-[#C9A45C] uppercase tracking-wider font-semibold">
              Dedicated Staff &amp; Executive Access Gate
            </span>
          </div>
        </div>
        <Link
          href="/home"
          className="text-xs text-[#EDCDBE] hover:text-[#FFDEA4] flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#4C0816]/70 border border-[#C9A45C]/25 transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">storefront</span>
          <span>Customer Storefront</span>
        </Link>
      </header>

      <main className="max-w-5xl w-full mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 bg-[#FFF8F4] text-[#1D1B19] rounded-xl p-5 sm:p-6 border border-[#C9A45C]/40 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#7A3E2D] block">
                  Provisioned Personnel Only
                </span>
                <h1 className="font-headline text-xl font-bold text-[#280006]">
                  Staff &amp; Admin Sign In
                </h1>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#4C0816]/10 text-[#4C0816] text-[10px] font-bold uppercase tracking-wider">
                No Public Sign-Up
              </span>
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-red-600 shrink-0">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-emerald-600 shrink-0">check_circle</span>
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4C0816] mb-1">
                  Staff Username / Email / Code
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined text-[17px] text-[#71594D] absolute left-3 top-1/2 -translate-y-1/2">
                    badge
                  </span>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="nguyenhuuphuc@123 or sales@customcake.vn"
                    className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-white border border-[#7A3E2D]/30 rounded-lg text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4C0816] mb-1">
                  Workstation Password
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined text-[17px] text-[#71594D] absolute left-3 top-1/2 -translate-y-1/2">
                    lock
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter workstation password"
                    className="w-full pl-9 pr-9 py-2 text-xs font-medium bg-white border border-[#7A3E2D]/30 rounded-lg text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71594D] hover:text-[#4C0816]"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#4C0816] hover:bg-[#5E0B1D] text-[#FFDEA4] font-bold text-xs uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span>{isSubmitting ? "Verifying Workstation Role..." : "Authenticate & Open Role GUI"}</span>
              </button>
            </form>
          </div>

          <div className="mt-5 pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-between text-[11px] text-[#71594D]">
            <span>Active Session: <strong className="text-[#280006]">{currentStaff.fullName} ({currentStaff.roleCode})</strong></span>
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
              className="text-[#4C0816] font-bold underline"
            >
              Resume Portal ↗
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#3A0510] rounded-xl p-5 border border-[#C9A45C]/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Role-Based Routing Directory
                </span>
                <h2 className="font-headline text-base font-bold text-[#FFF8F4]">
                  Provisioned Accounts (Click to Fill)
                </h2>
              </div>
              <span className="text-[10px] text-[#EDCDBE] font-mono">Pass: 1234565</span>
            </div>

            <div className="space-y-2 max-h-[310px] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => handleSelectQuickAccount("nguyenhuuphuc@123", "1234565")}
                className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between ${
                  identifier === "nguyenhuuphuc@123"
                    ? "bg-[#4C0816] border-[#C9A45C] shadow-sm"
                    : "bg-[#280006]/70 border-[#7A3E2D]/40 hover:border-[#C9A45C]/60"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#FFDEA4] truncate">Nguyen Huu Phuc</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-bold rounded border bg-[#4C0816] text-[#FFDEA4] border-[#C9A45C]/40">
                      ADMIN
                    </span>
                  </div>
                  <div className="text-[11px] text-[#EDCDBE] font-mono truncate mt-0.5">
                    ID: nguyenhuuphuc@123 • Pass: 1234565
                  </div>
                </div>
                <span className="text-[10px] font-bold text-[#C9A45C] shrink-0 ml-2">
                  → /admin/dashboard
                </span>
              </button>

              {directory.map((item) => {
                const targetRoute =
                  item.roleBadge === "NV-BH"
                    ? "/sales/dashboard"
                    : item.roleBadge === "NV-BEP"
                    ? "/kitchen/board"
                    : "/decorator/board";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectQuickAccount(item.email, "1234565")}
                    className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between ${
                      identifier === item.email
                        ? "bg-[#4C0816] border-[#C9A45C] shadow-sm"
                        : "bg-[#280006]/70 border-[#7A3E2D]/40 hover:border-[#C9A45C]/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#FFF8F4] truncate">{item.fullName}</span>
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-bold rounded border ${getRolePillStyle(
                            item.roleBadge
                          )}`}
                        >
                          {item.roleBadge}
                        </span>
                        {item.status !== "ACTIVE" && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-red-900/60 text-red-200">
                            LOCKED
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#EDCDBE] font-mono truncate mt-0.5">
                        {item.email} • {item.workstation}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#C9A45C] shrink-0 ml-2">
                      → {targetRoute}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/40 text-[10px] text-[#EDCDBE] leading-relaxed">
            Role assignments updated in <strong>/admin/staff</strong> immediately re-route the corresponding staff member to their new workstation GUI upon login.
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-[11px] text-[#EDCDBE]/70 py-2 border-t border-[#C9A45C]/15">
        CustomCakeAI Internal Access Control • Separated from Customer Storefront Login
      </footer>
    </div>
  );
}
