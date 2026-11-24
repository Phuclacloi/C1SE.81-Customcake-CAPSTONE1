"use client";

import React from "react";
import { Clock } from "lucide-react";
import { parseDueStatus, DueUrgency } from "./types";

export interface DueBadgeProps {
  rawDue?: string | null;
  dueTime?: string;
  dueTagType?: DueUrgency;
  className?: string;
}

/**
 * Shared canonical Due Badge for Kitchen and Decorator cards:
 * - Automatically derives urgency ("overdue", "urgent", "normal", "secondary")
 * - Guaranteed clean overdue format ("Overdue 7h 31m", never "Due Overdue")
 * - Tooltip with absolute target date & time ("Due 10 Nov 15:57")
 */
export default function DueBadge({
  rawDue,
  dueTime,
  dueTagType,
  className = "",
}: DueBadgeProps) {
  const input = rawDue || dueTime || "";
  const parsed = parseDueStatus(input);
  const tagType = dueTagType || parsed.tagType;

  // Tooltip with absolute target time
  const tooltip = parsed.absoluteLabel || `Due ${parsed.label}`;

  const badgeColorClass =
    tagType === "overdue"
      ? "bg-[#BA1A1A] text-white border-[#93000A] shadow-xs font-bold"
      : tagType === "urgent"
      ? "bg-amber-100 text-amber-900 border-amber-300 font-bold"
      : tagType === "secondary"
      ? "bg-[#FDDCCC] text-[#785F53] border-[#DFC0B1]"
      : "bg-[#FFF8F4] text-[#5C4033] border-[#7A3E2D]/20 font-medium";

  return (
    <span
      title={tooltip}
      className={`text-[12px] px-2 py-0.5 rounded flex items-center gap-1 border shrink-0 transition-colors shadow-2xs whitespace-nowrap cursor-default ${badgeColorClass} ${className}`}
    >
      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{parsed.label}</span>
    </span>
  );
}
