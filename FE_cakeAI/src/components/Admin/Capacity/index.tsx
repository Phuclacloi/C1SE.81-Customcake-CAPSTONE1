"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getStaffAuthHeaders } from "@/stores/staffAuthStore";
import { broadcastLiveSync } from "@/lib/liveSync";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";

function getVnTodayKey(fallback?: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback below
  }
  return fallback || new Date().toISOString().slice(0, 10);
}

interface CapacityDay {
  dateKey: string;
  day: number;
  weekday: string;
  isToday: boolean;
  isPast: boolean;
  isClosed: boolean;
  maxCapacity: number;
  bookedOrders: number;
  totalAllOrders?: number;
  remainingSlots: number;
  status: "OPEN" | "WARNING" | "BUSY" | "FULL" | "CLOSED" | "PAUSED";
}

interface CapacityOverviewResponse {
  current_vn_time: string;
  month_label: string;
  emergency_pause: boolean;
  default_rules: {
    weekday_max: number;
    weekend_max: number;
    auto_pause_threshold_pct: number;
  };
  today_capacity: {
    target_date: string;
    current_active_orders: number;
    max_capacity: number;
    remaining_slots: number;
    is_available: boolean;
    status: string;
  };
  days: CapacityDay[];
  first_weekday_offset: number;
}

