"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStaffAuthStore } from "@/stores/staffAuthStore";
import { UserRole } from "@/types/staff";

const API_BASE = "http://localhost:8000/api/v1";

export type OperationalRoleBadge = "NV-BH" | "NV-BEP" | "NV-DECOR";

export interface StaffRecord {
  id: string;
  staffCode: string;
  fullName: string;
  email: string;
  phone: string;
  role: "SALES" | "KITCHEN" | "DECORATOR";
  roleBadge: OperationalRoleBadge;
  workstation: string;
  shiftHours: string;
  specialty: string;
  status: "ACTIVE" | "LOCKED";
  createdAt: string;
}

const ROLE_WORKSTATION_DEFAULTS: Record<string, { workstation: string; specialty: string; badge: OperationalRoleBadge }> = {
  SALES: {
    workstation: "Front Counter & Consultation Desk",
    specialty: "Custom Order Feasibility & POS Checkout",
    badge: "NV-BH",
  },
  KITCHEN: {
    workstation: "Main Sponge Deck & Filling Station",
    specialty: "Multi-Tier Sponge & Compote Reduction",
    badge: "NV-BEP",
  },
  DECORATOR: {
    workstation: "Finishing Bench #1",
    specialty: "3D Sugar Sculpting & Palette Knife Floral",
    badge: "NV-DECOR",
  },
};

