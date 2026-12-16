"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStaffAuthStore, getStaffAuthHeaders } from "@/stores/staffAuthStore";
import { UserRole } from "@/types/staff";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

export type OperationalRoleBadge = "ADMIN" | "NV-BH" | "NV-BEP" | "NV-DECOR";
export type StaffRoleKey = "ADMIN" | "SALES" | "KITCHEN" | "DECORATOR";

export interface StaffRecord {
  id: string;
  staffCode: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRoleKey;
  roleBadge: string;
  workstation: string;
  specialty: string;
  status: "ACTIVE" | "LOCKED";
  createdAt: string;
}

const ROLE_WORKSTATION_DEFAULTS: Record<string, { workstation: string; specialty: string; badge: OperationalRoleBadge }> = {
  ADMIN: {
    workstation: "Atelier Executive Control",
    specialty: "System Governance & Financial Oversight",
    badge: "ADMIN",
  },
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

function formatApiErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (Array.isArray(err)) {
    const msgs = err
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object") {
          return (item as any).msg || (item as any).message || JSON.stringify(item);
        }
        return String(item);
      })
      .filter(Boolean);
    return msgs.join(", ") || fallback;
  }
  if (typeof err === "object") {
    const obj = err as Record<string, any>;
    if (obj.detail) return formatApiErrorMessage(obj.detail, fallback);
    if (obj.message) return formatApiErrorMessage(obj.message, fallback);
    if (obj.msg) return String(obj.msg);
    return JSON.stringify(err);
  }
  return String(err);
}