export default function AdminCapacityManagementView() {
  const [data, setData] = useState<CapacityOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [selectedDay, setSelectedDay] = useState<CapacityDay | null>(null);
  const [isDayModalOpen, setIsDayModalOpen] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);

  const [inspectorMax, setInspectorMax] = useState<number>(20);
  const [inspectorClosed, setInspectorClosed] = useState<boolean>(false);

  const [defWeekday, setDefWeekday] = useState<number>(20);
  const [defWeekend, setDefWeekend] = useState<number>(25);

  const [selfTestResult, setSelfTestResult] = useState<{
    allowed: boolean;
    dateKey: string;
    booked: number;
    maxCap: number;
    message: string;
    vnTimestamp: string;
  } | null>(null);

  const [vnClock, setVnClock] = useState<string>("");
  const [viewYearMonth, setViewYearMonth] = useState<{ year: number; month: number } | null>(null);

  const fetchCapacity = useCallback(async (ym?: { year: number; month: number } | null) => {
    setLoading(true);
    try {
      const targetYm = ym !== undefined ? ym : viewYearMonth;
      const qs = targetYm ? `?year=${targetYm.year}&month=${targetYm.month}` : "";
      const res = await fetch(`${API_BASE}/admin/capacity${qs}`, {
        cache: "no-store",
        headers: getStaffAuthHeaders(),
      });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        const payload: CapacityOverviewResponse = json.data;
        setData(payload);
        setDefWeekday(payload.default_rules?.weekday_max ?? (payload as any).default_weekday_max ?? 15);
        setDefWeekend(payload.default_rules?.weekend_max ?? (payload as any).default_weekend_max ?? 20);
        if (payload.days.length > 0) {
          if (!targetYm) {
            const firstKey = payload.days[0].dateKey;
            const [yStr, mStr] = firstKey.split("-");
            if (yStr && mStr) {
              setViewYearMonth({ year: Number(yStr), month: Number(mStr) });
            }
          }
          setSelectedDay((prev) => {
            const matched = prev
              ? payload.days.find((d) => d.dateKey === prev.dateKey)
              : undefined;
            const target = matched || payload.days.find((d) => d.isToday) || payload.days[0];
            setInspectorMax(target.maxCapacity);
            setInspectorClosed(target.isClosed);
            return target;
          });
        }
      } else {
        setBannerMsg("Could not load baking capacity calendar from PostgreSQL.");
      }
    } catch {
      setBannerMsg("Network error loading baking capacity calendar.");
    }
    setLoading(false);
  }, [viewYearMonth]);

  useEffect(() => {
    fetchCapacity();
    const timer = setInterval(() => fetchCapacity(), 15000);
    const onRefresh = () => fetchCapacity();
    window.addEventListener("focus", onRefresh);
    window.addEventListener("admin-refresh", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("admin-refresh", onRefresh);
    };
  }, [fetchCapacity]);

  const handleShiftMonth = (delta: number) => {
    const now = new Date();
    const base = viewYearMonth || { year: now.getFullYear(), month: now.getMonth() + 1 };
    let nextMonth = base.month + delta;
    let nextYear = base.year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const nextYm = { year: nextYear, month: nextMonth };
    setViewYearMonth(nextYm);
    fetchCapacity(nextYm);
  };

  useEffect(() => {
    const updateVnClock = () => {
      try {
        const now = new Date();
        const str = now.toLocaleTimeString("en-GB", {
          timeZone: "Asia/Ho_Chi_Minh",
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
        const dateStr = now.toLocaleDateString("en-GB", {
          timeZone: "Asia/Ho_Chi_Minh",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
        setVnClock(`${str} (UTC+7) • ${dateStr}`);
      } catch {
        setVnClock(new Date().toTimeString().slice(0, 8) + " UTC+7");
      }
    };
    updateVnClock();
    const interval = setInterval(updateVnClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const todayKey = getVnTodayKey(data?.today_capacity?.target_date);

  const handleSelectDay = (day: CapacityDay) => {
    if (day.isPast || (todayKey && day.dateKey < todayKey)) {
      return;
    }
    setSelectedDay(day);
    setInspectorMax(day.maxCapacity);
    setInspectorClosed(day.isClosed);
    setSelfTestResult(null);
    setIsDayModalOpen(true);
  };

  const handleSaveDayOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay) return;
    if (selectedDay.isPast || (todayKey && selectedDay.dateKey < todayKey)) {
      setBannerMsg("Cannot modify baking capacity for past dates.");
      setIsDayModalOpen(false);
      return;
    }
    setSaving(true);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/day`, {
        method: "PUT",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          date_key: selectedDay.dateKey,
          max_capacity: Number(inspectorMax),
          is_closed: inspectorClosed,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setBannerMsg(
          `Updated capacity for ${selectedDay.dateKey}: max ${inspectorMax} cakes${
            inspectorClosed ? " (CLOSED)" : ""
          }.`
        );
        setIsDayModalOpen(false);
        broadcastLiveSync("capacity");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("admin-refresh"));
        }
        await fetchCapacity();
      } else {
        setBannerMsg(json?.detail || json?.message || "Failed to save date override.");
      }
    } catch {
      setBannerMsg("Network error saving date override.");
    }
    setSaving(false);
  };

  const handleSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBannerMsg(null);
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/defaults`, {
        method: "PUT",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          default_weekday_max: Number(defWeekday),
          default_weekend_max: Number(defWeekend),
          weekday_max: Number(defWeekday),
          weekend_max: Number(defWeekend),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.status === 1) {
        setBannerMsg("Updated default weekly capacity rules in PostgreSQL.");
        setIsRulesModalOpen(false);
        broadcastLiveSync("capacity");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("admin-refresh"));
        }
        await fetchCapacity();
      } else {
        setBannerMsg(json?.detail || json?.message || "Failed to save default weekly capacity.");
      }
    } catch {
      setBannerMsg("Network error saving default capacity rules.");
    }
    setSaving(false);
  };

  const handleToggleEmergencyPause = async () => {
    if (!data) return;
    const nextPause = !data.emergency_pause;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/emergency-pause`, {
        method: "PUT",
        headers: getStaffAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          emergency_pause: nextPause,
          paused: nextPause,
          reason: nextPause
            ? "Emergency pause triggered from Baking Capacity Control"
            : "Online intake resumed from Baking Capacity Control",
        }),
      });
      if (res.ok) {
        setBannerMsg(
          nextPause
            ? "Emergency Store Pause ACTIVE — Web Checkout will block all new orders."
            : "Emergency Store Pause lifted — Web Checkout is accepting orders."
        );
        broadcastLiveSync("capacity");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("admin-refresh"));
        }
        await fetchCapacity();
      } else {
        const json = await res.json().catch(() => ({}));
        setBannerMsg(json?.detail || json?.message || "Failed to toggle emergency store pause.");
      }
    } catch {
      setBannerMsg("Network error toggling emergency store pause.");
    }
    setSaving(false);
  };

  const handleRunOverloadSelfTest = async () => {
    const targetKey = selectedDay?.dateKey || data?.today_capacity?.target_date || "";
    if (!targetKey) return;
    try {
      const res = await fetch(
        `${API_BASE}/client/capacity?target_date=${encodeURIComponent(targetKey)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.status === 1 && json.data) {
        const c = json.data;
        setSelfTestResult({
          allowed: Boolean(c.is_available),
          dateKey: c.target_date,
          booked: Number(c.current_active_orders),
          maxCap: Number(c.max_capacity),
          message: c.message,
          vnTimestamp: vnClock || data?.current_vn_time || "UTC+7",
        });
      }
    } catch {}
  };

  const isPaused = data?.emergency_pause ?? false;
  const todayCap = data?.today_capacity;

  return (
    <div className="w-full flex flex-col gap-4 font-sans">
      {/* Clean Top Status & Action Bar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0 shadow-xs">
              <span className="material-symbols-outlined text-[20px]">schedule</span>
            </div>
            <div>
              <span className="text-xs font-bold text-[#280006] block">
                Vietnam Real-Time Clock (Indochina Time)
              </span>
              <span className="text-xs text-[#4C0816] font-mono font-bold mt-0.5 block">
                {vnClock || data?.current_vn_time || "UTC+7"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsRulesModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">tune</span>
            <span>Default Shift Rules</span>
          </button>
        </div>

        <div
          className={`lg:col-span-5 rounded-xl p-4 shadow-xs flex items-center justify-between gap-3 transition-colors ${
            isPaused
              ? "bg-[#FFDAD6] border border-[#BA1A1A]/40"
              : "bg-white border border-[#7A3E2D]/20"
          }`}
        >
          <div>
            <span className="text-xs font-bold text-[#410002] block">Emergency Store Pause</span>
            <span className="text-[11px] text-[#93000A] block mt-0.5">
              {isPaused
                ? "PAUSED — New checkout orders blocked"
                : "Active — Normal kitchen intake load"}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleEmergencyPause}
            disabled={saving}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer ${
              isPaused
                ? "bg-[#2D6A4F] hover:bg-[#1B4332] text-white"
                : "bg-[#BA1A1A] hover:bg-[#93000A] text-white"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isPaused ? "play_arrow" : "pause"}
            </span>
            <span>{isPaused ? "Resume Store Intake" : "Halt Online Orders"}</span>
          </button>
        </div>
      </section>

      {/* KPI Today Quick Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Today Intake ({todayCap?.target_date || "Today"})
          </span>
          <span className="text-xl font-bold font-mono text-[#280006] mt-0.5 block">
            {todayCap?.current_active_orders ?? 0} / {todayCap?.max_capacity ?? 20} Cakes
          </span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Remaining Slots Today
          </span>
          <span className="text-xl font-bold font-mono text-[#4C0816] mt-0.5 block">
            {todayCap?.remaining_slots ?? 0} Available
          </span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Default Weekday Quota
          </span>
          <span className="text-xl font-bold font-mono text-stone-800 mt-0.5 block">
            {defWeekday} Cakes / Day
          </span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-[#7A3E2D]/20 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] block">
            Weekend Quota (Sat–Sun)
          </span>
          <span className="text-xl font-bold font-mono text-stone-800 mt-0.5 block">
            {defWeekend} Cakes / Day
          </span>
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
            className="text-emerald-700 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Full-Width Expansive Calendar Section */}
      <section className="w-full bg-white rounded-xl p-4 sm:p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#7A3E2D]/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleShiftMonth(-1)}
              className="w-7 h-7 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center cursor-pointer"
              title="Previous Month"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
            </button>
            <h2 className="font-headline text-base font-bold text-[#280006]">
              Monthly Baking Capacity Calendar — {data?.month_label || "Current Month"}
            </h2>
            <button
              type="button"
              onClick={() => handleShiftMonth(1)}
              className="w-7 h-7 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center cursor-pointer"
              title="Next Month"
            >
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
            </button>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D8F3DC] text-[#2D6A4F]">
              Open
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E]">
              ≥80% Warning
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFDAD6] text-[#BA1A1A]">
              {isPaused ? "Paused / Blocked" : "100% Full / Blocked"}
            </span>
          </div>
        </div>

        {/* Calendar Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase text-[#71594D] pb-1">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* 7-Column Full Width Date Grid */}
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: data?.first_weekday_offset || 0 }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-24 rounded-xl bg-stone-50/60 border border-stone-100"></div>
          ))}

          {(data?.days || []).map((d) => {
            const isPastDate = Boolean(d.isPast || (todayKey && d.dateKey < todayKey));
            const isDayPaused = isPaused || d.status === "PAUSED";
            const isFull = isDayPaused || d.status === "CLOSED" || d.status === "FULL" || d.isClosed || d.bookedOrders >= d.maxCapacity;
            const isBusy =
              !isFull &&
              (d.status === "WARNING" || d.status === "BUSY" || (d.maxCapacity > 0 && d.bookedOrders / d.maxCapacity >= 0.8));

            let cardStyle = "bg-[#FFF8F4] border-[#7A3E2D]/20 text-[#280006]";
            if (isPastDate) {
              cardStyle = "opacity-55 bg-[#F5F1EE] border-stone-200 text-stone-500 cursor-not-allowed";
            } else if (isFull) {
              cardStyle = "bg-[#FFDAD6]/70 border-[#BA1A1A]/40 text-[#410002]";
            } else if (isBusy) {
              cardStyle = "bg-[#FEF3C7]/80 border-[#B45309]/40 text-[#92400E]";
            }

            return (
              <button
                key={d.dateKey}
                type="button"
                disabled={isPastDate}
                title={isPastDate ? "Past dates are locked (read-only)" : `Configure capacity for ${d.dateKey}`}
                onClick={() => handleSelectDay(d)}
                className={`h-24 p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all ${cardStyle} ${
                  isPastDate ? "" : "cursor-pointer hover:border-[#4C0816] hover:shadow-xs"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-sm font-bold">{d.day}</span>
                  {d.isToday ? (
                    <span className="px-2 py-0.5 rounded-full bg-[#4C0816] text-[#FFDEA4] text-[9px] font-bold uppercase">
                      Today
                    </span>
                  ) : isPastDate ? (
                    <span className="material-symbols-outlined text-[13px] text-stone-400">lock</span>
                  ) : isDayPaused ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#BA1A1A] text-white text-[8px] font-bold">
                      PAUSED
                    </span>
                  ) : d.isClosed ? (
                    <span className="px-1.5 py-0.5 rounded bg-stone-700 text-white text-[8px] font-bold">
                      OFF
                    </span>
                  ) : null}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold">{d.bookedOrders}/{d.maxCapacity}</span>
                    <span className="opacity-75">
                      {isPastDate ? "Past" : `${d.remainingSlots} left`}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-stone-200/80 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        isPastDate
                          ? "bg-stone-400"
                          : isFull
                          ? "bg-[#BA1A1A]"
                          : isBusy
                          ? "bg-amber-600"
                          : "bg-[#2D6A4F]"
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          d.maxCapacity > 0 ? (d.bookedOrders / d.maxCapacity) * 100 : 0
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pop-up Modal: Day Capacity & Overload Test */}
      {isDayModalOpen && selectedDay && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-7 shadow-2xl border-2 border-[#7A3E2D]/20 relative max-h-[92vh] overflow-y-auto space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Date Capacity Override
                </span>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                  {selectedDay.dateKey} ({selectedDay.weekday})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsDayModalOpen(false);
                  setSelfTestResult(null);
                }}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center justify-between text-xs font-mono">
              <div>
                <span className="text-[#71594D] block text-[10px] uppercase">Oven-Active Load</span>
                <strong className="text-base text-[#280006]">{selectedDay.bookedOrders} Cakes</strong>
                {typeof selectedDay.totalAllOrders === "number" && selectedDay.totalAllOrders > selectedDay.bookedOrders && (
                  <span className="block text-[10px] text-[#71594D]">
                    {selectedDay.totalAllOrders} total orders (incl. Ready-to-Eat)
                  </span>
                )}
              </div>
              <div className="text-right">
                <span className="text-[#71594D] block text-[10px] uppercase">Current Status</span>
                <strong className="text-xs text-[#4C0816]">{selectedDay.status}</strong>
              </div>
            </div>

            <form onSubmit={handleSaveDayOverride} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                  Adjust Daily Ceiling (Max Orders)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={inspectorMax}
                    onChange={(e) => setInspectorMax(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono font-bold text-sm bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setInspectorMax(selectedDay.bookedOrders)}
                    title="Set cap equal to booked orders to test 100% full blocking"
                    className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs whitespace-nowrap cursor-pointer"
                  >
                    Set Full ({selectedDay.bookedOrders})
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 cursor-pointer">
                <span className="font-bold text-[#280006] text-xs">Close Atelier on This Date</span>
                <input
                  type="checkbox"
                  checked={inspectorClosed}
                  onChange={(e) => setInspectorClosed(e.target.checked)}
                  className="w-4 h-4 accent-[#4C0816]"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDayModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#F3EDE9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs shadow-xs cursor-pointer disabled:opacity-60"
                >
                  Save Date Override
                </button>
              </div>
            </form>

            {/* Test Order Gate */}
            <div className="pt-3 border-t border-[#7A3E2D]/15 space-y-2">
              <button
                type="button"
                onClick={handleRunOverloadSelfTest}
                className="w-full py-2.5 px-3 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-[#FFDEA4] font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">verified</span>
                <span>Test Real-Time UTC+7 Order Gate</span>
              </button>

              {selfTestResult && (
                <div
                  className={`p-3 rounded-2xl text-xs border ${
                    selfTestResult.allowed
                      ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                      : "bg-red-50 border-red-300 text-red-950"
                  }`}
                >
                  <div className="font-bold flex items-center justify-between">
                    <span>
                      {selfTestResult.allowed
                        ? "✓ WEB CHECKOUT: OPEN"
                        : "✕ WEB CHECKOUT: BLOCKED"}
                    </span>
                    <span className="font-mono text-xs">
                      {selfTestResult.booked}/{selfTestResult.maxCap}
                    </span>
                  </div>
                  <p className="text-xs mt-1">{selfTestResult.message}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Modal: Default Shift Rules */}
      {isRulesModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-7 shadow-2xl border-2 border-[#7A3E2D]/20 relative space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/15">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A45C] block">
                  Storewide Shift Governance
                </span>
                <h3 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                  Default Shift Capacity Rules
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRulesModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDefaults} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                    Weekday (Mon–Fri)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={defWeekday}
                    onChange={(e) => setDefWeekday(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono font-bold text-sm bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#71594D] mb-1">
                    Weekend (Sat–Sun)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={defWeekend}
                    onChange={(e) => setDefWeekend(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono font-bold text-sm bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#7A3E2D]/15 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsRulesModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#7A3E2D]/30 text-xs font-bold text-[#71594D] hover:bg-[#F3EDE9] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold shadow-xs cursor-pointer disabled:opacity-60"
                >
                  Save Weekly Rules
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
