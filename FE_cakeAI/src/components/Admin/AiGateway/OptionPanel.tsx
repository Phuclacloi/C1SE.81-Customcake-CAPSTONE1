"use client";

import React, { useState, useEffect, useCallback } from "react";
import apiClient from "@/utils/apiClient";
import {
  StudioOptionKey,
  StudioOptionMetrics,
  StudioOverviewSummary,
  StudioSessionItem,
} from "./types";

interface OptionPanelProps {
  readonly option: StudioOptionKey;
  readonly optionStats?: StudioOptionMetrics;
  readonly summary?: StudioOverviewSummary;
  readonly onOptionUpdated: () => Promise<void> | void;
  readonly onShowToast: (msg: string) => void;
}

interface PipelineStage {
  step: string;
  title: string;
  detail: string;
  icon: string;
}

const OPTION_DETAILS: Record<
  StudioOptionKey,
  {
    heading: string;
    defaultMaintenance: string;
    icon: string;
  }
> = {
  form: {
    heading: "Option 1: Form Specs Studio",
    defaultMaintenance:
      "Form-based cake studio is temporarily paused for maintenance.",
    icon: "tune",
  },
  voice: {
    heading: "Option 2: Voice & Prompt Studio",
    defaultMaintenance:
      "Voice & Prompt studio is temporarily unavailable. Please try Form Specs or 2D Canvas.",
    icon: "mic",
  },
  sketch: {
    heading: "Option 3: 2D Canvas Sketch Studio",
    defaultMaintenance:
      "2D Canvas Sketch studio is temporarily paused for maintenance.",
    icon: "palette",
  },
};

function getPipelineStages(
  option: StudioOptionKey,
  summary?: StudioOverviewSummary
): PipelineStage[] {
  const llm = summary?.llm_model || "Configured Primary LLM";
  const img = summary?.image_model || "Configured Image Model";

  if (option === "form") {
    return [
      {
        step: "01",
        title: "Structured Atelier Inputs",
        detail: "Occasion, tier count, diameter, sponge & frosting palette",
        icon: "tune",
      },
      {
        step: "02",
        title: "OKF Policy Gate & Physics RQ3",
        detail: "Confectionery scope check + structural tier stability rules",
        icon: "shield",
      },
      {
        step: "03",
        title: "Concept Image Synthesis",
        detail: `2D visual rendering via ${img}`,
        icon: "image",
      },
      {
        step: "04",
        title: "Blueprint & Pricing Ledger",
        detail: "Persisted to design_blueprints & itemized price breakdown",
        icon: "receipt_long",
      },
    ];
  }

  if (option === "voice") {
    return [
      {
        step: "01",
        title: "PhoWhisper STT Transcription",
        detail: "Vietnamese/English audio converted to prompt text on Port 8001",
        icon: "record_voice_over",
      },
      {
        step: "02",
        title: "OKF Scope Gate & NLP Extraction",
        detail: `Structured spec parsing via ${llm}`,
        icon: "psychology",
      },
      {
        step: "03",
        title: "Physics RQ3 Validation",
        detail: "Tier diameter ratio & topping weight feasibility check",
        icon: "architecture",
      },
      {
        step: "04",
        title: "Concept Image Synthesis",
        detail: `Photorealistic cake draft via ${img}`,
        icon: "image",
      },
    ];
  }

  return [
    {
      step: "01",
      title: "2D Canvas Capture",
      detail: "Konva vector JSONB + PNG silhouette snapshot",
      icon: "draw",
    },
    {
      step: "02",
      title: "Sketch Recognizability + RAG",
      detail: "Sketch clarity check + CLIP visual reference grounding",
      icon: "saved_search",
    },
    {
      step: "03",
      title: "OKF Policy Gate & Physics RQ3",
      detail: "Bakery policy filter & structural tier proportions",
      icon: "shield",
    },
    {
      step: "04",
      title: "Concept Image Synthesis",
      detail: `Sketch-conditioned 2D render via ${img}`,
      icon: "image",
    },
  ];
}

