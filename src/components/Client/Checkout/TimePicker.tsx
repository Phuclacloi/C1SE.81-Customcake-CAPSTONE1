"use client";

import React, { useState, useRef, useEffect } from "react";

interface TimePickerProps {
  selectedTime: string;
  onChange: (timeStr: string) => void;
  label?: string;
  required?: boolean;
}

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined select-none ${className}`}>
      {name}
    </span>
  );
}

// Helper to format 24h "HH:MM" to readable 12h English format
function formatTimeToEnglish(timeStr: string): string {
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
  label = "Time",
  required = true,
}: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  // Default to 09:30 AM
  const [inputTime, setInputTime] = useState("09:30");
  const [errorMessage, setErrorMessage] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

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

  // Validation function enforcing 07:30 - 12:00 & 13:00 - 19:00
  const validateTime = (time24h: string): string | null => {
    if (!time24h) return "Please enter an exact time";

    const [hoursStr, minsStr] = time24h.split(":");
    const hours = parseInt(hoursStr, 10);
    const mins = parseInt(minsStr, 10);
    if (isNaN(hours) || isNaN(mins)) return "Invalid time format";

    const totalMins = hours * 60 + mins;
    const morningStart = 7 * 60 + 30; // 07:30
    const morningEnd = 12 * 60; // 12:00
    const afternoonStart = 13 * 60; // 13:00
    const afternoonEnd = 19 * 60; // 19:00

    if (totalMins < morningStart) {
      return "Bakery delivery service begins at 07:30 AM";
    }
    if (totalMins > morningEnd && totalMins < afternoonStart) {
      return "Lunch break (12:00 - 13:00). Delivery pause in effect.";
    }
    if (totalMins > afternoonEnd) {
      return "Bakery delivery service concludes at 07:00 PM (19:00)";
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
    const [hStr, mStr] = inputTime.split(":");
    let total = parseInt(hStr, 10) * 60 + parseInt(mStr || "0", 10) + stepMins;
    if (total < 7 * 60 + 30) total = 7 * 60 + 30;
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
          Hours: 07:30 - 12:00 &bull; 13:00 - 19:00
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
              {selectedTime || "09:30 AM (Morning)"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-semibold text-[#4C0816] bg-[#FFF8F4] px-2 py-0.5 rounded-full border border-[#7A3E2D]/15">
            Exact Time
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
              Set Exact Delivery Time
            </h4>
            <div className="flex items-center justify-between text-[10px] text-[#71594D] mt-1">
              <span>Morning: 07:30 – 12:00</span>
              <span>Afternoon: 13:00 – 19:00</span>
            </div>
            <p className="text-[10px] text-[#BA1A1A] font-semibold mt-0.5">
              Lunch pause: 12:00 – 13:00 (No deliveries)
            </p>
          </div>

          {/* Exact Time Input Controls */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-[#280006] uppercase tracking-wider block">
              Enter Desired Time (24h)
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStepAdjust(-15)}
                className="w-8 h-10 rounded-xl bg-[#FFF8F4] hover:bg-[#fddccc] text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/20 flex items-center justify-center transition-colors cursor-pointer"
                title="Subtract 15 minutes"
              >
                -15m
              </button>

              <div className="relative flex-1">
                <input
                  type="time"
                  value={inputTime}
                  onChange={(e) => {
                    setInputTime(e.target.value);
                    setErrorMessage("");
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-[#7A3E2D]/30 focus:border-[#4C0816] focus:ring-2 focus:ring-[#4C0816]/15 text-sm font-bold text-[#1D1B19] outline-none text-center bg-white"
                />
              </div>

              <button
                type="button"
                onClick={() => handleStepAdjust(15)}
                className="w-8 h-10 rounded-xl bg-[#FFF8F4] hover:bg-[#fddccc] text-[#4C0816] font-bold text-xs border border-[#7A3E2D]/20 flex items-center justify-center transition-colors cursor-pointer"
                title="Add 15 minutes"
              >
                +15m
              </button>
            </div>

            {/* Quick Time Pick Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 scrollbar-none">
              {["08:00", "09:30", "11:00", "14:00", "16:30", "18:00"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setInputTime(t);
                    setErrorMessage("");
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer shrink-0 border ${
                    inputTime === t
                      ? "bg-[#4C0816] text-white border-[#4C0816]"
                      : "bg-[#FFF8F4] text-[#71594D] border-[#7A3E2D]/15 hover:text-[#4C0816]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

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
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleApplyTime()}
              className="px-4 py-2 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1 cursor-pointer active:scale-95"
            >
              <Icon name="check" className="text-[16px]" />
              <span>Confirm Time</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