export default function AdminStaffManagementView() {
  const router = useRouter();
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const setCurrentStaff = useStaffAuthStore((s) => s.setCurrentStaff);

  const [staffList, setStaffList] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<"ALL" | StaffRoleKey>("ALL");
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPassword, setFormPassword] = useState("1234565");
  const [formRole, setFormRole] = useState<StaffRoleKey>("SALES");
  const [formWorkstation, setFormWorkstation] = useState(ROLE_WORKSTATION_DEFAULTS.SALES.workstation);
  const [formSpecialty, setFormSpecialty] = useState(ROLE_WORKSTATION_DEFAULTS.SALES.specialty);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/admin/staff`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1 && Array.isArray(json.data)) {
        setStaffList(json.data);
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, "Failed to load staff roster."));
      }
    } catch {
      setErrorMsg("Network error loading staff roster.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchStaff();
    const onRefresh = () => fetchStaff();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [fetchStaff]);

  const mapDbRoleToStoreRole = (dbRole: string): UserRole => {
    if (dbRole === "ADMIN") return "ADMIN";
    if (dbRole === "SALES") return "SALES_STAFF";
    if (dbRole === "KITCHEN") return "KITCHEN_STAFF";
    return "DECORATOR";
  };

  const mapDbRoleToCode = (dbRole: string): OperationalRoleBadge => {
    if (dbRole === "ADMIN") return "ADMIN";
    if (dbRole === "SALES") return "NV-BH";
    if (dbRole === "KITCHEN") return "NV-BEP";
    return "NV-DECOR";
  };

  const getRolePortalPath = (dbRole: string) => {
    if (dbRole === "ADMIN") return "/admin/dashboard";
    if (dbRole === "SALES") return "/sales/dashboard";
    if (dbRole === "KITCHEN") return "/kitchen/board";
    return "/decorator/board";
  };

  const handleRoleChangeInForm = (newRole: StaffRoleKey) => {
    setFormRole(newRole);
    const defaults = ROLE_WORKSTATION_DEFAULTS[newRole];
    setFormWorkstation(defaults.workstation);
    setFormSpecialty(defaults.specialty);
  };

  const handleOpenProvisionModal = () => {
    handleResetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (staff: StaffRecord) => {
    handleEditStaff(staff);
    setIsModalOpen(true);
  };

  const handleEditStaff = (staff: StaffRecord) => {
    setEditingStaffId(staff.id);
    setFormName(staff.fullName);
    setFormEmail(staff.email);
    setFormPhone(staff.phone);
    setFormPassword("");
    setFormRole(staff.role);
    setFormWorkstation(staff.workstation);
    setFormSpecialty(staff.specialty);
  };

  const handleResetForm = () => {
    setEditingStaffId(null);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormPassword("1234565");
    setFormRole("SALES");
    setFormWorkstation(ROLE_WORKSTATION_DEFAULTS.SALES.workstation);
    setFormSpecialty(ROLE_WORKSTATION_DEFAULTS.SALES.specialty);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBannerMsg(null);
    if (!formName.trim() || !formEmail.trim()) {
      setErrorMsg("Full name and workstation email are required.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (editingStaffId) {
        const payload: Record<string, any> = {
          full_name: formName.trim(),
          fullName: formName.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim(),
          role: formRole,
          workstation: formWorkstation.trim(),
          specialty: formSpecialty.trim(),
        };
        if (formPassword.trim()) {
          payload.password = formPassword.trim();
        }
        const res = await fetch(`${API_BASE}/admin/staff/${editingStaffId}`, {
          method: "PUT",
          headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.status !== 1) {
          setErrorMsg(formatApiErrorMessage(json.detail || json.message || json.errors, "Failed to update staff record."));
        } else {
          setBannerMsg(`Updated staff account ${json.data.fullName}.`);
          handleResetForm();
          setIsModalOpen(false);
          await fetchStaff();
        }
      } else {
        const res = await fetch(`${API_BASE}/admin/staff`, {
          method: "POST",
          headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            full_name: formName.trim(),
            fullName: formName.trim(),
            email: formEmail.trim(),
            phone: formPhone.trim(),
            role: formRole,
            workstation: formWorkstation.trim(),
            specialty: formSpecialty.trim(),
            password: formPassword.trim() || "1234565",
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.status !== 1) {
          setErrorMsg(formatApiErrorMessage(json.detail || json.message || json.errors, "Failed to create staff account."));
        } else {
          setBannerMsg(`Created staff account ${json.data.fullName} [${json.data.roleBadge}].`);
          handleResetForm();
          setIsModalOpen(false);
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
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          full_name: staff.fullName,
          fullName: staff.fullName,
          email: staff.email,
          phone: staff.phone,
          role: newRole,
          workstation: defaults.workstation,
          specialty: defaults.specialty,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        const updated: StaffRecord = json.data;
        setBannerMsg(
          `Reassigned ${updated.fullName} to ${updated.roleBadge} (${getRolePortalPath(updated.role)})`
        );
        if (currentStaff && currentStaff.id === updated.id) {
          setCurrentStaff({
            ...currentStaff,
            role: mapDbRoleToStoreRole(updated.role),
            roleCode: mapDbRoleToCode(updated.role),
            staffCode: updated.staffCode,
            stationName: updated.workstation,
            specialty: updated.specialty,
            redirectPath: getRolePortalPath(updated.role),
          });
        }
        await fetchStaff();
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, `Failed to reassign role for ${staff.fullName}.`));
      }
    } catch {
      setErrorMsg("Network error while reassigning staff role.");
    }
  };

  const handleToggleLock = async (staff: StaffRecord) => {
    const nextStatus = staff.status === "ACTIVE" ? "LOCKED" : "ACTIVE";
    setErrorMsg(null);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/staff/${staff.id}/status`, {
        method: "PATCH",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          is_active: nextStatus === "ACTIVE",
          isActive: nextStatus === "ACTIVE",
          status: nextStatus,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setBannerMsg(`${staff.fullName} status changed to ${nextStatus}.`);
        await fetchStaff();
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, `Failed to update status for ${staff.fullName}.`));
      }
    } catch {
      setErrorMsg("Network error while toggling staff status.");
    }
  };

  const handleDeleteStaff = async (staff: StaffRecord) => {
    setErrorMsg(null);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/staff/${staff.id}`, {
        method: "DELETE",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setBannerMsg(`Removed staff account ${staff.fullName}.`);
        await fetchStaff();
      } else {
        setErrorMsg(formatApiErrorMessage(json.detail || json.message, `Failed to remove ${staff.fullName}.`));
      }
    } catch {
      setErrorMsg("Network error while removing staff account.");
    }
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
      roleCode: mapDbRoleToCode(staff.role),
      email: staff.email,
      phone: staff.phone,
      stationName: staff.workstation,
      specialty: staff.specialty,
      isActive: true,
      redirectPath: targetPath,
    });
    router.push(targetPath);
  };

  const totalActive = staffList.filter((s) => s.status === "ACTIVE").length;
  const adminCount = staffList.filter((s) => s.role === "ADMIN" && s.status === "ACTIVE").length;
  const salesCount = staffList.filter((s) => s.role === "SALES" && s.status === "ACTIVE").length;
  const kitchenCount = staffList.filter((s) => s.role === "KITCHEN" && s.status === "ACTIVE").length;
  const decorCount = staffList.filter((s) => s.role === "DECORATOR" && s.status === "ACTIVE").length;

  const filteredStaff = staffList.filter((s) => {
    if (activeFilter === "ALL") return true;
    return s.role === activeFilter;
  });

  const getRoleBadgeColor = (role: string) => {
    if (role === "ADMIN") return "bg-[#280006] text-[#FFDEA4] border-[#C9A45C]";
    if (role === "SALES") return "bg-[#4C0816] text-[#FFDEA4] border-[#C9A45C]/40";
    if (role === "KITCHEN") return "bg-amber-800 text-amber-50 border-amber-600";
    return "bg-emerald-800 text-emerald-50 border-emerald-600";
  };

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {/* Clean Header Bar with Direct Modal Trigger */}
      <section className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-[#280006]">
            Staff Roster &amp; Workstation Role Assignment
          </h2>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenProvisionModal}
            className="px-3.5 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            <span>+ Provision Staff Account</span>
          </button>

          <Link
            href="/staff/login"
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FFF8F4] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 border border-[#7A3E2D]/25 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">login</span>
            <span>Staff Login GUI ↗</span>
          </Link>
        </div>
      </section>

      {/* Status Alerts */}
      {bannerMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">check_circle</span>
            <span>{bannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-red-700">error</span>
            <span>{typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg)}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 hover:text-red-950 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Active Staff ({adminCount} Admin)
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

      {/* Full-Width Expansive Table Section */}
      <section className="w-full bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
          <h3 className="font-headline text-base font-bold text-[#280006]">
            Operational Staff Accounts ({filteredStaff.length})
          </h3>
          <div className="inline-flex p-0.5 bg-[#F3EDE9] rounded-lg">
            {([
              { id: "ALL", label: "All Roles" },
              { id: "ADMIN", label: "ADMIN" },
              { id: "SALES", label: "NV-BH" },
              { id: "KITCHEN", label: "NV-BEP" },
              { id: "DECORATOR", label: "NV-DECOR" },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                  activeFilter === tab.id
                    ? "bg-[#4C0816] text-[#FFF8F4]"
                    : "text-[#71594D] hover:text-[#280006]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-lg border border-[#7A3E2D]/15">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] text-[10px] font-bold uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                <th className="py-2.5 px-3.5">Staff Member</th>
                <th className="py-2.5 px-3.5">Assigned Role</th>
                <th className="py-2.5 px-3.5">Workstation &amp; Specialty</th>
                <th className="py-2.5 px-3.5 text-center">Status</th>
                <th className="py-2.5 px-3.5 text-right">Actions &amp; Role GUI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/10">
              {filteredStaff.map((staff) => (
                <tr key={staff.id} className="hover:bg-[#FFF8F4] transition-colors">
                  <td className="py-3 px-3.5">
                    <div className="font-bold text-[#280006] text-sm">{staff.fullName}</div>
                    <div className="text-[11px] text-[#71594D] font-mono mt-0.5">
                      {staff.email} • {staff.phone || "No phone"}
                    </div>
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadgeColor(
                          staff.role
                        )}`}
                      >
                        {staff.roleBadge}
                      </span>
                      {staff.role !== "ADMIN" && (
                        <div className="inline-flex rounded-md border border-[#7A3E2D]/20 p-0.5 bg-[#FFF8F4]">
                        {(["SALES", "KITCHEN", "DECORATOR"] as const).map((rKey) => {
                          const badgeLabel = ROLE_WORKSTATION_DEFAULTS[rKey].badge;
                          const isCur = staff.role === rKey;
                          return (
                            <button
                              key={rKey}
                              type="button"
                              onClick={() => handleQuickRoleSwitch(staff, rKey)}
                              disabled={isCur}
                              className={`px-1.5 py-0.5 text-[9px] font-bold rounded transition-colors ${
                                isCur
                                  ? "bg-[#4C0816] text-[#FFDEA4]"
                                  : "text-[#71594D] hover:bg-[#F3EDE9] cursor-pointer"
                              }`}
                              title={`Reassign to ${badgeLabel}`}
                            >
                              {badgeLabel}
                            </button>
                          );
                        })}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3.5">
                    <div className="font-semibold text-[#280006] text-xs">{staff.workstation}</div>
                    <div className="text-[11px] text-[#71594D]">
                      {staff.specialty}
                    </div>
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        staff.status === "ACTIVE"
                          ? "bg-[#D8F3DC] text-[#2D6A4F]"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {staff.status}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenStaffGui(staff)}
                        className="px-2.5 py-1 rounded bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-[11px] font-bold transition-all cursor-pointer"
                        title="Launch Workstation GUI with this account"
                      >
                        Launch GUI ↗
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(staff)}
                        className="px-2.5 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#280006] text-[11px] font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleLock(staff)}
                        className="px-2.5 py-1 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#71594D] text-[11px] font-bold cursor-pointer"
                      >
                        {staff.status === "ACTIVE" ? "Lock" : "Unlock"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteStaff(staff)}
                        className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filteredStaff.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#71594D]">
                    No staff members match the selected role filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pop-up Modal for Provision / Edit Staff Account */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-7 shadow-2xl border-2 border-[#7A3E2D]/20 relative max-h-[92vh] overflow-y-auto space-y-4 animate-fade-in">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Staff Account Management
                </span>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                  {editingStaffId ? "Edit Staff & Role Assignment" : "Provision New Staff Account"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  handleResetForm();
                }}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveStaff} className="space-y-3.5">
              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
                  <span className="material-symbols-outlined text-[15px] text-red-700">error</span>
                  <span>{typeof errorMsg === "string" ? errorMsg : JSON.stringify(errorMsg)}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Minh Hanh Le"
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Workstation Login Email
                  </label>
                  <input
                    type="text"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="staff@customcake.vn"
                    className="w-full px-3.5 py-2 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="0905xxxxxx"
                    className="w-full px-3.5 py-2 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    Operational Role
                  </label>
                  <select
                    value={formRole}
                    onChange={(e) =>
                      handleRoleChangeInForm(e.target.value as StaffRoleKey)
                    }
                    className="w-full px-3.5 py-2 text-xs font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl text-[#280006] focus:outline-none focus:border-[#4C0816]"
                  >
                    {formRole === "ADMIN" && (
                      <option value="ADMIN">Admin [Atelier Director]</option>
                    )}
                    <option value="SALES">Sales Staff [NV-BH]</option>
                    <option value="KITCHEN">Pastry Kitchen [NV-BEP]</option>
                    <option value="DECORATOR">Cake Decorator [NV-DECOR]</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                    {editingStaffId ? "New Password (Optional)" : "Initial Password"}
                  </label>
                  <input
                    type="text"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder={editingStaffId ? "Leave blank to keep" : "1234565"}
                    className="w-full px-3.5 py-2 text-xs font-mono bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Workstation Bay
                </label>
                <input
                  type="text"
                  value={formWorkstation}
                  onChange={(e) => setFormWorkstation(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#71594D] mb-1">
                  Specialty
                </label>
                <input
                  type="text"
                  value={formSpecialty}
                  onChange={(e) => setFormSpecialty(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl focus:outline-none focus:border-[#4C0816]"
                />
              </div>

              {/* Modal Action Buttons */}
              <div className="pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    handleResetForm();
                  }}
                  className="px-4 py-2 rounded-xl border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#F3EDE9] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-xs transition-all disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting
                    ? "Saving..."
                    : editingStaffId
                    ? "Save Changes"
                    : "Create Staff Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
