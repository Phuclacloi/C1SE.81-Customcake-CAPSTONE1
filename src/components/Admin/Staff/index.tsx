"use client";

import React, { useState, useRef } from "react";

export type OperationalRole = "NV-BH" | "NV-BEP" | "NV-DECOR";

export interface AtelierStaff {
  id: string;
  badgeId: string;
  fullName: string;
  initials: string;
  email: string;
  role: OperationalRole;
  roleName: string;
  workstationBay: string;
  workstationIcon: string;
  status: "ACTIVE" | "LOCKED";
  avatarBg: string;
  avatarColor: string;
}

export default function AdminStaffManagementView() {
  // 1. Initial staff directory matching the Atelier operational roster
  const [staffList, setStaffList] = useState<AtelierStaff[]>([
    {
      id: "STF-01",
      badgeId: "#AT-8801",
      fullName: "Nguyen Huu Phuc",
      initials: "NP",
      email: "phuc@bakery.com",
      role: "NV-BH",
      roleName: "Sales Staff [NV-BH]",
      workstationBay: "Front Desk POS / Station S-01",
      workstationIcon: "store",
      status: "ACTIVE",
      avatarBg: "bg-[#4C0816]",
      avatarColor: "text-white",
    },
    {
      id: "STF-02",
      badgeId: "#AT-8802",
      fullName: "Tran Dinh Minh",
      initials: "TM",
      email: "minh@bakery.com",
      role: "NV-BEP",
      roleName: "Kitchen Baker [NV-BEP]",
      workstationBay: "Kitchen Deck Oven / Bay 1 (K-01)",
      workstationIcon: "skillet",
      status: "ACTIVE",
      avatarBg: "bg-[#B45309]",
      avatarColor: "text-white",
    },
    {
      id: "STF-03",
      badgeId: "#AT-8803",
      fullName: "Le Thi Lan Anh",
      initials: "LA",
      email: "lananh@bakery.com",
      role: "NV-DECOR",
      roleName: "Cake Decorator [NV-DECOR]",
      workstationBay: "Decor Studio / Bay 2 (D-02)",
      workstationIcon: "palette",
      status: "ACTIVE",
      avatarBg: "bg-[#71594D]",
      avatarColor: "text-white",
    },
    {
      id: "STF-04",
      badgeId: "#AT-8804",
      fullName: "Vo Thanh Son",
      initials: "TS",
      email: "son@bakery.com",
      role: "NV-BH",
      roleName: "Sales Staff [NV-BH]",
      workstationBay: "Counter Dispatch / Station S-02",
      workstationIcon: "local_shipping",
      status: "ACTIVE",
      avatarBg: "bg-[#4C0816]",
      avatarColor: "text-white",
    },
    {
      id: "STF-05",
      badgeId: "#AT-8805",
      fullName: "Tran Van Duy",
      initials: "VD",
      email: "duy@bakery.com",
      role: "NV-BEP",
      roleName: "Kitchen Baker [NV-BEP]",
      workstationBay: "Kitchen Mixing & Oven / Bay 2 (K-02)",
      workstationIcon: "blender",
      status: "ACTIVE",
      avatarBg: "bg-[#B45309]",
      avatarColor: "text-white",
    },
    {
      id: "STF-06",
      badgeId: "#AT-8806",
      fullName: "Tu Phi Long",
      initials: "PL",
      email: "long@bakery.com",
      role: "NV-DECOR",
      roleName: "Cake Decorator [NV-DECOR]",
      workstationBay: "Decor Studio / Bay 1 (D-01)",
      workstationIcon: "palette",
      status: "ACTIVE",
      avatarBg: "bg-[#71594D]",
      avatarColor: "text-white",
    },
  ]);

  // 2. Filter & Selection state
  const [activeFilter, setActiveFilter] = useState<"ALL" | OperationalRole>("ALL");
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);

  // 3. Form fields state
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("••••••••");
  const [formRole, setFormRole] = useState<OperationalRole>("NV-BH");
  const [formBay, setFormBay] = useState("Front Desk POS / Station S-01 (Da Nang Main Atelier)");
  const [formPin, setFormPin] = useState("4409");

  // 4. Submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [highlightForm, setHighlightForm] = useState(false);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Calculations
  const totalActive = staffList.filter((s) => s.status === "ACTIVE").length;
  const salesCount = staffList.filter((s) => s.role === "NV-BH" && s.status === "ACTIVE").length;
  const kitchenCount = staffList.filter((s) => s.role === "NV-BEP" && s.status === "ACTIVE").length;
  const decorCount = staffList.filter((s) => s.role === "NV-DECOR" && s.status === "ACTIVE").length;

  const filteredStaff = staffList.filter((staff) => {
    if (activeFilter === "ALL") return true;
    return staff.role === activeFilter;
  });

  // Action handlers
  const handleScrollToForm = () => {
    formSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    setHighlightForm(true);
    setTimeout(() => {
      nameInputRef.current?.focus();
      setTimeout(() => setHighlightForm(false), 1800);
    }, 400);
  };

  const handleToggleLock = (id: string) => {
    setStaffList((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: s.status === "ACTIVE" ? "LOCKED" : "ACTIVE" } : s))
    );
  };

  const handleEditStaff = (staff: AtelierStaff) => {
    setEditingStaffId(staff.id);
    setFormName(staff.fullName);
    setFormEmail(staff.email);
    setFormRole(staff.role);
    setFormBay(staff.workstationBay);
    handleScrollToForm();
  };

  const handleResetForm = () => {
    setEditingStaffId(null);
    setFormName("");
    setFormEmail("");
    setFormPassword("••••••••");
    setFormRole("NV-BH");
    setFormBay("Front Desk POS / Station S-01 (Da Nang Main Atelier)");
    setFormPin("4409");
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) return;

    setIsSubmitting(true);

    setTimeout(() => {
      const getInitials = (name: string) => {
        const parts = name.trim().split(" ");
        if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      };

      const roleDetails = {
        "NV-BH": {
          roleName: "Sales Staff [NV-BH]",
          icon: "store",
          avatarBg: "bg-[#4C0816]",
        },
        "NV-BEP": {
          roleName: "Kitchen Baker [NV-BEP]",
          icon: "skillet",
          avatarBg: "bg-[#B45309]",
        },
        "NV-DECOR": {
          roleName: "Cake Decorator [NV-DECOR]",
          icon: "palette",
          avatarBg: "bg-[#71594D]",
        },
      };

      if (editingStaffId) {
        setStaffList((prev) =>
          prev.map((s) =>
            s.id === editingStaffId
              ? {
                  ...s,
                  fullName: formName,
                  initials: getInitials(formName),
                  email: formEmail,
                  role: formRole,
                  roleName: roleDetails[formRole].roleName,
                  workstationBay: formBay,
                  workstationIcon: roleDetails[formRole].icon,
                  avatarBg: roleDetails[formRole].avatarBg,
                }
              : s
          )
        );
      } else {
        const newBadgeNum = 8800 + staffList.length + 1;
        const newStaff: AtelierStaff = {
          id: `STF-${Date.now().toString().slice(-4)}`,
          badgeId: `#AT-${newBadgeNum}`,
          fullName: formName,
          initials: getInitials(formName),
          email: formEmail,
          role: formRole,
          roleName: roleDetails[formRole].roleName,
          workstationBay: formBay,
          workstationIcon: roleDetails[formRole].icon,
          status: "ACTIVE",
          avatarBg: roleDetails[formRole].avatarBg,
          avatarColor: "text-white",
        };
        setStaffList((prev) => [newStaff, ...prev]);
      }

      setIsSubmitting(false);
      setSubmitSuccess(true);

      setTimeout(() => {
        setSubmitSuccess(false);
        handleResetForm();
      }, 2000);
    }, 700);
  };

  return (
    <div className="w-full flex flex-col gap-6 font-sans animate-fade-in">
      {/* =========================================================================
          1. HEADER SECTION & PRIMARY CTA
         ========================================================================= */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#4C0816]/10 flex items-center justify-center text-[#4C0816] shrink-0">
                <span className="material-symbols-outlined text-[24px]">badge</span>
              </div>
              <h1 className="font-headline text-2xl sm:text-3xl font-bold text-[#4C0816] tracking-tight">
                Bakery Staff Accounts &amp; Permissions
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#71594D] mt-1 leading-relaxed">
              Assign roles across the 3 internal operational teams: Sales Staff, Pastry Kitchen, and Cake Decorators.
            </p>
          </div>

          {/* Primary Action Button */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleScrollToForm}
              className="h-11 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2 active:scale-95 whitespace-nowrap"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">person_add</span>
              <span>+ Add New Staff Member</span>
            </button>
          </div>
        </div>

        {/* Quick Filter Bar & Metric Chips */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {/* Chip 1: Total Active Staff */}
          <button
            onClick={() => setActiveFilter("ALL")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all duration-200 ${
              activeFilter === "ALL"
                ? "bg-white text-[#1D1B19] border-2 border-[#4C0816] shadow-xs"
                : "bg-white/80 text-[#71594D] border border-[#7A3E2D]/20 hover:bg-white"
            }`}
            type="button"
          >
            <span className="w-2 h-2 rounded-full bg-[#71594D]"></span>
            <span>
              Total Active Staff: <strong className="text-[#1D1B19] ml-0.5">{totalActive} Members</strong>
            </span>
          </button>

          {/* Chip 2: Sales Staff [NV-BH] */}
          <button
            onClick={() => setActiveFilter("NV-BH")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all duration-200 ${
              activeFilter === "NV-BH"
                ? "bg-[#4C0816] text-[#FFF8F4] ring-2 ring-[#4C0816]/30 shadow-xs"
                : "bg-[#F3EDE9] text-[#4C0816] border border-[#4C0816]/20 hover:bg-[#EDCDBE]"
            }`}
            type="button"
          >
            <span className="w-2 h-2 rounded-full bg-[#4C0816]"></span>
            <span>Sales Staff [NV-BH]: {salesCount}</span>
          </button>

          {/* Chip 3: Kitchen Baker [NV-BEP] */}
          <button
            onClick={() => setActiveFilter("NV-BEP")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all duration-200 ${
              activeFilter === "NV-BEP"
                ? "bg-[#B45309] text-white ring-2 ring-[#B45309]/30 shadow-xs"
                : "bg-[#FEF3C7] text-[#B45309] border border-[#B45309]/30 hover:bg-[#FDE68A]"
            }`}
            type="button"
          >
            <span className="w-2 h-2 rounded-full bg-[#B45309]"></span>
            <span>Kitchen Baker [NV-BEP]: {kitchenCount}</span>
          </button>

          {/* Chip 4: Cake Decorator [NV-DECOR] */}
          <button
            onClick={() => setActiveFilter("NV-DECOR")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all duration-200 ${
              activeFilter === "NV-DECOR"
                ? "bg-[#71594D] text-white ring-2 ring-[#71594D]/30 shadow-xs"
                : "bg-[#EDCDBE] text-[#4C0816] border border-[#7A3E2D]/30 hover:bg-[#E4BDB0]"
            }`}
            type="button"
          >
            <span className="w-2 h-2 rounded-full bg-[#71594D]"></span>
            <span>Cake Decorator [NV-DECOR]: {decorCount}</span>
          </button>

          {/* Live Atelier Shift Status Indicator */}
          <div className="ml-auto hidden xl:flex items-center gap-2 text-xs text-[#71594D] font-medium bg-[#FFF8F4] px-3 py-1 rounded-full border border-[#7A3E2D]/15">
            <span className="material-symbols-outlined text-[16px] text-[#4C0816]">history_toggle_off</span>
            <span>Da Nang Shift A • 06:00 — 14:30 Sync Active</span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. RIGID RESPONSIVE TABLE ARCHITECTURE (Staff Accounts)
         ========================================================================= */}
      <div className="w-full overflow-x-auto rounded-2xl border border-[#7A3E2D]/20 bg-white shadow-xs">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[11px] font-bold uppercase tracking-wider h-11 border-b border-[#7A3E2D]/20">
              <th className="py-3 px-5 whitespace-nowrap" scope="col">STAFF NAME</th>
              <th className="py-3 px-5 whitespace-nowrap" scope="col">LOGIN EMAIL</th>
              <th className="py-3 px-5 whitespace-nowrap" scope="col">INTERNAL ROLE</th>
              <th className="py-3 px-5 whitespace-nowrap" scope="col">WORKSTATION BAY</th>
              <th className="py-3 px-5 whitespace-nowrap text-center" scope="col">STATUS</th>
              <th className="py-3 px-5 whitespace-nowrap text-right" scope="col">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#7A3E2D]/10 text-xs text-[#1D1B19]">
            {filteredStaff.map((staff) => (
              <tr key={staff.id} className="hover:bg-[#FFF8F4] transition-colors h-16 animate-fade-in">
                {/* Staff Name & Badge */}
                <td className="py-3 px-5 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full ${staff.avatarBg} ${staff.avatarColor} flex items-center justify-center font-bold text-xs shrink-0 shadow-xs border border-white/40`}
                    >
                      {staff.initials}
                    </div>
                    <div className="min-w-0 flex flex-col">
                      <span className="font-bold text-[#1D1B19] truncate text-xs sm:text-[13px]">
                        {staff.fullName}
                      </span>
                      <span className="text-[11px] text-[#71594D] font-mono leading-tight">
                        Badge {staff.badgeId}
                      </span>
                    </div>
                  </div>
                </td>

                {/* Login Email */}
                <td className="py-3 px-5 font-mono text-xs text-[#71594D] whitespace-nowrap">
                  {staff.email}
                </td>

                {/* Internal Role Badge */}
                <td className="py-3 px-5 whitespace-nowrap">
                  {staff.role === "NV-BH" && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[#F3EDE9] text-[#4C0816] border border-[#4C0816]/30 text-[11px] font-bold px-3 py-1 rounded-full">
                      <span className="material-symbols-outlined text-[14px]">point_of_sale</span>
                      Sales Staff [NV-BH]
                    </span>
                  )}
                  {staff.role === "NV-BEP" && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[#FEF3C7] text-[#B45309] border border-[#B45309]/30 text-[11px] font-bold px-3 py-1 rounded-full">
                      <span className="material-symbols-outlined text-[14px]">oven_gen</span>
                      Kitchen Baker [NV-BEP]
                    </span>
                  )}
                  {staff.role === "NV-DECOR" && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap bg-[#EDCDBE] text-[#4C0816] border border-[#7A3E2D]/30 text-[11px] font-bold px-3 py-1 rounded-full">
                      <span className="material-symbols-outlined text-[14px]">brush</span>
                      Cake Decorator [NV-DECOR]
                    </span>
                  )}
                </td>

                {/* Workstation Bay */}
                <td className="py-3 px-5 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 text-[#1D1B19] font-medium text-xs">
                    <span className="material-symbols-outlined text-[#71594D] text-[16px]">
                      {staff.workstationIcon}
                    </span>
                    <span>{staff.workstationBay}</span>
                  </div>
                </td>

                {/* Status Badge */}
                <td className="py-3 px-5 text-center whitespace-nowrap">
                  {staff.status === "ACTIVE" ? (
                    <span className="inline-flex items-center justify-center whitespace-nowrap bg-[#D8F3DC] text-[#2D6A4F] border border-[#B7E4C7] px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center justify-center whitespace-nowrap bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                      Locked
                    </span>
                  )}
                </td>

                {/* Actions */}
                <td className="py-3 px-5 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-2 text-xs font-bold">
                    <button
                      onClick={() => handleEditStaff(staff)}
                      className="text-[#4C0816] hover:underline cursor-pointer"
                      type="button"
                    >
                      Edit
                    </button>
                    <span className="text-[#71594D]/40">•</span>
                    <button
                      onClick={() => handleToggleLock(staff.id)}
                      className="text-[#71594D] hover:text-[#4C0816] hover:underline cursor-pointer"
                      type="button"
                    >
                      {staff.status === "ACTIVE" ? "Lock" : "Unlock"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* =========================================================================
          3. INTERACTIVE STAFF ENROLLMENT FORM & STATION ALLOCATOR
         ========================================================================= */}
      <div
        ref={formSectionRef}
        id="staffFormContainer"
        className={`w-full bg-white rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col gap-6 scroll-mt-24 transition-all duration-500 ${
          highlightForm
            ? "border-2 border-[#4C0816] ring-4 ring-[#4C0816]/20 shadow-md"
            : "border border-[#7A3E2D]/25"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#7A3E2D]/15 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                {editingStaffId ? "Edit Staff Member Credentials" : "Create Staff Member & Grant Role Access"}
              </h2>
              {editingStaffId && (
                <span className="bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#B45309]/30">
                  Editing Mode
                </span>
              )}
            </div>
            <p className="text-xs text-[#71594D] mt-0.5">
              Assign credentials and allocate workstation bay strictly across the 3 canonical roles.
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 bg-[#F3EDE9] rounded-lg text-xs text-[#71594D] font-semibold">
            <span className="material-symbols-outlined text-[16px] text-[#4C0816]">verified_user</span>
            <span>Atelier Security Level II</span>
          </div>
        </div>

        <form onSubmit={handleSaveStaff} className="flex flex-col gap-6">
          {/* Row 1: Identity & Credentials (3 Columns on Desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]" htmlFor="staffName">
                Full Staff Name
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#71594D] text-[18px]">
                  badge
                </span>
                <input
                  ref={nameInputRef}
                  id="staffName"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Nguyen Huu Phuc"
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]" htmlFor="staffEmail">
                Atelier Login Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#71594D] text-[18px]">
                  mail
                </span>
                <input
                  id="staffEmail"
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="e.g. phuc@bakery.com"
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]" htmlFor="staffPass">
                Temporary Access Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#71594D] text-[18px]">
                  key
                </span>
                <input
                  id="staffPass"
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#4C0816] transition-all"
                />
              </div>
            </div>
          </div>

          {/* Row 2: Strictly 3 Internal Roles Selection Cards */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-[#1D1B19]">Assign Internal Atelier Role</label>
              <span className="text-[11px] text-[#71594D]">Canonical RBAC: Exactly 1 role per account</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Role Option 1: Sales Staff */}
              <label
                onClick={() => setFormRole("NV-BH")}
                className={`relative flex flex-col p-4 rounded-xl cursor-pointer transition-all duration-300 shadow-2xs ${
                  formRole === "NV-BH"
                    ? "border-2 border-[#4C0816] bg-[#FFF8F4] ring-1 ring-[#4C0816]/20 shadow-xs"
                    : "border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4]/50"
                }`}
              >
                <input
                  type="radio"
                  name="staffRole"
                  value="NV-BH"
                  checked={formRole === "NV-BH"}
                  onChange={() => setFormRole("NV-BH")}
                  className="sr-only"
                />
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-[#4C0816] text-white">
                    <span className="material-symbols-outlined text-[14px]">point_of_sale</span>
                    Sales Staff [NV-BH]
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      formRole === "NV-BH" ? "border-[#4C0816] bg-[#4C0816]" : "border-[#71594D]/40"
                    }`}
                  >
                    {formRole === "NV-BH" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                  </div>
                </div>
                <p className="text-xs text-[#544243] font-medium leading-relaxed mt-1">
                  In-store counter checkout, Custom Order Intake Review, COD Handoff, Dispatch Log &amp; Customer Settlements.
                </p>
                <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/15 flex items-center gap-2 text-[11px] text-[#71594D]">
                  <span className="material-symbols-outlined text-[15px] text-[#4C0816]">room_service</span>
                  <span>Allocated: Front Counter S-01 / S-02</span>
                </div>
              </label>

              {/* Role Option 2: Kitchen Baker */}
              <label
                onClick={() => setFormRole("NV-BEP")}
                className={`relative flex flex-col p-4 rounded-xl cursor-pointer transition-all duration-300 shadow-2xs ${
                  formRole === "NV-BEP"
                    ? "border-2 border-[#B45309] bg-[#FEF3C7]/40 ring-1 ring-[#B45309]/20 shadow-xs"
                    : "border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4]/50"
                }`}
              >
                <input
                  type="radio"
                  name="staffRole"
                  value="NV-BEP"
                  checked={formRole === "NV-BEP"}
                  onChange={() => setFormRole("NV-BEP")}
                  className="sr-only"
                />
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#B45309]/30">
                    <span className="material-symbols-outlined text-[14px]">oven_gen</span>
                    Kitchen Baker [NV-BEP]
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      formRole === "NV-BEP" ? "border-[#B45309] bg-[#B45309]" : "border-[#71594D]/40"
                    }`}
                  >
                    {formRole === "NV-BEP" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                  </div>
                </div>
                <p className="text-xs text-[#544243] font-medium leading-relaxed mt-1">
                  Deck Oven Sponge Baking Coordination, Pan Dimensions, Temperature Profiles &amp; Dowel Architecture.
                </p>
                <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/15 flex items-center gap-2 text-[11px] text-[#71594D]">
                  <span className="material-symbols-outlined text-[15px] text-[#B45309]">skillet</span>
                  <span>Allocated: Bakery Oven Bay K-01 / K-02</span>
                </div>
              </label>

              {/* Role Option 3: Cake Decorator */}
              <label
                onClick={() => setFormRole("NV-DECOR")}
                className={`relative flex flex-col p-4 rounded-xl cursor-pointer transition-all duration-300 shadow-2xs ${
                  formRole === "NV-DECOR"
                    ? "border-2 border-[#71594D] bg-[#EDCDBE]/40 ring-1 ring-[#71594D]/20 shadow-xs"
                    : "border border-[#7A3E2D]/25 bg-white hover:bg-[#FFF8F4]/50"
                }`}
              >
                <input
                  type="radio"
                  name="staffRole"
                  value="NV-DECOR"
                  checked={formRole === "NV-DECOR"}
                  onChange={() => setFormRole("NV-DECOR")}
                  className="sr-only"
                />
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-[#EDCDBE] text-[#4C0816] border border-[#7A3E2D]/30">
                    <span className="material-symbols-outlined text-[14px]">brush</span>
                    Cake Decorator [NV-DECOR]
                  </span>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      formRole === "NV-DECOR" ? "border-[#71594D] bg-[#71594D]" : "border-[#71594D]/40"
                    }`}
                  >
                    {formRole === "NV-DECOR" && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                  </div>
                </div>
                <p className="text-xs text-[#544243] font-medium leading-relaxed mt-1">
                  Artisanal Frosting, Piping Intricacies, In-Stock Accents, Satin Ribbons &amp; 2 Mandatory Finished QA Photos.
                </p>
                <div className="mt-3 pt-2.5 border-t border-[#7A3E2D]/15 flex items-center gap-2 text-[11px] text-[#71594D]">
                  <span className="material-symbols-outlined text-[15px] text-[#71594D]">palette</span>
                  <span>Allocated: Decor Studio D-01 / D-02</span>
                </div>
              </label>
            </div>
          </div>

          {/* Row 3: Workstation Bay & Access PIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]" htmlFor="workstationSelect">
                Assigned Workstation Bay
              </label>
              <select
                id="workstationSelect"
                value={formBay}
                onChange={(e) => setFormBay(e.target.value)}
                className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3.5 py-2.5 text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
              >
                <option value="Front Desk POS / Station S-01">Front Desk POS / Station S-01 (Da Nang Main Atelier)</option>
                <option value="Counter Dispatch / Station S-02">Counter Dispatch / Station S-02 (Da Nang Main Atelier)</option>
                <option value="Kitchen Deck Oven / Bay 1 (K-01)">Kitchen Deck Oven / Bay 1 (K-01)</option>
                <option value="Kitchen Mixing & Oven / Bay 2 (K-02)">Kitchen Mixing &amp; Oven / Bay 2 (K-02)</option>
                <option value="Decor Studio / Bay 1 (D-01)">Decor Studio / Bay 1 (D-01)</option>
                <option value="Decor Studio / Bay 2 (D-02)">Decor Studio / Bay 2 (D-02)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1D1B19]" htmlFor="accessPin">
                Access Validity &amp; Station PIN
              </label>
              <div className="flex gap-3">
                <input
                  id="accessExpiry"
                  readOnly
                  type="text"
                  value="Standard 180-Day Rotation"
                  className="w-2/3 bg-[#F3EDE9] border border-[#7A3E2D]/25 rounded-xl px-3.5 py-2.5 text-xs text-[#71594D] font-medium"
                />
                <input
                  id="accessPin"
                  type="text"
                  maxLength={4}
                  value={formPin}
                  onChange={(e) => setFormPin(e.target.value)}
                  title="Workstation 4-Digit PIN"
                  className="w-1/3 bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl px-3 py-2.5 text-xs text-center font-mono font-bold text-[#4C0816] tracking-widest focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-[#7A3E2D]/15">
            <button
              onClick={handleResetForm}
              type="button"
              className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-[#7A3E2D]/30 text-[#71594D] font-bold text-xs hover:bg-[#F3EDE9] transition-all"
            >
              Cancel / Reset
            </button>
            <button
              disabled={isSubmitting}
              type="submit"
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-75"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[18px] animate-spin">sync</span>
                  <span>Syncing RBAC Matrix...</span>
                </>
              ) : submitSuccess ? (
                <>
                  <span className="material-symbols-outlined text-[18px] text-emerald-300">check_circle</span>
                  <span>Account Enrolled &amp; Synced!</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                  <span>{editingStaffId ? "Update Staff Credentials" : "Save Staff Account & Issue Credentials"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* =========================================================================
          4. ROLE-BASED ACCESS CONTROL (RBAC) PROTOCOL FOOTNOTE
         ========================================================================= */}
      <div className="w-full bg-[#F3EDE9] rounded-2xl p-4 sm:p-5 border border-[#7A3E2D]/20 flex items-start gap-3.5">
        <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shrink-0 border border-[#7A3E2D]/20 shadow-2xs">
          <span className="material-symbols-outlined text-[#4C0816] text-[20px]">security</span>
        </div>
        <div className="flex flex-col text-xs leading-relaxed text-[#71594D]">
          <span className="font-bold text-[#1D1B19]">Role-Based Access Control (RBAC) Protocol:</span>
          <p className="mt-0.5">
            Staff credentials strictly restrict interface navigation to assigned stations (Sales: Order Intake &amp; Counter Dispatch; Baker: Sponge Baking &amp; Oven Board; Decorator: Cake Decoration &amp; QA Photos). Executive privileges reserved for Atelier Administrator. All login actions, station check-ins, and override requests are recorded in the studio audit ledger.
          </p>
        </div>
      </div>
    </div>
  );
}
