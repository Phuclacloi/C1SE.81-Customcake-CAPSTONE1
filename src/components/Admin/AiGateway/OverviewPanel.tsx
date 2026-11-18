"use client";

import React from "react";
import {
  StudioOptionKey,
  StudioOptionMetrics,
  StudioOverviewData,
  StudioRange,
} from "./types";

interface OverviewPanelProps {
  readonly overview: StudioOverviewData | null;
  readonly loading: boolean;
  readonly range: StudioRange;
  readonly onRangeChange: (nextRange: StudioRange) => void;
  readonly onSelectOptionTab: (option: StudioOptionKey) => void;
}

const OPTION_META: Record<
  StudioOptionKey,
  { title: string; subtitle: string; icon: string; barColor: string }
> = {
  form: {
    title: "Option 1: Form Specs",
    subtitle: "Structured occasion, size, sponge, frosting & lettering",
    icon: "tune",
    barColor: "bg-[#4C0816]",
  },
  voice: {
    title: "Option 2: Voice & Prompt",
    subtitle: "PhoWhisper STT + bilingual LLM spec extraction",
    icon: "mic",
    barColor: "bg-[#7A3E2D]",
  },
  sketch: {
    title: "Option 3: 2D Canvas",
    subtitle: "Konva freehand sketch + CLIP RAG + concept rendering",
    icon: "palette",
    barColor: "bg-[#C9A45C]",
  },
};

const RANGE_OPTIONS: { value: StudioRange; label: string }[] = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "all", label: "All Time" },
];

