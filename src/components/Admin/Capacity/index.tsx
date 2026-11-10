"use client";

import React, { useState, useEffect, useCallback } from "react";

const API_BASE = "http://localhost:8000/api/v1";

export interface CalendarDayItem {
  day: number;
  dateStr: string;
  dateKey: string;
  isWeekend: boolean;
  isToday: boolean;
  bookedOrders: number;
  maxCapacity: number;
  isClosed: boolean;
  customCakeCount: number;
  catalogCakeCount: number;
}

export interface CapacityPayload {
  timezone: string;
  current_vn_time: string;
  today_key: string;
  year: number;
  month: number;
  month_label: string;
  first_weekday_offset: number;
  default_weekday_max: number;
  default_weekend_max: number;
  emergency_pause: boolean;
  today_capacity: {
    target_date: string;
    timezone: string;
    max_capacity: number;
    current_active_orders: number;
    remaining_slots: number;
    is_available: boolean;
    is_closed: boolean;
    emergency_pause: boolean;
    message: string;
  };
  days: CalendarDayItem[];
}

export default function AdminCapacityView() {
  const [data, setData] = useState<CapacityPayload | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string>("");
  const [inspectorMax, setInspectorMax] = useState<number>(15);
  const [inspectorClosed, setInspectorClosed] = useState<boolean>(false);
  const [weekdayDefault, setWeekdayDefault] = useState<number>(15);
  const [weekendDefault, setWeekendDefault] = useState<number>(20);
  const [vnClock, setVnClock] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [selfTestResult, setSelfTestResult] = useState<{
    allowed: boolean;
    dateKey: string;
    booked: number;
    maxCap: number;
    message: string;
    vnTimestamp: string;
  } | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      setVnClock(`${formatted} (UTC+7)`);
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, []);

  const fetchCapacity = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/capacity`, { cache: "no-store" });
      const json = await res.json();
      if (json.status === 1 && json.data) {
        const d: CapacityPayload = json.data;
        setData(d);
        setWeekdayDefault(d.default_weekday_max);
        setWeekendDefault(d.default_weekend_max);
        setSelectedDateKey((prev) => {
          const targetKey = prev || d.today_key || d.days[0]?.dateKey || "";
          const found = d.days.find((x) => x.dateKey === targetKey) || d.days[0];
          if (found) {
            setInspectorMax(found.maxCapacity);
            setInspectorClosed(found.isClosed);
          }
          return found ? found.dateKey : targetKey;
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchCapacity();
    const onRefresh = () => fetchCapacity();
    window.addEventListener("admin-refresh", onRefresh);
    return () => window.removeEventListener("admin-refresh", onRefresh);
  }, [fetchCapacity]);

  const selectedDay =
    data?.days?.find((d) => d.dateKey === selectedDateKey) || data?.days?.[0] || null;

  const handleSelectDay = (day: CalendarDayItem) => {
    setSelectedDateKey(day.dateKey);
    setInspectorMax(day.maxCapacity);
    setInspectorClosed(day.isClosed);
    setSelfTestResult(null);
  };

  const handleSaveDayOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/day`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date_key: selectedDay.dateKey,
          max_capacity: Number(inspectorMax),
          is_closed: inspectorClosed,
        }),
      });
      const json = await res.json();
      if (res.ok && json.status === 1) {
        setBannerMsg(
          `Saved ${selectedDay.dateKey} capacity: max ${inspectorMax} cakes (${
            inspectorClosed ? "CLOSED" : "OPEN"
          }).`
        );
        await fetchCapacity();
      }
    } catch {}
    setSaving(false);
  };

  const handleSaveDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/defaults`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          default_weekday_max: Number(weekdayDefault),
          default_weekend_max: Number(weekendDefault),
        }),
      });
      if (res.ok) {
        setBannerMsg(
          `Updated default capacity to ${weekdayDefault} (Mon–Fri) / ${weekendDefault} (Sat–Sun).`
        );
        await fetchCapacity();
      }
    } catch {}
    setSaving(false);
  };

  const handleToggleEmergencyPause = async () => {
    if (!data) return;
    const nextPause = !data.emergency_pause;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/admin/capacity/emergency-pause`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paused: nextPause,
          reason: nextPause
            ? "Emergency Store Pause activated by Admin"
            : "Storefront intake resumed by Admin",
        }),
      });
      if (res.ok) {
        setBannerMsg(
          nextPause
            ? "Emergency Store Pause ACTIVE — Web Checkout will block new orders (HTTP 429)."
            : "Emergency Store Pause lifted — Web Checkout is accepting orders."
        );
        await fetchCapacity();
      }
    } catch {}
    setSaving(false);
  };

  const handleRunOverloadSelfTest = async () => {
    const targetKey = selectedDay?.dateKey || data?.today_key || "";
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
    <div className="w-full flex flex-col gap-3.5 font-sans">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-7 bg-white rounded-xl p-3.5 shadow-xs border border-[#7A3E2D]/20 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">schedule</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#280006]">
                  Vietnam Real-Time Clock (Indochina Time)
                </span>
                <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[#4C0816] font-mono text-[11px] font-bold">
                  {vnClock || data?.current_vn_time || "UTC+7"}
                </span>
              </div>
              <div className="text-[11px] text-[#71594D] mt-0.5">
                Today ({data?.today_key}):{" "}
                <strong className="text-[#280006]">
                  {todayCap?.current_active_orders ?? 0} / {todayCap?.max_capacity ?? 15} cakes booked
                </strong>{" "}
                ({todayCap?.remaining_slots ?? 15} slots open)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono border-l border-[#7A3E2D]/15 pl-3">
            <div>
              <span className="text-[10px] text-[#71594D] block uppercase">Weekday</span>
              <strong className="text-[#280006]">{weekdayDefault} / day</strong>
            </div>
            <div>
              <span className="text-[10px] text-[#71594D] block uppercase">Weekend</span>
              <strong className="text-[#4C0816]">{weekendDefault} / day</strong>
            </div>
          </div>
        </div>

        <div
          className={`lg:col-span-5 rounded-xl p-3.5 flex items-center justify-between gap-3 shadow-xs border ${
            isPaused
              ? "bg-[#FFDAD6] border-[#BA1A1A]/40"
              : "bg-white border-[#7A3E2D]/20"
          }`}
        >
          <div className="min-w-0">
            <span className="text-xs font-bold text-[#280006] block">
              Emergency Store Pause Control
            </span>
            <span className="text-[11px] text-[#71594D] block truncate">
              {isPaused
                ? "Online orders are HALTED across Customer Checkout."
                : "Instant switch to halt online intake during oven overload."}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleEmergencyPause}
            disabled={saving}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-colors ${
              isPaused
                ? "bg-[#2D6A4F] text-white hover:bg-[#1f4a37]"
                : "bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006]"
            }`}
          >
            {isPaused ? "Resume Intake" : "Pause Store"}
          </button>
        </div>
      </section>

      {bannerMsg && (
        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <span>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="text-emerald-700 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#7A3E2D]/10">
            <div>
              <h2 className="font-headline text-base font-bold text-[#280006]">
                Monthly Baking Capacity Calendar — {data?.month_label || "November 2026"}
              </h2>
              <p className="text-[11px] text-[#71594D]">
                Click any date cell to adjust its slot cap or test UTC+7 overload blocking.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#D8F3DC] text-[#2D6A4F]">
                Open
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E]">
                ≥75% Busy
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFDAD6] text-[#BA1A1A]">
                100% Full / Blocked
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase text-[#71594D] pb-1">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: data?.first_weekday_offset || 0 }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-20 rounded-lg bg-stone-50/60"></div>
            ))}

            {(data?.days || []).map((d) => {
              const isSelected = d.dateKey === selectedDay?.dateKey;
              const isFull = d.isClosed || d.bookedOrders >= d.maxCapacity;
              const isBusy = !isFull && d.maxCapacity > 0 && d.bookedOrders / d.maxCapacity >= 0.75;

              let cardStyle = "bg-[#FFF8F4] border-[#7A3E2D]/20 text-[#280006]";
              if (isFull) {
                cardStyle = "bg-[#FFDAD6]/70 border-[#BA1A1A]/40 text-[#410002]";
              } else if (isBusy) {
                cardStyle = "bg-[#FEF3C7]/80 border-[#B45309]/40 text-[#92400E]";
              }

              return (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => handleSelectDay(d)}
                  className={`h-20 p-2 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer ${cardStyle} ${
                    isSelected ? "ring-2 ring-[#4C0816] shadow-sm" : "hover:border-[#4C0816]/60"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="font-mono text-xs font-bold">{d.day}</span>
                    {d.isToday && (
                      <span className="px-1.5 py-0.2 rounded bg-[#4C0816] text-[#FFDEA4] text-[8px] font-bold uppercase">
                        Today
                      </span>
                    )}
                  </div>

                  <div className="w-full">
                    <div className="font-mono text-[11px] font-bold">
                      {d.bookedOrders} / {d.maxCapacity}
                    </div>
                    <div className="text-[9px] truncate opacity-80">
                      {d.isClosed
                        ? "CLOSED"
                        : isFull
                        ? "FULL • BLOCKED"
                        : `${Math.max(0, d.maxCapacity - d.bookedOrders)} left`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-3.5">
          {selectedDay && (
            <div className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#71594D] block">
                    Selected Date Inspector (UTC+7)
                  </span>
                  <h3 className="font-headline text-base font-bold text-[#280006]">
                    {selectedDay.dateStr} ({selectedDay.dateKey})
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#F3EDE9] text-[#4C0816] font-mono text-xs font-bold">
                  {selectedDay.bookedOrders} Booked
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-[#FFF8F4] p-2.5 rounded-lg border border-[#7A3E2D]/15">
                <div>
                  <span className="text-[10px] text-[#71594D] block">Custom 2D Cakes</span>
                  <strong className="font-mono text-[#280006]">{selectedDay.customCakeCount}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-[#71594D] block">Catalog Cakes</span>
                  <strong className="font-mono text-[#280006]">{selectedDay.catalogCakeCount}</strong>
                </div>
              </div>

              <form onSubmit={handleSaveDayOverride} className="space-y-2.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-1">
                    Max Daily Cake Capacity
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={inspectorMax}
                      onChange={(e) => setInspectorMax(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => setInspectorMax(selectedDay.bookedOrders)}
                      title="Set cap equal to booked orders to test 100% full blocking"
                      className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-[10px] whitespace-nowrap cursor-pointer"
                    >
                      Set Full ({selectedDay.bookedOrders})
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between p-2 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/20 cursor-pointer">
                  <span className="font-bold text-[#280006]">Close Workshop on This Date</span>
                  <input
                    type="checkbox"
                    checked={inspectorClosed}
                    onChange={(e) => setInspectorClosed(e.target.checked)}
                    className="w-4 h-4 accent-[#4C0816]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2 px-4 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Save Date Capacity Override
                </button>
              </form>

              <div className="pt-2.5 border-t border-[#7A3E2D]/15 space-y-2">
                <button
                  type="button"
                  onClick={handleRunOverloadSelfTest}
                  className="w-full py-2 px-3 rounded-lg bg-[#280006] hover:bg-[#4C0816] text-[#FFDEA4] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]">verified</span>
                  <span>Test Real-Time UTC+7 Order Gate</span>
                </button>

                {selfTestResult && (
                  <div
                    className={`p-2.5 rounded-lg text-xs border ${
                      selfTestResult.allowed
                        ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                        : "bg-red-50 border-red-300 text-red-950"
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>
                        {selfTestResult.allowed
                          ? "✓ WEB CHECKOUT: OPEN"
                          : "✕ WEB CHECKOUT: BLOCKED (HTTP 429)"}
                      </span>
                      <span className="font-mono text-[10px]">
                        {selfTestResult.booked}/{selfTestResult.maxCap}
                      </span>
                    </div>
                    <p className="text-[11px] mt-1">{selfTestResult.message}</p>
                    <div className="text-[10px] font-mono opacity-75 mt-1">
                      Verified at {selfTestResult.vnTimestamp}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSaveDefaults}
            className="bg-white rounded-xl p-4 shadow-xs border border-[#7A3E2D]/20 space-y-2.5 text-xs"
          >
            <h3 className="font-headline text-sm font-bold text-[#280006]">
              Default Shift Capacity Rules
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                  Weekday (Mon–Fri)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={weekdayDefault}
                  onChange={(e) => setWeekdayDefault(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#71594D] mb-0.5">
                  Weekend (Sat–Sun)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={weekendDefault}
                  onChange={(e) => setWeekendDefault(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 font-mono font-bold bg-[#FFF8F4] border border-[#7A3E2D]/30 rounded"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-1.5 px-3 rounded bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] font-bold text-xs cursor-pointer"
            >
              Apply Default Limits
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
