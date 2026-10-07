"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Flame,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  ArrowRight,
  Sparkles,
  X,
  FileText,
  Printer,
  ChevronRight,
  Info,
  Check,
  MessageSquareWarning,
  LogOut,
} from "lucide-react";
import { KitchenTask } from "../types";
import { initialKitchenTasks } from "../mockKitchenTasks";

export default function KitchenBoardView() {
  const [tasks, setTasks] = useState<KitchenTask[]>(initialKitchenTasks);
  const [selectedTask, setSelectedTask] = useState<KitchenTask | null>(null);
  const [isGd34ModalOpen, setIsGd34ModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [slipTask, setSlipTask] = useState<KitchenTask | null>(null);
  const [issueDescription, setIssueDescription] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentTimeStr, setCurrentTimeStr] = useState("14:30:00");

  // Real-time clock in header
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Real-time Countdown Timer for cakes in oven
  useEffect(() => {
    const timerInterval = setInterval(() => {
      setTasks((prevTasks) =>
        prevTasks.map((t) => {
          if (t.status === "IN_OVEN" && t.ovenRemainingSeconds > 0) {
            return {
              ...t,
              ovenRemainingSeconds: Math.max(0, t.ovenRemainingSeconds - 1),
            };
          }
          return t;
        })
      );
    }, 1000);

    return () => clearInterval(timerInterval);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 4500);
  };

  const formatSeconds = (sec: number) => {
    if (sec <= 0) return "00:00 ✓ Done";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Step 1: Start Baking (Move to In Oven)
  const handleStartBaking = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const nowStr = new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });
          showToast(
            `Order ${t.orderCode} loaded into Oven Deck 1. Customer Live Tracking (GD-20) updated to 'Baking in Oven'.`
          );
          return {
            ...t,
            status: "IN_OVEN",
            ovenStartTime: `${nowStr} Today`,
            ovenChamber: "Deck 1 — Chamber 165°C Active",
            ovenRemainingSeconds: t.ovenTotalSeconds,
          };
        }
        return t;
      })
    );
  };

  // Step 2: Finish Baking (Move to Ready for Decor)
  const handleFinishBaking = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const nowStr = new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          });
          showToast(
            `Order ${t.orderCode} baked to perfection! Dispatched to Decorator Workbench (GD-35).`
          );
          return {
            ...t,
            status: "READY_FOR_DECOR",
            cooledTime: `${nowStr} Cooled`,
            ovenRemainingSeconds: 0,
          };
        }
        return t;
      })
    );
  };

  const handleOpenInspect = (task: KitchenTask) => {
    setSelectedTask(task);
    setIsGd34ModalOpen(true);
  };

  const handleViewSlip = (task: KitchenTask) => {
    setSlipTask(task);
    setIsSlipModalOpen(true);
  };

  const handleSubmitIssue = () => {
    if (!issueDescription.trim()) return;
    showToast(`High-priority issue dispatched to Front Desk Sales: "${issueDescription}"`);
    setIssueDescription("");
    setIsReportModalOpen(false);
  };

  // Filter columns
  const waitingTasks = tasks.filter((t) => t.status === "WAITING");
  const inOvenTasks = tasks.filter((t) => t.status === "IN_OVEN");
  const readyTasks = tasks.filter((t) => t.status === "READY_FOR_DECOR");

  return (
    <div className="w-full flex-1 flex flex-col gap-6">
      {/* 0. Top Atelier Station Context Banner */}
      <div className="w-full bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#7A3E2D]/20 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        {/* Left: Station branding */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-widest text-[#71594D] uppercase">
              KITCHEN WORKSHOP • OVEN PRODUCTION (NV-BEP)
            </span>
          </div>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#280006]">
            Da Nang Atelier Central — Pastry Kitchen Bay 1
          </h1>
          <div className="inline-flex items-center gap-2 mt-0.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs text-[#71594D] font-semibold">
              Station K-01 • Pastry Oven Deck 1-4 • 439 Phan Chau Trinh, Da Nang
            </span>
          </div>
        </div>

        {/* Center: Live metrics pills */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#FFF8F4] px-4 py-2 rounded-xl flex items-center gap-2 border border-[#7A3E2D]/20 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-[#4C0816] animate-pulse"></span>
            <span className="text-xs font-bold text-[#1D1B19]">
              Morning Shift (07:00 – 15:00)
            </span>
          </div>
          <div className="bg-[#FFF8F4] px-4 py-2 rounded-xl flex items-center gap-2.5 text-xs font-semibold border border-[#7A3E2D]/20 shadow-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#4C0816]">
              <span className="h-2 w-2 rounded-full bg-[#4C0816]"></span>
              {waitingTasks.length} Waiting
            </span>
            <span className="text-gray-300">•</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#B45309]">
              <span className="h-2 w-2 rounded-full bg-[#B45309]"></span>
              {inOvenTasks.length} In Oven
            </span>
            <span className="text-gray-300">•</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#2D6A4F]">
              <span className="h-2 w-2 rounded-full bg-[#2D6A4F]"></span>
              {readyTasks.length} Ready for Decor
            </span>
          </div>
        </div>

        {/* Right: Authenticated Baker Profile & Quick Actions */}
        <div className="flex items-center flex-wrap gap-2.5">
          <div className="bg-[#FFF8F4] rounded-2xl px-3.5 py-1.5 flex items-center gap-3 border border-[#7A3E2D]/20 shadow-xs">
            <div className="w-9 h-9 rounded-full bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
              TT
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-sm font-bold text-[#1D1B19]">Ta Quoc Thong</span>
              <span className="text-[11px] font-semibold text-[#71594D]">
                Head Baker [NV-BEP] • ID #BEP-01
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-[#BA1A1A] font-bold text-xs flex items-center gap-1.5 border border-red-200 transition-all active:scale-95"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Issue to Sales</span>
          </button>
        </div>
      </div>

      {/* Toast Notification Bar */}
      {toastMessage && (
        <div className="w-full bg-[#2D6A4F] text-white p-3.5 rounded-xl shadow-md flex items-center justify-between text-sm animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 rounded hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN 3-COLUMN TOUCH KANBAN WORKSTATION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
        {/* ========================================================= */}
        {/* COLUMN 1: TO BAKE (WAITING)                               */}
        {/* ========================================================= */}
        <section className="bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-xs border-2 border-[#7A3E2D]/20 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 bg-[#F3EDE9] rounded-xl p-3 border border-[#7A3E2D]/15">
            <div className="flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#4C0816]" />
              <h2 className="font-serif font-bold text-base text-[#4C0816]">
                1. To Bake (Waiting)
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#71594D] font-semibold">Total:</span>
              <span className="w-7 h-7 rounded-full bg-[#4C0816] text-white font-bold text-xs flex items-center justify-center shadow-xs tabular-nums">
                {waitingTasks.length}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {waitingTasks.map((task) => (
              <article
                key={task.id}
                className="bg-white rounded-xl shadow-sm border border-[#7A3E2D]/25 relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3 transition-all hover:shadow-md"
              >
                {/* Top ribbon */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#4C0816]"></div>

                {/* Card header */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenInspect(task)}
                    className="bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006] text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                    title="Click code to inspect cake specs -> GD-34"
                  >
                    <span>{task.orderCode}</span>
                    <Eye className="w-3.5 h-3.5 opacity-80" />
                  </button>
                  <div className="bg-red-50 text-[#BA1A1A] border border-red-200 px-2.5 py-1 rounded-lg text-right">
                    <span className="block text-[10px] font-bold uppercase tracking-wider leading-none">
                      TARGET HANDOVER
                    </span>
                    <span className="text-xs font-bold tabular-nums">
                      {task.targetHandover}
                    </span>
                  </div>
                </div>

                {/* Cake & customer info */}
                <div>
                  <p className="text-xs font-semibold text-[#71594D]">
                    {task.customerName} ({task.customerPhone})
                  </p>
                  <h3 className="font-serif text-base font-bold text-[#280006] mt-0.5">
                    {task.cakeTitle}
                  </h3>
                </div>

                {/* Formula & pan specs box */}
                <div className="bg-[#FFF8F4] rounded-xl p-3 border border-[#7A3E2D]/20 space-y-1.5 text-xs text-[#1D1B19]">
                  <p className="font-bold text-[#71594D] uppercase text-[10px] tracking-wider">
                    SPONGE & PAN SPECIFICATIONS:
                  </p>
                  {task.tiers.map((tier) => (
                    <div key={tier.tierNumber} className="leading-snug">
                      • Tier {tier.tierNumber}:{" "}
                      <strong>{tier.panDiameterCm}cm</strong> — {tier.flavor} (
                      {tier.layersCount} layers)
                    </div>
                  ))}
                  {task.customerNote && (
                    <div className="bg-white p-2 rounded-lg border border-[#7A3E2D]/15 text-[11px] text-[#4C0816] font-semibold mt-2 flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#C9A45C] shrink-0 mt-0.5" />
                      <span>Customer Note: {task.customerNote}</span>
                    </div>
                  )}
                </div>

                {/* Action buttons (min 54px touch targets) */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleStartBaking(task.id)}
                    className="min-h-[54px] flex-1 bg-[#4C0816] hover:bg-[#280006] text-white rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                  >
                    <Flame className="w-4 h-4 text-[#FFDEA4]" />
                    <span>Start Baking (Put in Oven) ➔</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInspect(task)}
                    className="min-h-[54px] px-3 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] rounded-xl font-bold text-xs flex items-center justify-center gap-1 border border-[#7A3E2D]/20"
                    title="Inspect Specs (GD-34)"
                  >
                    <Eye className="w-4 h-4" />
                    <span className="hidden sm:inline">GD-34</span>
                  </button>
                </div>
              </article>
            ))}

            {waitingTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-[#7A3E2D]/30">
                No orders waiting for oven. All sponges are baking or completed!
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* COLUMN 2: IN THE OVEN (BAKING)                            */}
        {/* ========================================================= */}
        <section className="bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-sm border-2 border-amber-300 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 bg-amber-50 rounded-xl p-3 border border-amber-200">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-amber-700 animate-pulse" />
              <h2 className="font-serif font-bold text-base text-amber-900">
                2. In The Oven (Baking)
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#71594D] font-semibold">Active:</span>
              <span className="w-7 h-7 rounded-full bg-amber-400 text-amber-950 font-bold text-xs flex items-center justify-center shadow-xs tabular-nums">
                {inOvenTasks.length}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {inOvenTasks.map((task) => {
              const progressPct = Math.min(
                100,
                ((task.ovenTotalSeconds - task.ovenRemainingSeconds) /
                  task.ovenTotalSeconds) *
                  100
              );
              const isAlmostDone = task.ovenRemainingSeconds < 120;

              return (
                <article
                  key={task.id}
                  className="bg-white rounded-xl shadow-md border-2 border-amber-300 relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleOpenInspect(task)}
                      className="bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006] text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1"
                    >
                      <span>{task.orderCode}</span>
                      <Eye className="w-3.5 h-3.5 opacity-80" />
                    </button>
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-300 text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
                      Baking Active (Live Tracking Updated)
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif text-base font-bold text-[#280006]">
                      {task.cakeTitle}
                    </h3>
                    <p className="text-xs font-semibold text-[#71594D] mt-0.5">
                      {task.tiers.map((t) => `${t.panDiameterCm}cm`).join(" + ")} •{" "}
                      {task.ovenChamber || "Deck 1 — Chamber 165°C Active"}
                    </p>
                  </div>

                  {/* Real-time countdown box */}
                  <div className="bg-[#FFF8F4] rounded-xl p-3.5 border border-[#7A3E2D]/20 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#71594D]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-700" />
                        <span>
                          Started baking at:{" "}
                          <strong className="text-[#1D1B19]">
                            {task.ovenStartTime || "10:15 AM Today"}
                          </strong>
                        </span>
                      </div>
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                        Active Chamber
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#71594D]">
                        Time Remaining:
                      </span>
                      <span
                        className={`font-mono text-xl font-bold tabular-nums ${
                          isAlmostDone ? "text-red-600 animate-pulse" : "text-[#4C0816]"
                        }`}
                      >
                        {formatSeconds(task.ovenRemainingSeconds)}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-1000 rounded-full ${
                          isAlmostDone ? "bg-red-500" : "bg-amber-400"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Action button (min 54px touch target) */}
                  <button
                    type="button"
                    onClick={() => handleFinishBaking(task.id)}
                    className="min-h-[54px] w-full bg-[#FFDEA4] hover:bg-[#ffd180] text-[#280006] rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 border border-amber-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                    <span>Baking Done → Move to Cool Down & Hand to Decor ➔</span>
                  </button>
                </article>
              );
            })}

            {inOvenTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-amber-300">
                All oven chambers are idle. Select an order from Column 1 to start baking!
              </div>
            )}
          </div>

          <div className="bg-white/80 rounded-xl p-3 border border-[#7A3E2D]/15 flex items-center gap-2 text-xs text-[#71594D]">
            <Info className="w-4 h-4 text-[#C9A45C] shrink-0" />
            <span>
              Tapping <strong>'Baking Done'</strong> marks sponge completed and instantly routes cake to Decorator Workbench (GD-35).
            </span>
          </div>
        </section>

        {/* ========================================================= */}
        {/* COLUMN 3: SPONGE READY (DECOR)                            */}
        {/* ========================================================= */}
        <section className="bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-xs border-2 border-emerald-200 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 bg-emerald-50 rounded-xl p-3 border border-emerald-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <h2 className="font-serif font-bold text-base text-emerald-950">
                3. Sponge Ready (Decor)
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#71594D] font-semibold">Passed:</span>
              <span className="w-7 h-7 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shadow-xs tabular-nums">
                {readyTasks.length}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {readyTasks.map((task) => (
              <article
                key={task.id}
                className="bg-white rounded-xl shadow-sm border border-emerald-300 relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500"></div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenInspect(task)}
                    className="bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006] text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1"
                  >
                    <span>{task.orderCode}</span>
                    <Eye className="w-3.5 h-3.5 opacity-80" />
                  </button>
                  <span className="bg-[#FFF8F4] text-[#71594D] border border-[#7A3E2D]/20 px-2.5 py-1 rounded-md text-xs font-bold tabular-nums">
                    {task.cooledTime || "10:15 AM Cooled"}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-base font-bold text-[#280006]">
                    {task.cakeTitle}
                  </h3>
                  <p className="text-xs text-[#71594D] mt-0.5">
                    {task.tiers.map((t) => `${t.panDiameterCm}cm (${t.flavor})`).join(" + ")}
                  </p>
                </div>

                {/* Handover badge */}
                <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-2.5 rounded-lg text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>✓ Handed to Decor Board (GD-35) • Ready for Frosting</span>
                </div>

                {/* Action button: View handoff slip */}
                <button
                  type="button"
                  onClick={() => handleViewSlip(task)}
                  className="min-h-[44px] w-full bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>View Decor Handoff Slip</span>
                </button>
              </article>
            ))}

            {readyTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-emerald-200">
                No baked sponges completed yet.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ========================================================= */}
      {/* MODAL: GD-34 (SPONGE SPECIFICATION & INSPECTION)          */}
      {/* ========================================================= */}
      {isGd34ModalOpen && selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-[#7A3E2D]/30 flex flex-col gap-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 bg-[#F3EDE9] rounded-xl p-3.5 border border-[#7A3E2D]/20">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#71594D]">
                  KITCHEN INSPECTION SCREEN • GD-34
                </span>
                <h3 className="font-serif text-lg font-bold text-[#280006]">
                  Order Specs: {selectedTask.orderCode}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsGd34ModalOpen(false)}
                className="w-9 h-9 rounded-full bg-white hover:bg-gray-100 text-[#71594D] flex items-center justify-center border border-gray-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Details Box */}
            <div className="bg-[#FFF8F4] rounded-xl p-4 border border-[#7A3E2D]/20 space-y-3">
              <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider block">
                Customer & Handover Details:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#71594D]">Customer Name:</span>
                  <div className="font-bold text-sm text-[#1D1B19]">
                    {selectedTask.customerName}
                  </div>
                </div>
                <div>
                  <span className="text-[#71594D]">Contact Phone:</span>
                  <div className="font-bold text-sm text-[#4C0816] font-mono">
                    {selectedTask.customerPhone}
                  </div>
                </div>
                <div>
                  <span className="text-[#71594D]">Atelier Delivery Slot:</span>
                  <div className="font-bold text-xs text-[#4C0816]">
                    {selectedTask.targetHandover}
                  </div>
                </div>
                <div>
                  <span className="text-[#71594D]">Payment Status:</span>
                  <div className="font-bold text-xs text-[#2D6A4F]">
                    VietQR Payment Verified (100% Settled)
                  </div>
                </div>
              </div>
            </div>

            {/* Sponge formula breakdown */}
            <div className="bg-[#F3EDE9] rounded-xl p-4 border border-[#7A3E2D]/20 space-y-3">
              <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                Sponge Structure Formula by Tier:
              </span>
              <div className="space-y-2.5">
                {selectedTask.tiers.map((t) => (
                  <div
                    key={t.tierNumber}
                    className="bg-white p-3 rounded-lg border border-[#7A3E2D]/15 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-[#4C0816]">
                      <span>
                        TIER {t.tierNumber}: {t.panDiameterCm}CM PAN ({t.panGeometry})
                      </span>
                      <span>{t.layersCount} layers</span>
                    </div>
                    <div className="text-[#1D1B19]">
                      Flavor Profile: <strong>{t.flavor}</strong>
                    </div>
                    <div className="text-[11px] text-[#71594D] italic">
                      {t.formulaNote}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Front Desk Instruction */}
            {selectedTask.frontDeskNote && (
              <div className="bg-red-50 p-3.5 rounded-xl border border-red-200 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#BA1A1A] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#BA1A1A]">
                    Atelier Front Desk Note to Kitchen Staff:
                  </span>
                  <p className="text-[#1D1B19] mt-0.5">{selectedTask.frontDeskNote}</p>
                </div>
              </div>
            )}

            {/* Direct Link to full GD-34 screen */}
            <div className="bg-white p-3 rounded-xl border border-[#7A3E2D]/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#71594D]">
                Open full GD-34 specifications screen to print Pan Collar Slip:
              </span>
              <Link
                href={`/kitchen/sponge/${selectedTask.orderCode.replace("#", "")}`}
                className="px-4 py-2 bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
              >
                <span>Open GD-34 Screen</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Modal actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setIsGd34ModalOpen(false)}
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#1D1B19] font-bold text-xs rounded-xl transition-colors"
              >
                Close Inspection View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: REPORT ISSUE TO SALES DESK                         */}
      {/* ========================================================= */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-200 flex flex-col gap-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-[#BA1A1A]">
              <MessageSquareWarning className="w-6 h-6 shrink-0" />
              <h3 className="font-serif text-lg font-bold text-[#BA1A1A]">
                Report Issue to Sales Desk
              </h3>
            </div>
            <p className="text-xs text-[#71594D]">
              This notification will broadcast an audible ping and high-priority red alert banner to the Front Desk Cashier (GD-24) for immediate handling.
            </p>

            <div className="flex flex-wrap gap-2 text-xs">
              {[
                "Oven Deck 1 heat anomaly",
                "Out of Dark Chocolate Chiffon mix",
                "Sponge surface cracked after bake",
                "Request 15-minute time extension",
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setIssueDescription(quick)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/20 text-[11px] font-semibold text-[#4C0816] transition-colors"
                >
                  {quick}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Describe the issue in detail..."
              className="w-full p-3 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            ></textarea>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitIssue}
                className="px-5 py-2 bg-[#BA1A1A] hover:bg-red-800 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Dispatch Alert ➔
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: DECOR HANDOFF SLIP                                 */}
      {/* ========================================================= */}
      {isSlipModalOpen && slipTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#7A3E2D]/30 flex flex-col gap-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2D6A4F]" />
                <h3 className="font-serif text-base font-bold text-[#280006]">
                  Decor Handoff Slip (GD-35 Transfer)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 text-xs space-y-2">
              <div className="flex justify-between font-mono font-bold text-sm text-[#4C0816]">
                <span>ORDER CODE: {slipTask.orderCode}</span>
                <span>COOLED AT: {slipTask.cooledTime}</span>
              </div>
              <div>Cake Title: <strong>{slipTask.cakeTitle}</strong></div>
              <div>Client: {slipTask.customerName} ({slipTask.customerPhone})</div>
              <div className="border-t border-dashed border-[#7A3E2D]/20 pt-2">
                Handoff Specifications:
                {slipTask.tiers.map((t) => (
                  <div key={t.tierNumber}>
                    • Tier {t.tierNumber}: {t.panDiameterCm}cm — {t.flavor} ({t.layersCount} layers)
                  </div>
                ))}
              </div>
              <div className="bg-emerald-50 text-emerald-800 p-2 rounded border border-emerald-200 font-semibold mt-2">
                Status: Acknowledged by Decorator Bay 2. Ready for frosting staging.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#7A3E2D]/20"
              >
                <Printer className="w-4 h-4" />
                <span>Print Handoff Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="px-4 py-2 bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-xs rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