export default function OverviewPanel({
  overview,
  loading,
  range,
  onRangeChange,
  onSelectOptionTab,
}: OverviewPanelProps) {
  const summary = overview?.summary;
  const optionsMap = overview?.options;

  const optionKeys: StudioOptionKey[] = ["form", "voice", "sketch"];
  const totalDistSessions = optionKeys.reduce(
    (sum, k) => sum + (optionsMap?.[k]?.sessions ?? 0),
    0
  );
  const maxOptionSessions = Math.max(
    1,
    ...optionKeys.map((k) => optionsMap?.[k]?.sessions ?? 0)
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Range Selector Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-[#7A3E2D]/30 px-4 py-3 shadow-sm">
        <div>
          <h2 className="font-headline text-base font-bold text-[#4C0816]">
            Studio Performance &amp; Availability Overview
          </h2>
          <p className="text-[11px] text-[#71594D]">
            Live metrics across all 3 Custom Cake Studio creation paths
          </p>
        </div>

        <div className="inline-flex items-center gap-1 bg-[#F3EDE9] p-1 rounded-xl border border-[#7A3E2D]/20">
          {RANGE_OPTIONS.map((item) => {
            const active = range === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onRangeChange(item.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[#4C0816] text-white shadow-sm"
                    : "text-[#71594D] hover:text-[#4C0816]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Summary Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Total Studio Sessions
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#4C0816]">
              layers
            </span>
          </div>
          <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816] tabular-nums">
            {loading && !summary ? "—" : summary?.total_sessions ?? 0}
          </div>
          <span className="text-[11px] text-[#71594D] mt-1">
            {summary?.today_sessions ?? 0} sessions today (UTC+7)
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Policy &amp; Physics Rejections
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#7A3E2D]">
              shield
            </span>
          </div>
          <div className="mt-2 font-headline text-2xl font-bold text-[#7A3E2D] tabular-nums">
            {loading && !summary ? "—" : summary?.total_rejections ?? 0}
          </div>
          <span className="text-[11px] text-[#71594D] mt-1">
            OKF gate, physics &amp; quota blocks
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Order Conversion Rate
            </span>
            <span className="material-symbols-outlined text-[18px] text-[#2D6A4F]">
              shopping_bag
            </span>
          </div>
          <div className="mt-2 font-headline text-2xl font-bold text-[#2D6A4F] tabular-nums">
            {loading && !summary
              ? "—"
              : `${(summary?.overall_conversion_rate ?? 0).toFixed(1)}%`}
          </div>
          <span className="text-[11px] text-[#71594D] mt-1">
            Sessions converted to customer orders
          </span>
        </div>

        <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              AI Runtime &amp; Gateway
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                summary?.ai_service_online
                  ? "bg-[#D8F3DC] text-[#2D6A4F]"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {summary?.ai_service_online ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
          <div
            className="mt-2 font-mono text-xs font-bold text-[#4C0816] truncate"
            title={summary?.ai_microservice_url}
          >
            {summary?.ai_microservice_url || "http://127.0.0.1:8001"}
          </div>
          <span
            className="text-[11px] text-[#71594D] font-mono truncate mt-1"
            title={summary?.proxy_url}
          >
            GW: {summary?.proxy_url || "http://127.0.0.1:20128/v1"}
          </span>
        </div>
      </section>

      {/* 3 Option Status Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {optionKeys.map((key) => {
          const meta = OPTION_META[key];
          const opt: StudioOptionMetrics | undefined = optionsMap?.[key];
          const enabled = opt?.enabled ?? true;
          const dailyLimit = opt?.daily_limit ?? -1;
          const usedToday = opt?.today_sessions ?? 0;
          const limitReached =
            Boolean(opt) && enabled && dailyLimit >= 0 && usedToday >= dailyLimit;
          const usagePct =
            dailyLimit === 0
              ? 100
              : dailyLimit > 0
                ? Math.min(100, Math.round((usedToday / dailyLimit) * 100))
                : 0;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectOptionTab(key)}
              className="text-left bg-white rounded-2xl border border-[#7A3E2D]/35 hover:border-[#4C0816] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4 cursor-pointer group"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[#4C0816] flex items-center justify-center shrink-0 group-hover:bg-[#4C0816] group-hover:text-[#FFDEA4] transition-colors">
                    <span className="material-symbols-outlined text-[20px]">
                      {meta.icon}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-headline text-base font-bold text-[#4C0816] truncate">
                      {meta.title}
                    </h3>
                    <p className="text-[11px] text-[#71594D] line-clamp-1">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                    !enabled
                      ? "bg-red-100 text-red-700"
                      : limitReached
                        ? "bg-amber-100 text-amber-800"
                        : "bg-[#D8F3DC] text-[#2D6A4F]"
                  }`}
                >
                  {!enabled ? "Disabled" : limitReached ? "Limit Hit" : "Active"}
                </span>
              </div>

              {/* Today's Quota Bar */}
              <div className="w-full space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#71594D]">
                    Today&apos;s Quota
                  </span>
                  <span className="font-mono font-bold text-[#4C0816] tabular-nums">
                    {usedToday} / {dailyLimit < 0 ? "∞" : dailyLimit}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F3EDE9] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      !enabled
                        ? "bg-gray-300"
                        : limitReached
                          ? "bg-amber-500"
                          : meta.barColor
                    }`}
                    style={{ width: `${dailyLimit >= 0 ? usagePct : 0}%` }}
                  />
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#7A3E2D]/15 w-full text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#71594D] block">
                    Sessions
                  </span>
                  <span className="font-bold text-[#1D1B19] tabular-nums">
                    {opt?.sessions ?? 0}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#71594D] block">
                    Rejection
                  </span>
                  <span className="font-bold text-[#7A3E2D] tabular-nums">
                    {(opt?.rejection_rate ?? 0).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#71594D] block">
                    Conversion
                  </span>
                  <span className="font-bold text-[#2D6A4F] tabular-nums">
                    {(opt?.conversion_rate ?? 0).toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between w-full text-[11px] font-bold text-[#4C0816] pt-1">
                <span>Configure &amp; Inspect Sessions</span>
                <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">
                  arrow_forward
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Session Distribution Bar Chart */}
      <section className="bg-white rounded-2xl border border-[#7A3E2D]/35 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#7A3E2D]/15 pb-3">
          <div>
            <h3 className="font-headline text-base font-bold text-[#4C0816]">
              Session Distribution Across Studio Modes
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-[#4C0816] bg-[#FFF8F4] px-3 py-1 rounded-full border border-[#7A3E2D]/20">
            Total: {totalDistSessions} sessions
          </span>
        </div>

        <div className="space-y-3.5">
          {optionKeys.map((key) => {
            const meta = OPTION_META[key];
            const opt = optionsMap?.[key];
            const count = opt?.sessions ?? 0;
            const sharePct =
              totalDistSessions > 0
                ? Math.round((count / totalDistSessions) * 100)
                : 0;
            const widthPct =
              totalDistSessions > 0
                ? Math.max(4, Math.round((count / maxOptionSessions) * 100))
                : 0;

            return (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#1D1B19]">
                    <span className="material-symbols-outlined text-[16px] text-[#7A3E2D]">
                      {meta.icon}
                    </span>
                    <span>{meta.title}</span>
                  </div>
                  <div className="font-mono text-xs font-bold text-[#4C0816] tabular-nums">
                    {count} sessions ({sharePct}%)
                  </div>
                </div>
                <div className="w-full h-3.5 rounded-full bg-[#F3EDE9] overflow-hidden border border-[#7A3E2D]/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
                    style={{ width: `${count > 0 ? widthPct : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
