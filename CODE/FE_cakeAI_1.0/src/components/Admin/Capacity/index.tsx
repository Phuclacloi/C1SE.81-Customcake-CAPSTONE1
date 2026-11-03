"use client";

import React, { useState, useRef } from "react";

export interface DayCapacity {
  dateKey: string; // e.g. "2026-10-01"
  dayNumber: number; // e.g. 1
  dayOfWeek: string; // "Thu"
  isToday?: boolean;
  isWeekend?: boolean;
  bookedCakes: number;
  capacityLimit: number;
  status: "normal" | "busy" | "full";
  note: string;
  adjustmentReason?: string;
}

export default function AdminCapacityView() {
  // 1. Initial State for October 2026 Baking Schedule
  const [calendarDays, setCalendarDays] = useState<DayCapacity[]>([
    // Week 1
    {
      dateKey: "2026-10-01",
      dayNumber: 1,
      dayOfWeek: "Thu",
      isToday: true,
      bookedCakes: 18,
      capacityLimit: 20,
      status: "busy",
      note: "2 slots left • 3 in oven",
      adjustmentReason: "Seasonal Holiday Demand",
    },
    {
      dateKey: "2026-10-02",
      dayNumber: 2,
      dayOfWeek: "Fri",
      bookedCakes: 14,
      capacityLimit: 20,
      status: "normal",
      note: "6 slots remaining",
    },
    {
      dateKey: "2026-10-03",
      dayNumber: 3,
      dayOfWeek: "Sat",
      isWeekend: true,
      bookedCakes: 20,
      capacityLimit: 25,
      status: "normal",
      note: "Cap: 25 • 5 left",
    },
    {
      dateKey: "2026-10-04",
      dayNumber: 4,
      dayOfWeek: "Sun",
      isWeekend: true,
      bookedCakes: 25,
      capacityLimit: 25,
      status: "full",
      note: "FULL (100%) • Auto-paused",
      adjustmentReason: "Special Corporate Order",
    },

    // Week 2
    {
      dateKey: "2026-10-05",
      dayNumber: 5,
      dayOfWeek: "Mon",
      bookedCakes: 8,
      capacityLimit: 20,
      status: "normal",
      note: "12 slots available",
    },
    {
      dateKey: "2026-10-06",
      dayNumber: 6,
      dayOfWeek: "Tue",
      bookedCakes: 5,
      capacityLimit: 20,
      status: "normal",
      note: "15 slots available",
    },
    {
      dateKey: "2026-10-07",
      dayNumber: 7,
      dayOfWeek: "Wed",
      bookedCakes: 11,
      capacityLimit: 20,
      status: "normal",
      note: "9 slots available",
    },
    {
      dateKey: "2026-10-08",
      dayNumber: 8,
      dayOfWeek: "Thu",
      bookedCakes: 6,
      capacityLimit: 20,
      status: "normal",
      note: "14 slots left",
    },
    {
      dateKey: "2026-10-09",
      dayNumber: 9,
      dayOfWeek: "Fri",
      bookedCakes: 9,
      capacityLimit: 20,
      status: "normal",
      note: "11 slots left",
    },
    {
      dateKey: "2026-10-10",
      dayNumber: 10,
      dayOfWeek: "Sat",
      isWeekend: true,
      bookedCakes: 12,
      capacityLimit: 25,
      status: "normal",
      note: "13 slots left",
    },
    {
      dateKey: "2026-10-11",
      dayNumber: 11,
      dayOfWeek: "Sun",
      isWeekend: true,
      bookedCakes: 16,
      capacityLimit: 25,
      status: "normal",
      note: "9 slots left",
    },
  ]);

  // 2. Emergency Store Pause States
  const [isStorePaused, setIsStorePaused] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [pauseReason, setPauseReason] = useState("Kitchen deck ovens overload");

  // 3. Customer Alert Banner Copy Customization
  const [showCustomAlertModal, setShowCustomAlertModal] = useState(false);
  const [customerAlertText, setCustomerAlertText] = useState(
    "Our ovens are fully booked for today. Please select tomorrow or later for cake delivery!"
  );
  const [draftAlertText, setDraftAlertText] = useState("");

  // 4. Right Inspector Card Selected Date
  const [selectedDateKey, setSelectedDateKey] = useState("2026-10-01");
  const selectedDay = calendarDays.find((d) => d.dateKey === selectedDateKey) || calendarDays[0];
  const [inspectorLimit, setInspectorLimit] = useState(selectedDay.capacityLimit);
  const [inspectorReason, setInspectorReason] = useState(selectedDay.adjustmentReason || "seasonal");

  // 5. Batch Shift Defaults
  const [weekdayDefault, setWeekdayDefault] = useState(20);
  const [weekendDefault, setWeekendDefault] = useState(25);
  const [showBatchModal, setShowBatchModal] = useState(false);

  // 6. Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Select day handler
  const handleSelectDay = (day: DayCapacity) => {
    setSelectedDateKey(day.dateKey);
    setInspectorLimit(day.capacityLimit);
    setInspectorReason(day.adjustmentReason || "seasonal");
    showToast(`Inspecting schedule for ${day.dayOfWeek}, Oct ${day.dayNumber < 10 ? "0" + day.dayNumber : day.dayNumber}, 2026`);
  };

  // Save inspector updates to the calendar
  const handleSaveInspector = () => {
    setCalendarDays((prev) =>
      prev.map((d) => {
        if (d.dateKey === selectedDateKey) {
          const ratio = d.bookedCakes / inspectorLimit;
          const newStatus = ratio >= 1 ? "full" : ratio >= 0.75 ? "busy" : "normal";
          const remaining = Math.max(0, inspectorLimit - d.bookedCakes);
          const newNote =
            ratio >= 1
              ? `FULL (100%) • Auto-paused`
              : `${remaining} slots remaining • Cap: ${inspectorLimit}`;

          return {
            ...d,
            capacityLimit: inspectorLimit,
            status: newStatus,
            note: newNote,
            adjustmentReason: inspectorReason,
          };
        }
        return d;
      })
    );
    showToast(`✓ Baking capacity updated to ${inspectorLimit} cakes for ${selectedDay.dateKey}`);
  };

  // Toggle Emergency Pause switch
  const handleToggleEmergencyPause = () => {
    if (!isStorePaused) {
      // Opening prompt modal before pausing
      setShowEmergencyModal(true);
    } else {
      // Resume orders immediately
      setIsStorePaused(false);
      showToast("✓ Emergency Store Pause lifted. Online storefront is now OPEN for orders.");
    }
  };

  // Confirm emergency pause
  const handleConfirmEmergencyPause = () => {
    setIsStorePaused(true);
    setShowEmergencyModal(false);
    showToast("⚠ Storefront intake HALTED. Checkout is currently frozen across all customer channels.");
  };

  // Open custom alert copy modal
  const handleOpenAlertModal = () => {
    setDraftAlertText(customerAlertText);
    setShowCustomAlertModal(true);
  };

  // Save alert copy
  const handleSaveAlertCopy = () => {
    if (!draftAlertText.trim()) return;
    setCustomerAlertText(draftAlertText.trim());
    setShowCustomAlertModal(false);
    showToast("✓ Customer alert banner copy updated successfully.");
  };

  // Apply batch shift defaults
  const handleApplyBatchDefaults = () => {
    setCalendarDays((prev) =>
      prev.map((d) => {
        const cap = d.isWeekend ? weekendDefault : weekdayDefault;
        const ratio = d.bookedCakes / cap;
        const newStatus = ratio >= 1 ? "full" : ratio >= 0.75 ? "busy" : "normal";
        const remaining = Math.max(0, cap - d.bookedCakes);
        const newNote =
          ratio >= 1 ? `FULL (100%) • Auto-paused` : `${remaining} slots remaining • Cap: ${cap}`;

        return {
          ...d,
          capacityLimit: cap,
          status: newStatus,
          note: newNote,
        };
      })
    );
    if (selectedDay.isWeekend) {
      setInspectorLimit(weekendDefault);
    } else {
      setInspectorLimit(weekdayDefault);
    }
    setShowBatchModal(false);
    showToast(`✓ Applied global defaults: ${weekdayDefault} (Weekdays) & ${weekendDefault} (Weekends).`);
  };

  // Export schedule to JSON
  const handleExportSchedule = () => {
    const dataStr =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify({ month: "October 2026", schedule: calendarDays }, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `baking_capacity_october_2026.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast("✓ Exported Capacity Schedule (JSON) downloaded.");
  };

  // Metrics calculation
  const todayDay = calendarDays.find((d) => d.isToday) || calendarDays[0];
  const todayIntakePercent = Math.round((todayDay.bookedCakes / todayDay.capacityLimit) * 100);

  return (
    <>
      <div className="w-full flex flex-col gap-6 text-[#1D1B19] animate-fade-in">
        {/* =========================================================================
            1. TOP OPERATIONAL UTILITY & PAGE HEADER BAR
           ========================================================================= */}
        <section className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-xs p-6 sm:p-7 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#71594D]">
              <span>Admin Workbench</span>
              <span className="text-[#DAC1C1]">/</span>
              <span>Production Governance</span>
              <span className="text-[#DAC1C1]">/</span>
              <span className="text-[#4C0816]">Capacity &amp; Store Control</span>
            </nav>

            <div className="flex items-center gap-3">
              <span className="text-xs text-[#71594D] font-medium whitespace-nowrap">
                Station ADM-01 • Da Nang Central Atelier
              </span>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC] border border-[#B7E4C7] whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#2D6A4F] animate-pulse"></span>
                <span className="text-xs font-bold text-[#2D6A4F]">Live Sync Active</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-2 max-w-4xl">
              <h1 className="font-headline text-2xl sm:text-3xl lg:text-[32px] text-[#4C0816] font-bold tracking-tight">
                Daily Baking Capacity &amp; Store Control
              </h1>
              <p className="text-xs sm:text-sm text-[#71594D] leading-relaxed">
                Set daily baking limits to prevent kitchen overload and trigger emergency pauses if needed. Real-time synchronization across Customer 2D Design Studio and Delivery Checkout.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleExportSchedule}
                className="inline-flex items-center gap-2 border-[1.5px] border-[#7A3E2D] text-[#7A3E2D] hover:bg-[#F3EDE9] text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-all whitespace-nowrap shadow-xs active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">file_download</span>
                <span>Export Capacity Schedule</span>
              </button>
            </div>
          </div>
        </section>

        {/* =========================================================================
            2. TOP KPI SUMMARY CARDS (4 METRIC CARDS IN 1 ROW)
           ========================================================================= */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Store Status */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">Store Status</span>
              <span className={`material-symbols-outlined text-[22px] ${isStorePaused ? "text-red-700" : "text-[#2D6A4F]"}`}>
                {isStorePaused ? "pause_circle" : "storefront"}
              </span>
            </div>
            <div>
              <div className={`font-headline text-2xl font-bold ${isStorePaused ? "text-red-700" : "text-[#2D6A4F]"}`}>
                {isStorePaused ? "Storefront Halted" : "Open for Orders"}
              </div>
              <div className="text-xs flex items-center gap-1.5 mt-1 font-medium">
                <span className={`w-2 h-2 rounded-full ${isStorePaused ? "bg-red-600 animate-pulse" : "bg-[#2D6A4F]"}`}></span>
                <span className={isStorePaused ? "text-red-700" : "text-[#2D6A4F]"}>
                  {isStorePaused ? "Checkout paused across web" : "Normal kitchen intake load"}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Today's Intake */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">Today's Intake (Oct 01)</span>
              <span className="material-symbols-outlined text-[22px] text-[#B45309]">oven_gen</span>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#B45309]">
                {todayDay.bookedCakes} / {todayDay.capacityLimit} Cakes
              </div>
              <div className="text-xs text-[#71594D] mt-1 font-medium">
                {todayIntakePercent}% Daily limit reached (Oven near peak)
              </div>
            </div>
          </div>

          {/* Card 3: Weekend Quota */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">Weekend Threshold</span>
              <span className="material-symbols-outlined text-[22px] text-[#4C0816]">event_upcoming</span>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#4C0816]">
                {weekendDefault} Cakes / Day
              </div>
              <div className="text-xs text-[#71594D] mt-1 font-medium">
                +{weekendDefault - weekdayDefault} Slots boosted for Saturday &amp; Sunday
              </div>
            </div>
          </div>

          {/* Card 4: Auto-Pause Guard */}
          <div className="bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-5 shadow-xs flex flex-col justify-between gap-3 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">Auto-Pause Guard</span>
              <span className="material-symbols-outlined text-[22px] text-[#4C0816]">shield_with_heart</span>
            </div>
            <div>
              <div className="font-headline text-2xl font-bold text-[#4C0816]">100% Ceiling</div>
              <div className="text-xs text-[#71594D] mt-1 font-medium">
                Auto-halts web checkout when {todayDay.capacityLimit}/{todayDay.capacityLimit} reached
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            3. LEVEL 2: EMERGENCY STORE PAUSE CONTROL (Immediate Storewide Halt)
           ========================================================================= */}
        <section
          className={`w-full rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col gap-4 border-2 transition-all ${
            isStorePaused
              ? "bg-[#FFF5F5] border-red-400"
              : "bg-[#FFF8EE] border-[#E8C176]"
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  isStorePaused ? "bg-red-100 text-red-700" : "bg-[#FEF3C7] text-[#4C0816]"
                }`}
              >
                <span className="material-symbols-outlined text-[24px]">
                  {isStorePaused ? "dangerous" : "warning"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-lg sm:text-xl font-bold text-[#280006]">
                  Emergency Store Pause Control
                </h2>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap shrink-0 ${
                    isStorePaused
                      ? "bg-red-700 text-white animate-pulse"
                      : "bg-[#FEE2E2] text-[#B91C1C]"
                  }`}
                >
                  {isStorePaused ? "Storefront Paused" : "Immediate Storewide Halt"}
                </span>
              </div>
            </div>

            {/* Master Toggle Switch */}
            <div className="flex items-center gap-3">
              <span
                className={`text-xs font-bold whitespace-nowrap shrink-0 ${
                  isStorePaused ? "text-red-700" : "text-[#2D6A4F]"
                }`}
              >
                {isStorePaused ? "Storefront Halted • Switch to Resume" : "Orders Active • Switch to Halt"}
              </span>

              <button
                type="button"
                onClick={handleToggleEmergencyPause}
                aria-pressed={isStorePaused}
                title="Toggle Emergency Pause"
                className={`relative inline-flex h-8 w-16 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none ${
                  isStorePaused
                    ? "bg-red-600 border-red-700"
                    : "bg-[#D8F3DC] border-[#2D6A4F]"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out mt-0.5 ${
                    isStorePaused ? "translate-x-8" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          <p className="text-xs text-[#71594D] leading-relaxed">
            When activated, online checkout across all channels (2D Cake Studio, Online Menu, and Web Checkout) is immediately frozen to protect chefs from severe delivery delays during power outages, ingredient shortages, or kitchen overflow.
          </p>

          {/* Interactive Customer Preview Banner */}
          <div className="bg-white rounded-xl p-4 border border-[#E8C176] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3 text-[#B45309]">
              <span className="material-symbols-outlined text-[20px] shrink-0">campaign</span>
              <span className="text-xs font-semibold leading-relaxed">
                Notice Shown to Customers: "{customerAlertText}"
              </span>
            </div>

            <button
              type="button"
              onClick={handleOpenAlertModal}
              className="text-xs font-bold text-[#4C0816] hover:underline whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[15px]">edit_note</span>
              <span>Customize Alert Copy</span>
            </button>
          </div>
        </section>

        {/* =========================================================================
            4. LEVEL 1: MONTHLY BAKING CAPACITY CALENDAR & INSPECTOR WORKBENCH
           ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Calendar */}
          <section className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-xs p-5 sm:p-6 lg:p-7 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#7A3E2D]/20">
              <div>
                <h2 className="font-headline text-lg sm:text-xl text-[#4C0816] font-bold">
                  Monthly Baking Capacity Calendar
                </h2>
                <p className="text-xs text-[#71594D]">
                  Set daily baking limits to prevent kitchen overload and allocate extra trays for festive days.
                </p>
              </div>

              {/* Month Selector */}
              <div className="flex items-center gap-2 self-start sm:self-center">
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg border border-[#7A3E2D]/40 flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] transition-colors"
                  title="Previous Month"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
                <span className="font-headline text-base sm:text-lg font-bold text-[#4C0816] px-2 whitespace-nowrap">
                  October 2026
                </span>
                <button
                  type="button"
                  className="w-8 h-8 rounded-lg border border-[#7A3E2D]/40 flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] transition-colors"
                  title="Next Month"
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>
            </div>

            {/* Calendar Legend & Global Metrics */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#71594D]">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F]"></span>
                  <span className="font-medium">Normal (&lt; 75%)</span>
                </div>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]"></span>
                  <span className="font-medium">Busy (75% - 95%)</span>
                </div>
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]"></span>
                  <span className="font-medium">Full (100% / Closed)</span>
                </div>
              </div>

              <div className="px-3 py-1 rounded-full bg-[#F3EDE9] text-[#71594D] font-mono text-[11px] font-bold whitespace-nowrap border border-[#7A3E2D]/20">
                Default Cap: {weekdayDefault} (Weekdays) • {weekendDefault} (Weekends)
              </div>
            </div>

            {/* Defensive Scrollable Calendar Table Grid */}
            <div className="w-full overflow-x-auto min-w-0">
              <div className="min-w-[620px] flex flex-col gap-3">
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-2">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((dayName) => (
                    <div
                      key={dayName}
                      className="bg-[#F3EDE9] text-[#7A3E2D] text-xs font-bold py-2 text-center uppercase tracking-wider rounded-xl border border-[#7A3E2D]/20"
                    >
                      {dayName}
                    </div>
                  ))}
                </div>

                {/* Week 1 Row */}
                <div className="grid grid-cols-7 gap-2">
                  {/* Empty offset for Mon, Tue, Wed of Oct 2026 */}
                  <div className="col-span-3 bg-gray-50/40 rounded-xl border border-dashed border-gray-200"></div>

                  {/* Oct 01 to Oct 04 */}
                  {calendarDays.slice(0, 4).map((day) => {
                    const isSelected = day.dateKey === selectedDateKey;
                    const percent = Math.min(100, Math.round((day.bookedCakes / day.capacityLimit) * 100));

                    return (
                      <div
                        key={day.dateKey}
                        onClick={() => handleSelectDay(day)}
                        className={`p-3 rounded-xl flex flex-col justify-between gap-2 min-h-[140px] transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#FFF8F4] ring-2 ring-[#C9A45C] border-2 border-[#7A3E2D] shadow-md"
                            : day.status === "full"
                            ? "bg-[#FFF5F5] border border-red-200 hover:border-red-400"
                            : "bg-white border border-[#7A3E2D]/30 hover:border-[#7A3E2D] shadow-2xs"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-headline text-base font-bold ${
                              day.status === "full" ? "text-red-700" : "text-[#4C0816]"
                            }`}
                          >
                            {day.dayNumber < 10 ? `0${day.dayNumber}` : day.dayNumber}
                          </span>

                          {day.isToday && (
                            <span className="bg-[#4C0816] text-[#FFDEA4] text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider whitespace-nowrap">
                              Today
                            </span>
                          )}

                          {day.isWeekend && !day.isToday && (
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider whitespace-nowrap ${
                                day.status === "full"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-[#EDCDBE] text-[#4C0816]"
                              }`}
                            >
                              Weekend
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <span
                            className={`text-xs font-bold ${
                              day.status === "full"
                                ? "text-red-700"
                                : day.status === "busy"
                                ? "text-[#B45309]"
                                : "text-[#2D6A4F]"
                            }`}
                          >
                            {day.bookedCakes} / {day.capacityLimit} Cakes
                          </span>

                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                day.status === "full"
                                  ? "bg-red-600"
                                  : day.status === "busy"
                                  ? "bg-[#B45309]"
                                  : "bg-[#2D6A4F]"
                              }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-[#71594D] font-medium truncate">{day.note}</span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectDay(day);
                          }}
                          className="text-[11px] text-left text-[#4C0816] font-bold hover:underline cursor-pointer"
                        >
                          {day.status === "full" ? "[Boost Capacity]" : "[Edit Limit]"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Week 2 Row (Oct 05 - Oct 11) */}
                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.slice(4, 11).map((day) => {
                    const isSelected = day.dateKey === selectedDateKey;
                    const percent = Math.min(100, Math.round((day.bookedCakes / day.capacityLimit) * 100));

                    return (
                      <div
                        key={day.dateKey}
                        onClick={() => handleSelectDay(day)}
                        className={`p-3 rounded-xl flex flex-col justify-between gap-2 min-h-[140px] transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#FFF8F4] ring-2 ring-[#C9A45C] border-2 border-[#7A3E2D] shadow-md"
                            : "bg-white border border-[#7A3E2D]/30 hover:border-[#7A3E2D] shadow-2xs"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-headline text-base font-bold text-[#4C0816]">
                            {day.dayNumber < 10 ? `0${day.dayNumber}` : day.dayNumber}
                          </span>
                          {day.isWeekend && (
                            <span className="bg-[#EDCDBE] text-[#4C0816] text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider whitespace-nowrap">
                              Weekend
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <span className="text-xs font-bold text-[#2D6A4F]">
                            {day.bookedCakes} / {day.capacityLimit} Cakes
                          </span>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#2D6A4F] rounded-full transition-all duration-300"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-[#71594D] font-medium truncate">{day.note}</span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectDay(day);
                          }}
                          className="text-[11px] text-left text-[#4C0816] font-bold hover:underline cursor-pointer"
                        >
                          [Edit Limit]
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Batch Setting Bar below Calendar */}
            <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-bold text-[#4C0816]">Batch Adjust Default Capacity:</span>
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30">
                  <span className="text-[#71594D]">Weekday:</span>
                  <span className="font-mono font-bold text-[#4C0816]">{weekdayDefault}</span>
                  <span className="text-[#71594D]">Cakes</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-[#7A3E2D]/30">
                  <span className="text-[#71594D]">Weekend:</span>
                  <span className="font-mono font-bold text-[#4C0816]">{weekendDefault}</span>
                  <span className="text-[#71594D]">Cakes</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowBatchModal(true)}
                className="h-[38px] px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-all shadow-xs active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply Global Shift Defaults
              </button>
            </div>
          </section>

          {/* Right 4 Columns: Contextual Inspector Card */}
          <section className="xl:col-span-4 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] shadow-xs p-6 sm:p-7 flex flex-col gap-5 sticky top-24">
            <div className="flex flex-col gap-1 border-b border-[#7A3E2D]/20 pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider uppercase text-[#71594D]">
                  Inspector Card
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#C9A45C]"></span>
              </div>
              <h2 className="font-headline text-lg sm:text-xl font-bold text-[#4C0816]">
                Edit Baking Capacity for Selected Date
              </h2>
              <p className="text-xs text-[#71594D] font-medium">
                {selectedDay.dayOfWeek}, October {selectedDay.dayNumber < 10 ? `0${selectedDay.dayNumber}` : selectedDay.dayNumber}, 2026 • {selectedDay.bookedCakes} Current Orders Confirmed
              </p>
            </div>

            {/* Daily Limit Stepper */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[#4C0816]">Daily Kitchen Intake Ceiling</label>
              <div className="flex items-center justify-between gap-3 bg-[#FFF8F4] p-2.5 rounded-xl border-[1.5px] border-[#7A3E2D]">
                <button
                  type="button"
                  onClick={() => setInspectorLimit((prev) => Math.max(selectedDay.bookedCakes, prev - 1))}
                  className="w-10 h-10 rounded-lg bg-white border border-[#7A3E2D] flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] transition-colors active:scale-95 cursor-pointer shadow-2xs"
                  title="Decrease Capacity"
                >
                  <span className="material-symbols-outlined text-[18px]">remove</span>
                </button>

                <div className="flex items-baseline gap-1.5">
                  <span className="font-headline text-3xl font-bold text-[#4C0816]">{inspectorLimit}</span>
                  <span className="text-xs text-[#71594D] font-bold">Cakes</span>
                </div>

                <button
                  type="button"
                  onClick={() => setInspectorLimit((prev) => Math.min(50, prev + 1))}
                  className="w-10 h-10 rounded-lg bg-white border border-[#7A3E2D] flex items-center justify-center text-[#4C0816] hover:bg-[#F3EDE9] transition-colors active:scale-95 cursor-pointer shadow-2xs"
                  title="Increase Capacity"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                </button>
              </div>
            </div>

            {/* Quick Capacity Adjustments (Presets) */}
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-bold tracking-wider uppercase text-[#71594D]">
                Quick Capacity Adjustments
              </span>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setInspectorLimit(22)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/30 text-[#1D1B19] text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>+2 Emergency Trays (22)</span>
                  <span className="material-symbols-outlined text-[18px] text-[#71594D]">trending_up</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorLimit(25)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/30 text-[#1D1B19] text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>+5 Baker Overtime (25)</span>
                  <span className="material-symbols-outlined text-[18px] text-[#71594D]">more_time</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorLimit(selectedDay.bookedCakes)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>Mark as Fully Booked ({selectedDay.bookedCakes})</span>
                  <span className="material-symbols-outlined text-[18px] text-red-700">lock</span>
                </button>
              </div>
            </div>

            {/* Reason for Adjustment */}
            <div className="flex flex-col gap-2">
              <label htmlFor="inspector-reason" className="text-xs font-bold text-[#4C0816]">
                Reason for Adjustment
              </label>
              <div className="relative">
                <select
                  id="inspector-reason"
                  value={inspectorReason}
                  onChange={(e) => setInspectorReason(e.target.value)}
                  className="w-full bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D] rounded-xl px-3 py-2.5 text-xs text-[#1D1B19] font-medium focus:outline-none focus:border-[#4C0816] focus:ring-1 focus:ring-[#C9A45C] appearance-none pr-10 cursor-pointer"
                >
                  <option value="Seasonal Holiday Demand">Seasonal Holiday Demand</option>
                  <option value="Kitchen Staff Overtime">Kitchen Staff Overtime</option>
                  <option value="Oven Maintenance">Oven Maintenance</option>
                  <option value="Special Corporate Order">Special Corporate Order</option>
                </select>
                <span className="material-symbols-outlined text-[20px] text-[#7A3E2D] absolute right-3 top-2.5 pointer-events-none">
                  arrow_drop_down
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleSaveInspector}
                className="w-full py-3 px-6 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer text-center"
              >
                Save Capacity Update
              </button>

              <button
                type="button"
                onClick={() => setInspectorLimit(selectedDay.capacityLimit)}
                className="w-full py-2.5 px-6 rounded-full bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold border border-[#7A3E2D]/30 transition-colors text-center cursor-pointer"
              >
                Cancel / Keep {selectedDay.capacityLimit}
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* =========================================================================
          POP-UP MODAL 1: EMERGENCY STORE PAUSE CONFIRMATION
         ========================================================================= */}
      {showEmergencyModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setShowEmergencyModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-red-200 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-red-100 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[26px]">pause_circle</span>
                </div>
                <div className="flex flex-col">
                  <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                    Activate Emergency Store Pause?
                  </h3>
                  <span className="text-xs text-red-700 font-bold uppercase tracking-wider">
                    Storewide Checkout Halt
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#544243] leading-relaxed">
                Freezing the store will immediately prevent any customer from proceeding to checkout on the 2D Cake Studio and Online Menu. Active in-progress baking orders remain unaffected.
              </p>

              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-bold text-[#4C0816]">Reason for Halt:</label>
                <select
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                  className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/40 rounded-xl px-3 py-2 text-xs font-medium"
                >
                  <option value="Kitchen deck ovens overload">Kitchen deck ovens overload</option>
                  <option value="Unexpected ingredient shortage">Unexpected ingredient shortage</option>
                  <option value="Power outage or electrical maintenance">Power outage or electrical maintenance</option>
                  <option value="Severe delivery weather storm">Severe delivery weather storm</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  Keep Store Open
                </button>

                <button
                  type="button"
                  onClick={handleConfirmEmergencyPause}
                  className="px-5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">pause</span>
                  <span>Confirm Emergency Pause</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          POP-UP MODAL 2: CUSTOMIZE CUSTOMER ALERT BANNER COPY
         ========================================================================= */}
      {showCustomAlertModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setShowCustomAlertModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">campaign</span>
                  </div>
                  <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                    Customize Customer Alert Copy
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomAlertModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <p className="text-xs text-[#544243] leading-relaxed">
                This notice appears prominently across customer interfaces when daily limits are exhausted or when the store is paused.
              </p>

              <div className="flex flex-col gap-1.5 text-xs">
                <label className="font-bold text-[#4C0816]">Alert Message Text:</label>
                <textarea
                  rows={3}
                  value={draftAlertText}
                  onChange={(e) => setDraftAlertText(e.target.value)}
                  className="w-full bg-[#FFF8F4] border-[1.5px] border-[#7A3E2D]/40 rounded-xl p-3 text-xs text-[#1D1B19] font-medium focus:outline-none focus:border-[#4C0816]"
                  placeholder="Enter notice copy shown to customers..."
                />
              </div>

              {/* Live Preview Bubble */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-[#B45309] flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">info</span>
                <div>
                  <span className="font-bold block text-[11px] uppercase tracking-wider">Preview for Shoppers:</span>
                  <span className="italic">"{draftAlertText || "..."}"</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowCustomAlertModal(false)}
                  className="px-4 py-2 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold hover:bg-[#EDCDBE] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSaveAlertCopy}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer"
                >
                  Save Alert Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          POP-UP MODAL 3: BATCH SHIFT DEFAULTS MODAL
         ========================================================================= */}
      {showBatchModal && (
        <div className="fixed inset-0 z-[10000] overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={() => setShowBatchModal(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity cursor-pointer"
          />

          {/* Modal Card */}
          <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-2xl w-full max-w-md overflow-hidden flex flex-col p-6 gap-4 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]">tune</span>
                  </div>
                  <h3 className="font-headline text-lg font-bold text-[#4C0816]">
                    Apply Global Shift Defaults
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-black cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <p className="text-xs text-[#544243] leading-relaxed">
                Adjust baseline capacity limits across the entire month. Existing booking counts will be preserved.
              </p>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-[#4C0816]">Weekday Cap (Mon-Fri):</label>
                  <input
                    type="number"
                    min={10}
                    max={50}
                    value={weekdayDefault}
                    onChange={(e) => setWeekdayDefault(parseInt(e.target.value) || 20)}
                    className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/40 rounded-xl p-2.5 text-xs font-bold text-center text-[#4C0816]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-bold text-[#4C0816]">Weekend Cap (Sat-Sun):</label>
                  <input
                    type="number"
                    min={15}
                    max={60}
                    value={weekendDefault}
                    onChange={(e) => setWeekendDefault(parseInt(e.target.value) || 25)}
                    className="w-full bg-[#FFF8F4] border border-[#7A3E2D]/40 rounded-xl p-2.5 text-xs font-bold text-center text-[#4C0816]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="px-4 py-2 rounded-full bg-[#F3EDE9] text-[#4C0816] text-xs font-bold hover:bg-[#EDCDBE] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleApplyBatchDefaults}
                  className="px-6 py-2 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold cursor-pointer"
                >
                  Apply to Month
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOAST NOTIFICATION POPUP
         ========================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[10001] bg-[#280006] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#C9A45C]/50 flex items-center gap-3 animate-fade-in text-xs sm:text-sm">
          <span className="material-symbols-outlined text-[18px] text-[#FFDEA4]">info</span>
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            type="button"
            className="ml-2 text-gray-300 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