export default function OptionPanel({
  option,
  optionStats,
  summary,
  onOptionUpdated,
  onShowToast,
}: OptionPanelProps) {
  const meta = OPTION_DETAILS[option];
  const pipelineStages = getPipelineStages(option, summary);

  const [enabled, setEnabled] = useState<boolean>(optionStats?.enabled ?? true);
  const [dailyLimit, setDailyLimit] = useState<number>(
    optionStats?.daily_limit ?? (option === "form" ? 200 : 100)
  );
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>(
    optionStats?.maintenance_message ?? ""
  );
  const [saving, setSaving] = useState<boolean>(false);

  const [sessions, setSessions] = useState<StudioSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState<boolean>(true);

  // Sync local control state when switching tabs or refreshing overview
  useEffect(() => {
    if (optionStats) {
      setEnabled(Boolean(optionStats.enabled));
      setDailyLimit(Number(optionStats.daily_limit ?? 100));
      setMaintenanceMessage(optionStats.maintenance_message || "");
    }
  }, [option, optionStats]);

  const fetchSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res: any = await apiClient.get(
        `/admin/ai-studio/sessions?mode=${option}&limit=30`
      );
      const data = res?.data || res;
      setSessions(Array.isArray(data?.sessions) ? data.sessions : []);
    } catch (err: any) {
      onShowToast(err?.message || "Failed to load recent studio sessions.");
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }, [option, onShowToast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.put("/admin/ai-studio/options", {
        [option]: {
          enabled,
          daily_limit: Math.max(0, Number(dailyLimit) || 0),
          maintenance_message: maintenanceMessage.trim(),
        },
      });
      await onOptionUpdated();
      onShowToast(`Saved ${meta.heading} settings to PostgreSQL.`);
    } catch (err: any) {
      onShowToast(err?.message || "Could not update studio option settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Controls Card */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-[#7A3E2D]/40 p-5 shadow-sm flex flex-col gap-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#7A3E2D]/15 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">
                {meta.icon}
              </span>
            </div>
            <div>
              <h2 className="font-headline text-lg font-bold text-[#4C0816]">
                {meta.heading}
              </h2>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
              enabled
                ? "bg-[#D8F3DC]/70 border-[#2D6A4F]/40 text-[#1B4332]"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            <span
              className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                enabled ? "bg-[#2D6A4F] justify-end" : "bg-red-400 justify-start"
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white shadow-sm" />
            </span>
            <span>{enabled ? "Enabled for Customers" : "Disabled (Locked)"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
          <div className="md:col-span-4 flex flex-col gap-1">
            <label
              htmlFor={`daily-limit-${option}`}
              className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]"
            >
              Daily Session Limit (UTC+7)
            </label>
            <input
              id={`daily-limit-${option}`}
              type="number"
              min={0}
              step={1}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] font-mono font-bold text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
            />
            <span className="text-[11px] text-[#71594D]">
              Used today: {optionStats?.today_sessions ?? 0} • Remaining:{" "}
              {optionStats?.remaining_today ?? Math.max(0, dailyLimit - (optionStats?.today_sessions ?? 0))}
            </span>
          </div>

          <div className="md:col-span-8 flex flex-col gap-1">
            <label
              htmlFor={`maint-msg-${option}`}
              className="font-bold text-[#4C0816] uppercase tracking-wider text-[11px]"
            >
              Maintenance / Limit Notice Message
            </label>
            <input
              id={`maint-msg-${option}`}
              type="text"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Daily session limit reached for today. Please explore our signature cake catalog or return tomorrow."
              className="w-full h-10 px-3 rounded-xl border border-[#7A3E2D]/35 bg-[#FFF8F4] text-xs text-[#1D1B19] focus:outline-none focus:border-[#4C0816]"
            />
            <span className="text-[11px] text-[#71594D]">
              Displayed to customers in Custom Studio when this option is disabled or reaches its daily cap.
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#7A3E2D]/15">
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px] text-[#FFDEA4]">
              save
            </span>
            <span>{saving ? "Saving..." : "Save Option Settings"}</span>
          </button>
        </div>
      </form>

      {/* 2. Static Pipeline Stepper */}
      <section className="bg-white rounded-2xl border border-[#7A3E2D]/35 p-5 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-headline text-base font-bold text-[#4C0816]">
            Active Execution Pipeline
          </h3>
          <span className="text-[11px] font-mono text-[#71594D]">
            Port 8001 • {summary?.ai_service_online ? "Online" : "Offline"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {pipelineStages.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/20 p-3.5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#4C0816] text-[#FFDEA4]">
                  Stage {stage.step}
                </span>
                <span className="material-symbols-outlined text-[18px] text-[#7A3E2D]">
                  {stage.icon}
                </span>
              </div>
              <div className="font-bold text-xs text-[#1D1B19]">
                {stage.title}
              </div>
              <p className="text-[11px] text-[#71594D] leading-relaxed">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Option Stats + 4. Top Rejection Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Sessions
            </span>
            <div className="mt-2 font-headline text-2xl font-bold text-[#4C0816] tabular-nums">
              {optionStats?.sessions ?? 0}
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">
              {optionStats?.today_sessions ?? 0} created today
            </span>
          </div>

          <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Blocked / Rejected
            </span>
            <div className="mt-2 font-headline text-2xl font-bold text-[#7A3E2D] tabular-nums">
              {optionStats?.rejections ?? 0}
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">
              {(optionStats?.rejection_rate ?? 0).toFixed(1)}% rate •{" "}
              {optionStats?.errors ?? 0} errors
            </span>
          </div>

          <div className="bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
              Orders &amp; Paid
            </span>
            <div className="mt-2 font-headline text-2xl font-bold text-[#2D6A4F] tabular-nums">
              {optionStats?.orders_created ?? 0}
            </div>
            <span className="text-[11px] text-[#71594D] mt-1">
              {optionStats?.orders_paid ?? 0} paid •{" "}
              {(optionStats?.conversion_rate ?? 0).toFixed(1)}% conv.
            </span>
          </div>
        </div>

        <section className="lg:col-span-5 bg-white rounded-xl border border-[#7A3E2D]/35 p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-2">
            <h3 className="font-headline text-sm font-bold text-[#4C0816]">
              Top Rejection Reasons
            </h3>
            <span className="material-symbols-outlined text-[18px] text-[#7A3E2D]">
              gpp_maybe
            </span>
          </div>

          {!optionStats?.top_rejections ||
          optionStats.top_rejections.length === 0 ? (
            <p className="text-xs text-[#71594D] italic py-2">
              No rejections recorded in this window.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {optionStats.top_rejections.map((rej, idx) => (
                <li
                  key={`${rej.reason}-${idx}`}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] border border-[#7A3E2D]/15"
                >
                  <span className="text-[#1D1B19] font-medium truncate">
                    {rej.reason}
                  </span>
                  <span className="font-mono font-bold text-[#4C0816] shrink-0">
                    {rej.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* 5. Recent Sessions Table */}
      <section className="bg-white rounded-2xl border border-[#7A3E2D]/40 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#7A3E2D]/15">
          <div>
            <h3 className="font-headline text-base font-bold text-[#4C0816]">
              Recent Design Sessions ({sessions.length})
            </h3>
            <p className="text-[11px] text-[#71594D]">
              Latest 30 sessions recorded for {meta.heading}
            </p>
          </div>

          <button
            type="button"
            onClick={fetchSessions}
            className="h-8 px-3 rounded-lg bg-[#F3EDE9] hover:bg-[#EDCDBE] text-[#4C0816] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]">
              refresh
            </span>
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="bg-[#F3EDE9] text-[#7A3E2D] font-bold text-[11px] uppercase tracking-wider h-10 border-b border-[#7A3E2D]/20">
                <th className="px-4 py-2">Concept</th>
                <th className="px-4 py-2">Prompt / Transcript</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Cake Specs</th>
                <th className="px-4 py-2">Order Status</th>
                <th className="px-4 py-2 text-right">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7A3E2D]/15 text-xs">
              {loadingSessions ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[#71594D]"
                  >
                    Loading studio sessions...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[#71594D] italic"
                  >
                    No sessions recorded yet for this option.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => {
                  const snippet = s.voice_stt || s.prompt_text || "—";
                  return (
                    <tr
                      key={s.session_id}
                      className="hover:bg-[#FFF8F4]/70 transition-colors"
                    >
                      <td className="px-4 py-2.5 align-middle">
                        {s.concept_img_url ? (
                          <img
                            src={s.concept_img_url}
                            alt="Concept draft"
                            onError={(e) => {
                              const imgEl = e.currentTarget;
                              if (
                                !imgEl.dataset.fallbackApplied &&
                                imgEl.src !== "/images/cakes/vanilla_bean_fresh_cream.jpg"
                              ) {
                                imgEl.dataset.fallbackApplied = "1";
                                imgEl.src = "/images/cakes/vanilla_bean_fresh_cream.jpg";
                              }
                            }}
                            className="w-12 h-12 rounded-lg object-cover border border-[#7A3E2D]/20 bg-[#F3EDE9]"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-[#F3EDE9] border border-[#7A3E2D]/15 flex items-center justify-center text-[#71594D]">
                            <span className="material-symbols-outlined text-[18px]">
                              cake
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 align-middle max-w-[260px]">
                        <p
                          className="text-[#1D1B19] font-medium line-clamp-2"
                          title={snippet}
                        >
                          {snippet}
                        </p>
                        {s.voice_stt && (
                          <span className="inline-block mt-0.5 text-[10px] font-bold text-[#7A3E2D] uppercase">
                            Voice STT
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 align-middle font-semibold text-[#1D1B19]">
                        {s.customer_name || "Guest Customer"}
                      </td>
                      <td className="px-4 py-2.5 align-middle text-[11px] text-[#544243]">
                        <div>
                          {s.diameter_cm ? `${s.diameter_cm}cm` : "—"} •{" "}
                          {s.tiers ? `${s.tiers} Tier(s)` : "—"}
                        </div>
                        <div className="text-[#71594D] truncate max-w-[180px]">
                          {s.frosting_color || "Standard Cream"}
                          {s.sponge_flavor ? ` • ${s.sponge_flavor}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 align-middle whitespace-nowrap">
                        {s.order_code ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono font-bold text-[11px] text-[#4C0816]">
                              {s.order_code}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F3EDE9] text-[#4C0816]">
                                {s.order_status || "CREATED"}
                              </span>
                              {s.paid && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D8F3DC] text-[#2D6A4F]">
                                  PAID
                                </span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#71594D] italic">
                            Draft Only
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 align-middle text-right font-mono text-[11px] text-[#544243] whitespace-nowrap">
                        {s.created_at
                          ? new Date(s.created_at).toLocaleString("en-GB", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
