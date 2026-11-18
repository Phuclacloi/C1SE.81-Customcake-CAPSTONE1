"use client";

import React, { useState } from "react";
import { HelpCircle, Info, RefreshCw, AlertTriangle } from "lucide-react";
import { StatPill } from "./types";

interface KanbanToolbarProps {
  stationLabel?: string;
  stationSubLabel?: string;
  statPills: StatPill[];
  onSync?: () => void;
  isSyncing?: boolean;
  onReportIssue: () => void;
}

export default function KanbanToolbar({
  statPills,
  onSync,
  isSyncing = false,
  onReportIssue,
}: KanbanToolbarProps) {
  const [showHelpTooltip, setShowHelpTooltip] = useState(false);

  return (
    <section className="w-full shrink-0 h-10 px-3 bg-white rounded-xl border border-[#7A3E2D]/20 shadow-2xs flex items-center justify-between gap-3 text-xs mb-2 select-none">
      {/* Left: Real-Time Live Stat Pills */}
      <div className="flex items-center gap-2 overflow-x-auto min-w-0 text-xs font-bold py-0.5">
        {statPills.map((pill, idx) => (
          <React.Fragment key={pill.label}>
            {idx > 0 && <span className="text-gray-300">•</span>}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 shadow-2xs ${
                pill.badgeBgClass || "bg-[#FFF8F4] border-[#7A3E2D]/20 text-[#280006]"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${pill.colorDotClass}`} aria-hidden="true"></span>
              <span>
                {pill.count} {pill.label}
              </span>
            </div>
          </React.Fragment>
        ))}
      </div>

      {/* Right: Help Tooltip, Sync, and Report Issue */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Help Tooltip Icon */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowHelpTooltip(!showHelpTooltip)}
            onMouseEnter={() => setShowHelpTooltip(true)}
            onMouseLeave={() => setShowHelpTooltip(false)}
            aria-label="Kanban guidance and instructions"
            className="w-7 h-7 rounded-lg bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#71594D] hover:text-[#4C0816] border border-[#7A3E2D]/20 flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            title="Kanban Guidance"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {showHelpTooltip && (
            <div
              role="tooltip"
              className="absolute right-0 top-9 w-72 p-3 bg-[#280006] text-[#FFF8F4] text-[11px] leading-relaxed rounded-xl shadow-2xl border border-[#C9A45C] z-50 animate-in fade-in duration-150 motion-reduce:animate-none"
            >
              <p className="font-bold text-[#FFDEA4] mb-1 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#FFDEA4]" />
                Kanban Guidance:
              </p>
              <p className="text-[#F3EDE9]">
                Drag cards between columns to update their stage. You will be asked to confirm each move (Yes / No).
              </p>
            </div>
          )}
        </div>

        {/* Sync Button (if provided) */}
        {onSync && (
          <button
            type="button"
            onClick={onSync}
            disabled={isSyncing}
            aria-label="Sync tasks from database"
            className="h-7 px-2.5 rounded-lg bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#4C0816] font-bold text-xs flex items-center gap-1 transition-all border border-[#7A3E2D]/20 active:scale-95 cursor-pointer disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{isSyncing ? "Syncing..." : "Sync Database"}</span>
          </button>
        )}

        {/* Report Issue Button */}
        <button
          type="button"
          onClick={onReportIssue}
          aria-label="Report Station Incident to Sales Staff"
          className="h-7 px-2.5 rounded-lg bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] font-bold text-xs flex items-center gap-1 transition-all border border-[#FFB4AB] active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#93000A]"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Report Issue to Sales</span>
          <span className="sm:hidden">Report</span>
        </button>
      </div>
    </section>
  );
}
