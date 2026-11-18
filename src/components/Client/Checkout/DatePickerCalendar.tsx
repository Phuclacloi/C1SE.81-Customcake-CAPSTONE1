"use client";

import React, { useState, useRef, useEffect } from "react";
import { getVnNowClock } from "./TimePicker";
import { useClientTranslation } from "@/i18n/useClientTranslation";

interface DatePickerCalendarProps {
  selectedDate: string; // ISO date string "YYYY-MM-DD" or formatted
  onChange: (dateStr: string, formattedDisplay: string) => void;
  label?: string;
  required?: boolean;
  isPickup?: boolean;
}

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined select-none ${className}`}>
      {name}
    </span>
  );
}

const DAY_NAMES_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_NAMES_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTH_NAMES_VI = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];

const WEEKDAY_NAMES_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const WEEKDAY_NAMES_VI = [
  "Chủ Nhật",
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
];

// Helper to format date in standard English display (e.g. "Friday, Oct 9, 2026")
export function formatDateEnglish(d: Date): string {
  const dayOfWeek = WEEKDAY_NAMES_EN[d.getDay()];
  const monthName = MONTH_NAMES_EN[d.getMonth()].slice(0, 3);
  const day = d.getDate();
  const year = d.getFullYear();
  return `${dayOfWeek}, ${monthName} ${day}, ${year}`;
}

export function formatDateLocalized(d: Date, locale: "en" | "vi"): string {
  if (locale === "vi") {
    const dayOfWeek = WEEKDAY_NAMES_VI[d.getDay()];
    return `${dayOfWeek}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  }
  return formatDateEnglish(d);
}

// Convert Date to YYYY-MM-DD
export function toISODateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODateLocal(dateStr: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || "").trim());
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  return new Date(dateStr);
}

