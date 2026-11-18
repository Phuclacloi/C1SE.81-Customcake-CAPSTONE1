"use client";

import React, { useState, useRef, useEffect } from "react";
import { useClientTranslation } from "@/i18n/useClientTranslation";

interface TimePickerProps {
  selectedTime: string;
  onChange: (timeStr: string) => void;
  selectedDateIso?: string;
  label?: string;
  required?: boolean;
}

export function getVnNowClock(): {
  dateIso: string;
  hour: number;
  minute: number;
  totalMinutes: number;
} {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const map: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = p.value;
    }
    const hour = Number(map.hour === "24" ? 0 : map.hour || 0);
    const minute = Number(map.minute || 0);
    return {
      dateIso: `${map.year}-${map.month}-${map.day}`,
      hour,
      minute,
      totalMinutes: hour * 60 + minute,
    };
  } catch {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return {
      dateIso: `${y}-${m}-${day}`,
      hour: d.getHours(),
      minute: d.getMinutes(),
      totalMinutes: d.getHours() * 60 + d.getMinutes(),
    };
  }
}

export function parseTimeSlotTo24h(slotStr: string): string {
  const m12 = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(slotStr || "");
  if (m12) {
    let h = parseInt(m12[1], 10);
    const mins = parseInt(m12[2], 10);
    const mer = m12[3].toUpperCase();
    if (mer === "PM" && h < 12) h += 12;
    if (mer === "AM" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  }
  const m24 = /(\d{2}):(\d{2})/.exec(slotStr || "");
  if (m24) return `${m24[1]}:${m24[2]}`;
  return "14:00";
}

export function findNextValidMinutesToday(nowMinutes: number): number | null {
  const morningStart = 7 * 60 + 30;
  const morningEnd = 12 * 60;
  const afternoonStart = 13 * 60;
  const afternoonEnd = 19 * 60;

  let candidate = Math.ceil(nowMinutes / 15) * 15;
  if (candidate < morningStart) candidate = morningStart;
  if (candidate > morningEnd && candidate < afternoonStart) candidate = afternoonStart;
  if (candidate > afternoonEnd) return null;
  return candidate;
}

export function minutesTo24h(totalMins: number): string {
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined select-none ${className}`}>
      {name}
    </span>
  );
}

// Helper to format 24h "HH:MM" to readable 12h English format
export function formatTimeToEnglish(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr || "0", 10);
  if (isNaN(h) || isNaN(m)) return timeStr;

  const ampm = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = String(m).padStart(2, "0");
  const session = h < 12 ? "Morning" : "Afternoon";
  return `${String(displayH).padStart(2, "0")}:${displayM} ${ampm} (${session})`;
}

export default function TimePicker({
  selectedTime,
  onChange,
  selectedDateIso,
  label = "Time",
  required = true,
}: TimePickerProps) {
  const { locale, t } = useClientTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [inputTime, setInputTime] = useState(() => parseTimeSlotTo24h(selectedTime));
  const [errorMessage, setErrorMessage] = useState("");
  const [vnNow, setVnNow] = useState(() => getVnNowClock());
  const containerRef = useRef<HTMLDivElement>(null);

  const isTodaySelected = Boolean(selectedDateIso && selectedDateIso === vnNow.dateIso);
  const minAllowedTodayMins = isTodaySelected ? Math.max(7 * 60 + 30, vnNow.totalMinutes) : 7 * 60 + 30;
  const isTodayWindowClosed = isTodaySelected && vnNow.totalMinutes > 19 * 60;
  const minTimeInputStr = isTodaySelected ? minutesTo24h(Math.min(19 * 60, minAllowedTodayMins)) : "07:30";

  useEffect(() => {
    const syncClock = () => setVnNow(getVnNowClock());
    syncClock();
    const timer = setInterval(syncClock, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const parsed24 = parseTimeSlotTo24h(selectedTime);
    setInputTime(parsed24);
  }, [selectedTime]);

  useEffect(() => {
    if (!isTodaySelected || isTodayWindowClosed) return;
    const [hStr, mStr] = parseTimeSlotTo24h(selectedTime).split(":");
    const selMins = Number(hStr) * 60 + Number(mStr);
    if (!isNaN(selMins) && selMins < vnNow.totalMinutes) {
      const nextMins = findNextValidMinutesToday(vnNow.totalMinutes);
      if (nextMins !== null) {
        const next24 = minutesTo24h(nextMins);
        setInputTime(next24);
        onChange(formatTimeToEnglish(next24));
      }
    }
  }, [isTodaySelected, isTodayWindowClosed, vnNow.totalMinutes, selectedTime, onChange]);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Validation function enforcing 07:30 - 12:00 & 13:00 - 19:00 and real-time cutoff on Today
  const validateTime = (time24h: string): string | null => {
    if (!time24h) return locale === "vi" ? "Vui lòng chọn giờ cụ thể" : "Please enter an exact time";

    const [hoursStr, minsStr] = time24h.split(":");
    const hours = parseInt(hoursStr, 10);
    const mins = parseInt(minsStr, 10);
    if (isNaN(hours) || isNaN(mins)) return locale === "vi" ? "Định dạng giờ không hợp lệ" : "Invalid time format";

    const totalMins = hours * 60 + mins;
    const morningStart = 7 * 60 + 30; // 07:30
    const morningEnd = 12 * 60; // 12:00
    const afternoonStart = 13 * 60; // 13:00
    const afternoonEnd = 19 * 60; // 19:00

    if (totalMins < morningStart) {
      return locale === "vi"
        ? "Tiệm bắt đầu giao bánh từ 07:30 sáng"
        : "Bakery delivery service begins at 07:30 AM";
    }
    if (totalMins > morningEnd && totalMins < afternoonStart) {
      return locale === "vi"
        ? "Giờ nghỉ trưa (12:00 - 13:00), tiệm tạm ngưng giao."
        : "Lunch break (12:00 - 13:00). Delivery pause in effect.";
    }
    if (totalMins > afternoonEnd) {
      return locale === "vi"
        ? "Tiệm ngừng nhận giao sau 19:00 tối"
        : "Bakery delivery service concludes at 07:00 PM (19:00)";
    }
    if (isTodaySelected) {
      const liveNow = getVnNowClock();
      if (liveNow.totalMinutes > afternoonEnd) {
        return locale === "vi"
          ? "Khung giờ giao hôm nay (07:30 – 19:00) đã kết thúc. Vui lòng chọn ngày khác."
          : "Today's delivery window (07:30 – 19:00) has ended. Please select another date.";
      }
      if (totalMins < liveNow.totalMinutes) {
        return locale === "vi"
          ? `Không thể chọn giờ đã qua trong hôm nay (hiện tại: ${minutesTo24h(liveNow.totalMinutes)}).`
          : `Cannot select a past time for today (current time: ${minutesTo24h(liveNow.totalMinutes)} UTC+7).`;
      }
    }
    return null;
  };

  const handleApplyTime = (timeToApply?: string) => {
    const val = timeToApply || inputTime;
    const err = validateTime(val);
    if (err) {
      setErrorMessage(err);
      return;
    }
    setErrorMessage("");
    const formatted = formatTimeToEnglish(val);
    onChange(formatted);
    setIsOpen(false);
  };

  // Step adjust helper (-15m / +15m)
  const handleStepAdjust = (stepMins: number) => {
    const liveNow = getVnNowClock();
    const minFloor = isTodaySelected ? Math.max(7 * 60 + 30, liveNow.totalMinutes) : 7 * 60 + 30;
    const [hStr, mStr] = inputTime.split(":");
    let total = parseInt(hStr, 10) * 60 + parseInt(mStr || "0", 10) + stepMins;
    if (total < minFloor) total = Math.min(19 * 60, minFloor);
    if (total > 19 * 60) total = 19 * 60;

    const newH = Math.floor(total / 60);
    const newM = total % 60;
    const formatted24h = `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
    setInputTime(formatted24h);
    setErrorMessage("");
  };

  return (
    <div className="space-y-1.5 relative" ref={containerRef}>
      {/* Label with Operating Hours Summary */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
          {label} {required && <span className="text-[#BA1A1A]">*</span>}
        </label>
        <span className="text-[10px] text-[#71594D] font-medium hidden sm:inline">
          {locale === "vi" ? "Giờ mở cửa:" : "Hours:"} 07:30 - 12:00 &bull; 13:00 - 19:00
        </span>
      </div>

      {/* Main Trigger Input Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 hover:border-[#4C0816] focus:border-[#4C0816] focus:ring-2 focus:ring-[#4C0816]/15 transition-all flex items-center justify-between text-left cursor-pointer shadow-2xs group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#FFF8F4] group-hover:bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0 transition-colors">
            <Icon name="schedule" className="text-[18px]" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[#1D1B19] block truncate">
              {selectedTime || (locale === "vi" ? "09:30 (Buổi sáng)" : "09:30 AM (Morning)")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-semibold text-[#4C0816] bg-[#FFF8F4] px-2 py-0.5 rounded-full border border-[#7A3E2D]/15">
            {locale === "vi" ? "Giờ cụ thể" : "Exact Time"}
          </span>
          <Icon
            name={isOpen ? "expand_less" : "expand_more"}
            className="text-[20px] text-[#71594D] group-hover:text-[#4C0816] transition-colors"
          />
        </div>
      </button>

      {/* Popover for Exact Time Entry */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 sm:right-auto sm:w-[320px] mt-1.5 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3.5">
          {/* Header Policy Summary */}
          <div className="border-b border-[#7A3E2D]/10 pb-2.5">
            <h4 className="font-headline font-bold text-xs sm:text-sm text-[#280006]">
              {locale === "vi" ? "Chọn giờ nhận bánh cụ thể" : "Set Exact Delivery Time"}
            </h4>
            <div className="flex items-center justify-between text-[10px] text-[#71594D] mt-1">
              <span>{locale === "vi" ? "Sáng: 07:30 – 12:00" : "Morning: 07:30 – 12:00"}</span>
              <span>{locale === "vi" ? "Chiều: 13:00 – 19:00" : "Afternoon: 13:00 – 19:00"}</span>
            </div>
            <p className="text-[10px] text-[#BA1A1A] font-semibold mt-0.5">
              {locale === "vi"
                ? "Nghỉ trưa: 12:00 – 13:00 (Tạm ngưng giao)"
                : "Lunch pause: 12:00 – 13:00 (No deliveries)"}
            </p>
          </div>

          {/* Exact Time Input Controls */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-[#280006] uppercase tracking-wider block">
              {locale === "vi" ? "Nhập giờ mong muốn (24h)" : "Enter Desired Time (24h)"}
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isTodayWindowClosed || (isTodaySelected && (() => {
                  const [hs, ms] = inputTime.split(":");
                  return Number(hs) * 60 + Number(ms) - 15 < vnNow.totalMinutes;
                })())}
                onClick={() => handleStepAdjust(-15)}
                className="w-8 h-10 rounded-xl bg-[#FFF8F4] hover:bg-[#fddccc] disabled:opacity-40 disabled:cursor-not-allowed text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/20 flex items-center justify-center transition-colors cursor-pointer"
                title="Subtract 15 minutes"
              >
                -15m
              </button>

              <div className="relative flex-1">
                <input
                  type="time"
                  min={minTimeInputStr}
                  max="19:00"
                  disabled={isTodayWindowClosed}
                  value={inputTime}
                  onChange={(e) => {
                    setInputTime(e.target.value);
                    setErrorMessage("");
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-2 focus:ring-[#4C0816]/15 disabled:bg-stone-100 disabled:text-stone-400 text-sm font-bold text-[#1D1B19] outline-none text-center bg-white"
                />
              </div>

              <button
                type="button"
                disabled={isTodayWindowClosed}
                onClick={() => handleStepAdjust(15)}
                className="w-8 h-10 rounded-xl bg-[#FFF8F4] hover:bg-[#fddccc] disabled:opacity-40 disabled:cursor-not-allowed text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/20 flex items-center justify-center transition-colors cursor-pointer"
                title="Add 15 minutes"
              >
                +15m
              </button>
            </div>

            {/* Quick Time Pick Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 scrollbar-none">
              {["08:00", "09:30", "11:00", "14:00", "16:30", "18:00"].map((t) => {
                const [ch, cm] = t.split(":");
                const chipMins = Number(ch) * 60 + Number(cm);
                const isPastSlot = isTodaySelected && chipMins < vnNow.totalMinutes;
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={isPastSlot}
                    title={isPastSlot ? `Slot ${t} has already passed today (UTC+7)` : `Select ${t}`}
                    onClick={() => {
                      if (isPastSlot) return;
                      setInputTime(t);
                      setErrorMessage("");
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors shrink-0 border ${
                      isPastSlot
                        ? "bg-stone-100 text-stone-400 border-stone-200 cursor-not-allowed opacity-60 line-through"
                        : inputTime === t
                        ? "bg-[#4C0816] text-white border-[#4C0816] cursor-pointer"
                        : "bg-[#FFF8F4] text-[#71594D] border-[#7A3E2D]/15 hover:text-[#4C0816] cursor-pointer"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>

            {isTodaySelected && (
              <p className="text-[10px] text-[#71594D] font-medium">
                {isTodayWindowClosed
                  ? locale === "vi"
                    ? "Giờ phục vụ hôm nay (07:30 – 19:00) đã kết thúc. Vui lòng chọn ngày mai hoặc ngày khác."
                    : "Today's service hours (07:30 – 19:00 UTC+7) have ended. Please choose tomorrow or a later date."
                  : locale === "vi"
                  ? `Các khung giờ trước ${minutesTo24h(vnNow.totalMinutes)} đã khóa.`
                  : `Real-time cutoff active: slots before ${minutesTo24h(vnNow.totalMinutes)} (UTC+7) are locked.`}
              </p>
            )}

            {/* Error Message */}
            {errorMessage && (
              <div className="p-2 rounded-xl bg-[#ffdad6]/70 border border-[#ba1a1a]/40 text-[10px] text-[#93000a] font-semibold flex items-start gap-1.5 animate-in fade-in">
                <Icon name="error" className="text-[14px] shrink-0 mt-0.5 text-[#ba1a1a]" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-[#7A3E2D]/10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-[#71594D] hover:text-[#4C0816] cursor-pointer"
            >
              {t.common.cancel}
            </button>

            <button
              type="button"
              disabled={isTodayWindowClosed}
              onClick={() => handleApplyTime()}
              className="px-4 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer active:scale-95"
            >
              <Icon name="check" className="text-[16px]" />
              <span>{locale === "vi" ? "Xác nhận giờ" : "Confirm Time"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