export default function AdminStaffManagementView() {
  const router = useRouter();
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const setCurrentStaff = useStaffAuthStore((s) => s.setCurrentStaff);

  const [staffList, setStaffList] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<"ALL" | OperationalRoleBadge>("ALL");
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);

  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPassword, setFormPassword] = useState("1234565");
  const [formRole, setFormRole] = useState<"SALES" | "KITCHEN" | "DECORATOR">("SALES");
  const [formWorkstation, setFormWorkstation] = useState(ROLE_WORKSTATION_DEFAULTS.SALES.workstation);
  const [formShiftHours, setFormShiftHours] = useState("08:00 – 17:00");
  const [formSpecialty, setFormSpecialty] = useState(ROLE_WORKSTATION_DEFAULTS.SALES.specialty);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/staff`, { cache: "no-store" });
      const json = await res.json();
      if (json.status === 1 && Array.isArray(json.data)) {
        setStaffList(json.data);
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchStaff();
    const onRefresh = () => fetchStaff();
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchStaff]);

  const mapDbRoleToStoreRole = (dbRole: string): UserRole => {
    if (dbRole === "SALES") return "SALES_STAFF";
    if (dbRole === "KITCHEN") return "KITCHEN_STAFF";
    return "DECORATOR";
  };

  const getRolePortalPath = (dbRole: string) => {
    if (dbRole === "SALES") return "/sales/dashboard";
    if (dbRole === "KITCHEN") return "/kitchen/board";
    return "/decorator/board";
  };

  const handleRoleChangeInForm = (newRole: "SALES" | "KITCHEN" | "DECORATOR") => {
    setFormRole(newRole);
    if (!editingStaffId) {
      setFormWorkstation(ROLE_WORKSTATION_DEFAULTS[newRole].workstation);
      setFormSpecialty(ROLE_WORKSTATION_DEFAULTS[newRole].specialty);
    }
  };

  const handleEditStaff = (staff: StaffRecord) => {
    setEditingStaffId(staff.id);
    setFormName(staff.fullName);
    setFormEmail(staff.email);
    setFormPhone(staff.phone || "");
    setFormPassword("");
    setFormRole(staff.role);
    setFormWorkstation(staff.workstation);
    setFormShiftHours(staff.shiftHours || "08:00 – 17:00");
    setFormSpecialty(staff.specialty || "");
    setErrorMsg(null);
    setBannerMsg(null);
  };

  const handleResetForm = () => {
    setEditingStaffId(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormPassword("1234565");
    setFormRole("SALES");
    setFormWorkstation(ROLE_WORKSTATION_DEFAULTS.SALES.workstation);
    setFormShiftHours("08:00 – 17:00");
    setFormSpecialty(ROLE_WORKSTATION_DEFAULTS.SALES.specialty);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBannerMsg(null);
    if (!formName.trim() || !formEmail.trim()) {
      setErrorMsg("Staff full name and email are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingStaffId) {
        const res = await fetch(`${API_BASE}/admin/staff/${editingStaffId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: formName.trim(),
            email: formEmail.trim(),
            phone: formPhone.trim(),
            role: formRole,
            workstation: formWorkstation.trim(),
            shiftHours: formShiftHours.trim(),
            specialty: formSpecialty.trim(),
            password: formPassword.trim() || undefined,
          }),
        });
        const json = await res.json();
        if (!res.ok || json.status !== 1) {
          setErrorMsg(json.detail || json.message || "Failed to update staff account.");
        } else {
          const updated: StaffRecord = json.data;
          setBannerMsg(
            `Updated ${updated.fullName} → Role [${updated.roleBadge}] (${getRolePortalPath(updated.role)})`
          );
          if (currentStaff.id === updated.id) {
            setCurrentStaff({
              ...currentStaff,
              fullName: updated.fullName,
              email: updated.email,
              phone: updated.phone,
              role: mapDbRoleToStoreRole(updated.role),
              roleCode: updated.roleBadge,
              staffCode: updated.staffCode,
              stationName: updated.workstation,
              specialty: updated.specialty,
              shiftHours: updated.shiftHours,
              redirectPath: getRolePortalPath(updated.role),
            });
          }
          handleResetForm();
          await fetchStaff();
        }
      } else {
        const res = await fetch(`${API_BASE}/admin/staff`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: formName.trim(),
            email: formEmail.trim(),
            phone: formPhone.trim(),
            role: formRole,
            workstation: formWorkstation.trim(),
            shiftHours: formShiftHours.trim(),
            specialty: formSpecialty.trim(),
            password: formPassword.trim() || "1234565",
          }),
        });
        const json = await res.json();
        if (!res.ok || json.status !== 1) {
          setErrorMsg(json.detail || json.message || "Failed to create staff account.");
        } else {
          setBannerMsg(`Created staff account ${json.data.fullName} [${json.data.roleBadge}].`);
          handleResetForm();
          await fetchStaff();
        }
      }
    } catch {
      setErrorMsg("Network error while saving staff record.");
    }
    setIsSubmitting(false);
  };

  const handleQuickRoleSwitch = async (staff: StaffRecord, newRole: "SALES" | "KITCHEN" | "DECORATOR") => {
    if (staff.role === newRole) return;
    setErrorMsg(null);
    setBannerMsg(null);
    const defaults = ROLE_WORKSTATION_DEFAULTS[newRole];
    try {
      const res = await fetch(`${API_BASE}/admin/staff/${staff.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: staff.fullName,
          email: staff.email,
          phone: staff.phone,
          role: newRole,
          workstation: defaults.workstation,
          shiftHours: staff.shiftHours,
          specialty: defaults.specialty,
        }),
      });
      const json = await res.json();
      if (res.ok && json.status === 1) {
        const updated: StaffRecord = json.data;
        setBannerMsg(
          `Reassigned ${updated.fullName} to ${updated.roleBadge} (${getRolePortalPath(updated.role)})`
        );
        if (currentStaff.id === updated.id) {
          setCurrentStaff({
            ...currentStaff,
            role: mapDbRoleToStoreRole(updated.role),
            roleCode: updated.roleBadge,
            staffCode: updated.staffCode,
            stationName: updated.workstation,
            specialty: updated.specialty,
            redirectPath: getRolePortalPath(updated.role),
          });
        }
        await fetchStaff();
      }
    } catch {}
  };

  const handleToggleLock = async (staff: StaffRecord) => {
    const nextStatus = staff.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    try {
      const res = await fetch(`${API_BASE}/admin/staff/${staff.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setBannerMsg(`${staff.fullName} status changed to ${nextStatus}.`);
        await fetchStaff();
      }
    } catch {}
  };

  const handleDeleteStaff = async (staff: StaffRecord) => {
    try {
      const res = await fetch(`${API_BASE}/admin/staff/${staff.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setBannerMsg(`Removed staff account ${staff.fullName}.`);
        await fetchStaff();
      }
    } catch {}
  };

  const handleOpenStaffGui = (staff: StaffRecord) => {
    if (staff.status !== "ACTIVE") {
      setErrorMsg(`Cannot open workstation GUI for locked account ${staff.fullName}.`);
      return;
    }
    const targetPath = getRolePortalPath(staff.role);
    setCurrentStaff({
      id: staff.id,
      staffCode: staff.staffCode,
      fullName: staff.fullName,
      role: mapDbRoleToStoreRole(staff.role),
      roleCode: staff.roleBadge,
      email: staff.email,
      phone: staff.phone,
      stationName: staff.workstation,
      specialty: staff.specialty,
      shiftHours: staff.shiftHours,
      isActive: true,
      redirectPath: targetPath,
    });
    router.push(targetPath);
  };

  const totalActive = staffList.filter((s) => s.status === "ACTIVE").length;
  const salesCount = staffList.filter((s) => s.roleBadge === "NV-BH" && s.status === "ACTIVE").length;
  const kitchenCount = staffList.filter((s) => s.roleBadge === "NV-BEP" && s.status === "ACTIVE").length;
  const decorCount = staffList.filter((s) => s.roleBadge === "NV-DECOR" && s.status === "ACTIVE").length;

  const filteredStaff = staffList.filter((s) => {
    if (activeFilter === "ALL") return true;
    return s.roleBadge === activeFilter;
  });

  const getRoleBadgeColor = (badge: OperationalRoleBadge) => {
    if (badge === "NV-BH") return "bg-[#4C0816] text-[#FFDEA4] border-[#C9A45C]/40";
    if (badge === "NV-BEP") return "bg-amber-800 text-amber-50 border-amber-600";
    return "bg-emerald-800 text-emerald-50 border-emerald-600";
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            Staff Roster &amp; Workstation Role Assignment
          </h2>
          <p className="text-xs text-[#71594D] mt-0.5">
            Admin Account: <strong className="font-mono text-[#4C0816]">nguyenhuuphuc@123</strong> • Staff accounts authenticate at the dedicated Workstation Login GUI.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/staff/login"
            className="px-3.5 py-2 rounded-lg bg-[#280006] hover:bg-[#4C0816] text-[#FFDEA4] text-xs font-bold flex items-center gap-1.5 border border-[#C9A45C]/40 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">login</span>
            <span>Staff Login GUI ↗</span>
          </Link>
        </div>
      </section>

      {bannerMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-red-700">error</span>
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 hover:text-red-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Active Staff
          </span>
          <span className="text-xl font-bold text-[#280006] font-mono mt-0.5 block">
            {totalActive} / {staffList.length}
          </span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Sales Staff [NV-BH]
          </span>
          <span className="text-xl font-bold text-[#4C0816] font-mono mt-0.5 block">
            {salesCount} Active
          </span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Pastry Kitchen [NV-BEP]
          </span>
          <span className="text-xl font-bold text-amber-800 font-mono mt-0.5 block">
            {kitchenCount} Active
          </span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Decorators [NV-DECOR]
          </span>
          <span className="text-xl font-bold text-emerald-800 font-mono mt-0.5 block">
            {decorCount} Active
          </span>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
            <h3 className="font-headline text-base font-bold text-[#280006]">
              Operational Staff Accounts ({filteredStaff.length})
            </h3>
            <div className="inline-flex p-0.5 bg-[#F3EDE9] rounded-lg">
              {(["ALL", "NV-BH", "NV-BEP", "NV-DECOR"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                    activeFilter === tab
                      ? "bg-[#4C0816] text-[#FFF8F4]"
                      : "text-[#71594D] hover:text-[#280006]"
                  }`}
                >
                  {tab === "ALL" ? "All Roles" : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-9 border-b border-[#7A3E2D]/20">
                  <th className="py-2 px-3">Staff Member</th>
                  <th className="py-2 px-3">Assigned Role</th>
                  <th className="py-2 px-3">Workstation &amp; Shift</th>
                  <th className="py-2 px-3 text-center">Status</th>
                  <th className="py-2 px-3 text-right">Actions &amp; Role GUI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7A3E2D]/10">
                {filteredStaff.map((staff) => (
                  <tr key={staff.id} className="hover:bg-[#FFF8F4] transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center font-bold text-[10px] shrink-0">
                          {staff.fullName
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[#280006] leading-tight flex items-center gap-1.5">
                            <span>{staff.fullName}</span>
                            <span className="text-[10px] font-mono text-[#71594D]">
                              ({staff.staffCode})
                            </span>
                          </div>
                          <div className="text-[11px] text-[#71594D] font-mono">{staff.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getRoleBadgeColor(
                            staff.roleBadge
                          )}`}
                        >
                          {staff.roleBadge}
                        </span>
                        <select
                          aria-label={`Change role for ${staff.fullName}`}
                          value={staff.role}
                          onChange={(e) =>
                            handleQuickRoleSwitch(
                              staff,
                              e.target.value as "SALES" | "KITCHEN" | "DECORATOR"
                            )
                          }
                          className="text-[11px] font-semibold bg-white border border-[#7A3E2D]/30 rounded px-1.5 py-0.5 text-[#280006] focus:outline-none focus:border-[#4C0816] cursor-pointer"
                        >
                          <option value="SALES">Sales [NV-BH]</option>
                          <option value="KITCHEN">Kitchen [NV-BEP]</option>
                          <option value="DECORATOR">Decorator [NV-DECOR]</option>
                        </select>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[#1D1B19] text-xs">{staff.workstation}</div>
                      <div className="text-[10px] text-[#71594D]">
                        {staff.shiftHours} • {staff.specialty}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          staff.status === "ACTIVE"
                            ? "bg-[#D8F3DC] text-[#2D6A4F]"
                            : "bg-[#FFDAD6] text-[#BA1A1A]"
                        }`}
                      >
                        {staff.status}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenStaffGui(staff)}
                          title={`Enter ${staff.roleBadge} GUI as ${staff.fullName}`}
                          className="px-2 py-1 rounded bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-[10px] font-bold cursor-pointer"
                        >
                          Open GUI ↗
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditStaff(staff)}
                          className="px-2 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-[10px] font-bold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleLock(staff)}
                          className="px-2 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#71594D] text-[10px] font-bold cursor-pointer"
                        >
                          {staff.status === "ACTIVE" ? "Lock" : "Unlock"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStaff(staff)}
                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && filteredStaff.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-[#71594D]">
                      No staff members match the selected role filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
            <h3 className="font-headline text-base font-bold text-[#280006]">
              {editingStaffId ? "Edit Staff & Role Assignment" : "Provision New Staff Account"}
            </h3>
            {editingStaffId && (
              <button
                type="button"
                onClick={handleResetForm}
                className="text-[11px] font-bold text-[#4C0816] underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveStaff} className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Minh Hanh Le"
                className="w-full px-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Workstation Login Email
                </label>
                <input
                  type="text"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="staff@customcake.vn"
                  className="w-full px-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="0905xxxxxx"
                  className="w-full px-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Operational Role
                </label>
                <select
                  value={formRole}
                  onChange={(e) =>
                    handleRoleChangeInForm(e.target.value as "SALES" | "KITCHEN" | "DECORATOR")
                  }
                  className="w-full px-3 py-1.5 text-xs font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg text-[#280006] focus:outline-none focus:border-[#4C0816]"
                >
                  <option value="SALES">Sales Staff [NV-BH]</option>
                  <option value="KITCHEN">Pastry Kitchen [NV-BEP]</option>
                  <option value="DECORATOR">Cake Decorator [NV-DECOR]</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  {editingStaffId ? "New Password (Optional)" : "Initial Password"}
                </label>
                <input
                  type="text"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={editingStaffId ? "Leave blank to keep" : "1234565"}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                Workstation Bay
              </label>
              <input
                type="text"
                value={formWorkstation}
                onChange={(e) => setFormWorkstation(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Shift Hours
                </label>
                <input
                  type="text"
                  value={formShiftHours}
                  onChange={(e) => setFormShiftHours(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Specialty
                </label>
                <input
                  type="text"
                  value={formSpecialty}
                  onChange={(e) => setFormSpecialty(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg focus:outline-none focus:border-[#4C0816]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs uppercase tracking-wider shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              {isSubmitting
                ? "Saving to PostgreSQL..."
                : editingStaffId
                ? "Approve & Save Role Update"
                : "Create Staff Account"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