export default function DatePickerCalendar({
  selectedDate,
  onChange,
  label = "Date",
  required = true,
  isPickup = false,
}: DatePickerCalendarProps) {
  const { locale, t } = useClientTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Today and 1-month maximum window constraint (strict 30 days)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Strict 1-month boundary limit: max booking date is 30 days from today
  const maxBookingDate = new Date(today);
  maxBookingDate.setDate(maxBookingDate.getDate() + 30);

  // Initial date
  const initialDate = selectedDate ? parseISODateLocal(selectedDate) : tomorrow;
  const validInitialDate = isNaN(initialDate.getTime()) ? tomorrow : initialDate;

  const [viewYear, setViewYear] = useState<number>(validInitialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(validInitialDate.getMonth());

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Calendar calculations
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sunday
  // Convert to Monday-based index (0 = Mon, ..., 6 = Sun)
  const startingDayIndex = (firstDayOfMonth + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  // Navigation handlers respecting the 1-month window
  const handlePrevMonth = () => {
    const isCurrentMonthOrPast =
      viewYear < today.getFullYear() ||
      (viewYear === today.getFullYear() && viewMonth <= today.getMonth());
    if (isCurrentMonthOrPast) return;

    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    // Cannot navigate past the month of maxBookingDate
    const isBeyondMaxMonth =
      viewYear > maxBookingDate.getFullYear() ||
      (viewYear === maxBookingDate.getFullYear() &&
        viewMonth >= maxBookingDate.getMonth());
    if (isBeyondMaxMonth) return;

    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const isPrevDisabled =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth <= today.getMonth());

  const isNextDisabled =
    viewYear > maxBookingDate.getFullYear() ||
    (viewYear === maxBookingDate.getFullYear() &&
      viewMonth >= maxBookingDate.getMonth());

  // Day selection handler (strictly between today and maxBookingDate; disable today after 19:00 UTC+7)
  const vnNow = getVnNowClock();
  const isTodayClosedAfterHours = vnNow.totalMinutes >= 19 * 60;

  const handleSelectDay = (day: number) => {
    const picked = new Date(viewYear, viewMonth, day);
    picked.setHours(0, 0, 0, 0);

    const iso = toISODateString(picked);
    // Disallow past dates, dates beyond 1-month window, or today after closing hour (19:00 UTC+7)
    if (picked < today || picked > maxBookingDate) return;
    if (iso === vnNow.dateIso && isTodayClosedAfterHours) return;

    const formatted = formatDateEnglish(picked);
    onChange(iso, formatted);
    setIsOpen(false);
  };



  // Display text in the main trigger input
  const displayValue = () => {
    if (!selectedDate) {
      return formatDateLocalized(tomorrow, locale);
    }
    const parsed = parseISODateLocal(selectedDate);
    if (isNaN(parsed.getTime())) return selectedDate;
    return formatDateLocalized(parsed, locale);
  };

  // Active selected date parsed
  const activeSelected = selectedDate ? parseISODateLocal(selectedDate) : tomorrow;
  activeSelected.setHours(0, 0, 0, 0);

  return (
    <div className="space-y-1.5 relative" ref={containerRef}>
      {/* Label & Description */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-[#280006] uppercase tracking-wider block">
          {label} {required && <span className="text-[#BA1A1A]">*</span>}
        </label>
        <span className="text-[10px] text-[#71594D] font-medium hidden sm:inline">
          {isPickup
            ? locale === "vi"
              ? "Ngày nhận tại tiệm"
              : "Atelier pickup date"
            : locale === "vi"
            ? "Ngày giao bánh"
            : "Courier delivery date"}{" "}
          &bull; {locale === "vi" ? "Tối đa 30 ngày" : "Max 30 days"}
        </span>
      </div>

      {/* Trigger Box with Calendar Icon */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#7A3E2D]/30 hover:border-[#4C0816] focus:border-[#4C0816] focus:ring-2 focus:ring-[#4C0816]/15 transition-all flex items-center justify-between text-left cursor-pointer shadow-2xs group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#FFF8F4] group-hover:bg-[#fddccc] text-[#4C0816] flex items-center justify-center shrink-0 transition-colors">
            <Icon name="calendar_month" className="text-[18px]" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[#1D1B19] block truncate">
              {displayValue()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Icon
            name={isOpen ? "expand_less" : "expand_more"}
            className="text-[20px] text-[#71594D] group-hover:text-[#4C0816] transition-colors"
          />
        </div>
      </button>

      {/* Interactive Calendar Popover */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 sm:right-auto sm:w-[330px] mt-1.5 bg-white rounded-2xl border-[1.5px] border-[#7A3E2D]/20 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3">
          {/* Month Header Navigation */}
          <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/10">
            <button
              type="button"
              disabled={isPrevDisabled}
              onClick={handlePrevMonth}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                isPrevDisabled
                  ? "text-stone-300 cursor-not-allowed"
                  : "text-[#4C0816] hover:bg-[#FFF8F4] cursor-pointer"
              }`}
              title={locale === "vi" ? "Tháng trước" : "Previous month"}
            >
              <Icon name="chevron_left" className="text-[20px]" />
            </button>

            <span className="font-headline font-bold text-xs sm:text-sm text-[#280006]">
              {locale === "vi" ? MONTH_NAMES_VI[viewMonth] : MONTH_NAMES_EN[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              disabled={isNextDisabled}
              onClick={handleNextMonth}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                isNextDisabled
                  ? "text-stone-300 cursor-not-allowed"
                  : "text-[#4C0816] hover:bg-[#FFF8F4] cursor-pointer"
              }`}
              title={locale === "vi" ? "Tháng sau (trong giới hạn 1 tháng)" : "Next month (within 1-month limit)"}
            >
              <Icon name="chevron_right" className="text-[20px]" />
            </button>
          </div>

          {/* Day of Week Headers */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {(locale === "vi" ? DAY_NAMES_VI : DAY_NAMES_EN).map((dName, idx) => (
              <span
                key={dName}
                className={`text-[10px] font-bold py-1 ${
                  idx >= 5 ? "text-[#BA1A1A]" : "text-[#71594D]"
                }`}
              >
                {dName}
              </span>
            ))}
          </div>

          {/* Calendar Days Grid */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {/* Previous month padding days */}
            {Array.from({ length: startingDayIndex }).map((_, i) => {
              const dayNum = daysInPrevMonth - startingDayIndex + i + 1;
              return (
                <span
                  key={`prev-${i}`}
                  className="w-8 h-8 flex items-center justify-center text-stone-300 select-none text-[11px]"
                >
                  {dayNum}
                </span>
              );
            })}

            {/* Current month days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateObj = new Date(viewYear, viewMonth, day);
              dateObj.setHours(0, 0, 0, 0);

              const isPast = dateObj < today;
              const isBeyondMax = dateObj > maxBookingDate;
              const isClosedToday = toISODateString(dateObj) === vnNow.dateIso && isTodayClosedAfterHours;
              const isDisabled = isPast || isBeyondMax || isClosedToday;
              const isCurrentDay = dateObj.getTime() === today.getTime();
              const isSelected =
                !isNaN(activeSelected.getTime()) &&
                dateObj.getTime() === activeSelected.getTime();

              return (
                <button
                  key={`day-${day}`}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDay(day)}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-medium transition-all text-xs relative ${
                    isSelected
                      ? "bg-[#4C0816] text-white font-bold shadow-md scale-105 z-10"
                      : isDisabled
                      ? "text-stone-300 cursor-not-allowed line-through"
                      : isCurrentDay
                      ? "text-[#4C0816] font-bold bg-[#fddccc]/60 hover:bg-[#fddccc]"
                      : "text-[#280006] hover:bg-[#FFF8F4] hover:text-[#4C0816] cursor-pointer"
                  }`}
                  title={
                    isBeyondMax
                      ? locale === "vi"
                        ? "Giới hạn đặt trước: Tối đa 30 ngày"
                        : "Booking limit: Maximum 30 days ahead"
                      : isClosedToday
                      ? locale === "vi"
                        ? "Đã hết giờ giao trong ngày sau 19:00"
                        : "Same-day delivery has ended after 19:00 UTC+7"
                      : isPast
                      ? locale === "vi"
                        ? "Không thể chọn ngày đã qua"
                        : "Cannot select past date"
                      : undefined
                  }
                >
                  {day}
                  {isCurrentDay && !isSelected && (
                    <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-[#4C0816]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer Note */}
          <div className="pt-2 border-t border-[#7A3E2D]/10 flex items-center justify-between text-[11px] text-[#71594D]">
            <span className="flex items-center gap-1 text-[#4C0816] font-semibold text-[10px]">
              <Icon name="event_available" className="text-[13px]" />
              <span>{locale === "vi" ? "Đặt trước trong vòng 30 ngày" : "Bookings open within 30 days"}</span>
            </span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-xs font-bold text-[#4C0816] hover:underline cursor-pointer"
            >
              {t.common.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
