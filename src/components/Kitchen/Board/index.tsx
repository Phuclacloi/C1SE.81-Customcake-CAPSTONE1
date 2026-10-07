"use client";

import React, { useState, useEffect, useRef } from "react";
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
  GripVertical,
  ArrowRightLeft,
  ArrowDown,
  HelpCircle,
} from "lucide-react";
import { KitchenTask, KitchenTaskStatus } from "../types";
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

  // Pointer / Mouse Drag and Drop State
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    task: KitchenTask | null;
    currentX: number;
    currentY: number;
    overColumn: KitchenTaskStatus | null;
  } | null>(null);

  // Modal State for Confirmation (Yes / No)
  const [pendingTransition, setPendingTransition] = useState<{
    task: KitchenTask;
    sourceStatus: KitchenTaskStatus;
    targetStatus: KitchenTaskStatus;
  } | null>(null);

  // Real-time clock in control bar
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

  const getStatusMeta = (status: KitchenTaskStatus) => {
    switch (status) {
      case "WAITING":
        return {
          label: "1. To Bake (Waiting)",
          shortName: "To Bake",
          badgeBg: "bg-[#4C0816] text-[#FFDEA4]",
          borderColor: "border-[#4C0816]",
          icon: Layers,
        };
      case "IN_OVEN":
        return {
          label: "2. In The Oven (Baking)",
          shortName: "In Oven",
          badgeBg: "bg-amber-100 text-amber-900 border border-amber-300",
          borderColor: "border-amber-400",
          icon: Flame,
        };
      case "READY_FOR_DECOR":
        return {
          label: "3. Sponge Ready (Decor)",
          shortName: "Ready for Decor",
          badgeBg: "bg-emerald-100 text-emerald-900 border border-emerald-300",
          borderColor: "border-emerald-500",
          icon: CheckCircle2,
        };
    }
  };

  // -------------------------------------------------------------
  // Universal Pointer Drag Handler (Works 100% on Mouse & Touch)
  // -------------------------------------------------------------
  const handleStartCardPointerDrag = (e: React.PointerEvent, task: KitchenTask) => {
    // If user clicked inside an interactive button or link, do not drag
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest("button, a, input, textarea")) {
      return;
    }

    // Only respond to primary mouse button (left click)
    if (e.button !== 0) return;

    const startX = e.clientX;
    const startY = e.clientY;
    let hasExceededThreshold = false;

    const onPointerMove = (moveEvt: PointerEvent) => {
      const dx = moveEvt.clientX - startX;
      const dy = moveEvt.clientY - startY;

      if (!hasExceededThreshold && Math.hypot(dx, dy) < 6) {
        return;
      }

      hasExceededThreshold = true;
      document.body.style.userSelect = "none";
      document.body.style.cursor = "grabbing";

      // Detect which column is under the cursor
      const elemUnder = document.elementFromPoint(moveEvt.clientX, moveEvt.clientY);
      const columnEl = elemUnder?.closest("[data-kanban-column]") as HTMLElement | null;
      const detectedColumn = (columnEl?.getAttribute("data-kanban-column") as KitchenTaskStatus) || null;

      setDragState({
        isDragging: true,
        task,
        currentX: moveEvt.clientX,
        currentY: moveEvt.clientY,
        overColumn: detectedColumn,
      });
    };

    const onPointerUp = (upEvt: PointerEvent) => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";

      if (hasExceededThreshold) {
        // Find which column the user dropped the card onto
        const elemUnder = document.elementFromPoint(upEvt.clientX, upEvt.clientY);
        const columnEl = elemUnder?.closest("[data-kanban-column]") as HTMLElement | null;
        const targetColumn = columnEl?.getAttribute("data-kanban-column") as KitchenTaskStatus | null;

        setDragState(null);

        // If dropped onto a DIFFERENT column, trigger the confirmation modal!
        if (targetColumn && targetColumn !== task.status) {
          setPendingTransition({
            task,
            sourceStatus: task.status,
            targetStatus: targetColumn,
          });
        }
      } else {
        setDragState(null);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  // -------------------------------------------------------------
  // HTML5 Drag Fallback (Also supported for traditional drag)
  // -------------------------------------------------------------
  const handleHtml5DragStart = (e: React.DragEvent, task: KitchenTask) => {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleHtml5DragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleHtml5Drop = (e: React.DragEvent, targetStatus: KitchenTaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain");
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    if (task.status !== targetStatus) {
      setPendingTransition({
        task,
        sourceStatus: task.status,
        targetStatus,
      });
    }
  };

  // -------------------------------------------------------------
  // Modal Actions: YES (Confirm Move) / NO (Cancel Move)
  // -------------------------------------------------------------
  const handleConfirmYes = () => {
    if (!pendingTransition) return;
    const { task, targetStatus } = pendingTransition;

    const nowStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    if (targetStatus === "IN_OVEN") {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === task.id) {
            return {
              ...t,
              status: "IN_OVEN",
              ovenStartTime: `${nowStr} Today`,
              ovenChamber: t.ovenChamber || "Deck 1 — Chamber 165°C Active",
              ovenRemainingSeconds: t.ovenTotalSeconds,
            };
          }
          return t;
        })
      );
      showToast(
        `✓ Order ${task.orderCode} (${task.cakeTitle}) moved to Oven Deck 1. Baking timer active!`
      );
    } else if (targetStatus === "READY_FOR_DECOR") {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === task.id) {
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
      showToast(
        `✓ Order ${task.orderCode} marked baked! Handed over to Decorator Station (GD-35).`
      );
    } else if (targetStatus === "WAITING") {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === task.id) {
            return {
              ...t,
              status: "WAITING",
              ovenStartTime: undefined,
              ovenRemainingSeconds: t.ovenTotalSeconds,
            };
          }
          return t;
        })
      );
      showToast(`✓ Order ${task.orderCode} returned to '1. To Bake (Waiting)' stage.`);
    }

    setPendingTransition(null);
  };

  const handleCancelNo = () => {
    if (pendingTransition) {
      showToast(
        `Move cancelled. Order ${pendingTransition.task.orderCode} remains in ${getStatusMeta(pendingTransition.sourceStatus).shortName}.`
      );
    }
    setPendingTransition(null);
  };

  // Direct Button Handlers
  const handleStartBaking = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    setPendingTransition({
      task,
      sourceStatus: task.status,
      targetStatus: "IN_OVEN",
    });
  };

  const handleFinishBaking = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    setPendingTransition({
      task,
      sourceStatus: task.status,
      targetStatus: "READY_FOR_DECOR",
    });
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

  const isDraggingAny = !!dragState?.isDragging;
  const draggedTask = dragState?.task;

  return (
    <div className="w-full flex-1 flex flex-col gap-5 select-none relative">
      {/* 0. Streamlined Workstation Control & Metrics Bar */}
      <div className="w-full bg-white rounded-2xl p-3.5 sm:p-4 shadow-xs border border-[#7A3E2D]/20 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Shift & Live Time */}
        <div className="flex items-center gap-2.5">
          <div className="bg-[#FFF8F4] px-3.5 py-1.5 rounded-xl flex items-center gap-2 border border-[#7A3E2D]/20 shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-[#4C0816] animate-pulse"></span>
            <span className="text-xs font-bold text-[#1D1B19]">
              Morning Shift (07:00 – 15:00)
            </span>
            <span className="text-gray-300">•</span>
            <span className="text-xs font-mono font-semibold text-[#71594D] tabular-nums">
              {currentTimeStr}
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-[#71594D] font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
            <span>Deck 1-4 Active</span>
          </div>
        </div>

        {/* Center: Live metrics pills */}
        <div className="flex items-center gap-2.5 text-xs font-semibold bg-[#FFF8F4] px-4 py-1.5 rounded-xl border border-[#7A3E2D]/20 shadow-2xs">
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

        {/* Right: Quick Action */}
        <button
          type="button"
          onClick={() => setIsReportModalOpen(true)}
          className="min-h-[38px] px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-[#BA1A1A] font-bold text-xs flex items-center gap-1.5 border border-red-200 transition-all active:scale-95 shadow-2xs cursor-pointer"
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Report Issue to Sales</span>
        </button>
      </div>

      {/* Interactive Guidance Bar */}
      <div className="w-full bg-[#FFF8F4] px-4 py-2.5 rounded-xl border border-[#7A3E2D]/20 flex flex-wrap items-center justify-between gap-2 text-xs text-[#71594D]">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center font-bold text-xs">
            ⇄
          </div>
          <span className="font-medium">
            <strong>Drag-and-Drop Enabled:</strong> Click & hold any cake card (or its grip handle) to drag across tables. A <strong>&quot;Yes / No&quot;</strong> verification dialog will ask for your confirmation before moving.
          </span>
        </div>
        <span className="font-mono text-[11px] bg-white px-2.5 py-1 rounded-lg border border-[#7A3E2D]/20 text-[#4C0816] font-bold">
          Double-Check Protection (Yes/No)
        </span>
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
            className="p-1 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* MAIN 3-COLUMN TOUCH KANBAN WORKSTATION                    */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
        {/* ========================================================= */}
        {/* COLUMN 1: TO BAKE (WAITING)                               */}
        {/* ========================================================= */}
        <section
          data-kanban-column="WAITING"
          onDragOver={handleHtml5DragOver}
          onDrop={(e) => handleHtml5Drop(e, "WAITING")}
          className={`bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-xs border-2 flex flex-col gap-4 transition-all duration-200 ${
            dragState?.overColumn === "WAITING" && draggedTask?.status !== "WAITING"
              ? "ring-4 ring-[#4C0816]/40 bg-[#FFEFE8] border-dashed border-[#4C0816] scale-[1.01]"
              : "border-[#7A3E2D]/20"
          }`}
        >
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

          {/* Visual Drop Slot Indicator when dragging from other column */}
          {dragState?.isDragging && draggedTask?.status !== "WAITING" && (
            <div
              className={`w-full py-3.5 px-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-bold transition-all duration-200 ${
                dragState.overColumn === "WAITING"
                  ? "border-[#4C0816] bg-[#FFEAE0] text-[#4C0816] scale-[1.02] animate-pulse"
                  : "border-[#7A3E2D]/40 bg-white/70 text-[#71594D]"
              }`}
            >
              <ArrowDown className="w-4 h-4 animate-bounce text-[#4C0816]" />
              <span>Release mouse to return to &apos;To Bake&apos; stage</span>
            </div>
          )}

          <div className="flex flex-col gap-4 min-h-[140px]">
            {waitingTasks.map((task) => {
              const isBeingDragged = dragState?.task?.id === task.id;

              return (
                <article
                  key={task.id}
                  draggable={true}
                  onDragStart={(e) => handleHtml5DragStart(e, task)}
                  onPointerDown={(e) => handleStartCardPointerDrag(e, task)}
                  className={`bg-white rounded-xl relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3 transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                    isBeingDragged
                      ? "opacity-30 scale-[0.97] border-dashed border-2 border-[#4C0816] shadow-none rotate-1"
                      : "border border-[#7A3E2D]/25 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                  }`}
                >
                  {/* Top ribbon */}
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#4C0816]"></div>

                  {/* Card header with tactile Drag Grip */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="text-[#71594D] hover:text-[#4C0816] p-1.5 rounded-lg bg-gray-50 hover:bg-[#F3EDE9] border border-gray-200 transition-colors cursor-grab active:cursor-grabbing"
                        title="Click & drag card across tables"
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenInspect(task);
                        }}
                        className="bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006] text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        title="Click code to inspect cake specs -> GD-34"
                      >
                        <span>{task.orderCode}</span>
                        <Eye className="w-3.5 h-3.5 opacity-80" />
                      </button>
                    </div>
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
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartBaking(task.id);
                      }}
                      className="min-h-[54px] flex-1 bg-[#4C0816] hover:bg-[#280006] text-white rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Flame className="w-4 h-4 text-[#FFDEA4]" />
                      <span>Start Baking (Put in Oven) ➔</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenInspect(task);
                      }}
                      className="min-h-[54px] px-3 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] rounded-xl font-bold text-xs flex items-center justify-center gap-1 border border-[#7A3E2D]/20 cursor-pointer"
                      title="Inspect Specs (GD-34)"
                    >
                      <Eye className="w-4 h-4" />
                      <span className="hidden sm:inline">GD-34</span>
                    </button>
                  </div>
                </article>
              );
            })}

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
        <section
          data-kanban-column="IN_OVEN"
          onDragOver={handleHtml5DragOver}
          onDrop={(e) => handleHtml5Drop(e, "IN_OVEN")}
          className={`bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-sm border-2 flex flex-col gap-4 transition-all duration-200 ${
            dragState?.overColumn === "IN_OVEN" && draggedTask?.status !== "IN_OVEN"
              ? "ring-4 ring-amber-400 bg-amber-50/80 border-dashed border-amber-500 scale-[1.01]"
              : "border-amber-300"
          }`}
        >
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

          {/* Visual Drop Slot Indicator when dragging from other column */}
          {dragState?.isDragging && draggedTask?.status !== "IN_OVEN" && (
            <div
              className={`w-full py-3.5 px-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-bold transition-all duration-200 ${
                dragState.overColumn === "IN_OVEN"
                  ? "border-amber-500 bg-amber-100 text-amber-950 scale-[1.02] animate-pulse"
                  : "border-amber-300 bg-white/70 text-amber-800"
              }`}
            >
              <ArrowDown className="w-4 h-4 animate-bounce text-amber-700" />
              <span>Release mouse to load into Oven Deck 1</span>
            </div>
          )}

          <div className="flex flex-col gap-4 min-h-[140px]">
            {inOvenTasks.map((task) => {
              const isBeingDragged = dragState?.task?.id === task.id;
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
                  draggable={true}
                  onDragStart={(e) => handleHtml5DragStart(e, task)}
                  onPointerDown={(e) => handleStartCardPointerDrag(e, task)}
                  className={`bg-white rounded-xl relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3 transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                    isBeingDragged
                      ? "opacity-30 scale-[0.97] border-dashed border-2 border-amber-500 shadow-none rotate-1"
                      : "border-2 border-amber-300 shadow-md hover:shadow-lg hover:-translate-y-0.5"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="text-[#71594D] hover:text-amber-800 p-1.5 rounded-lg bg-amber-50 border border-amber-200 transition-colors cursor-grab active:cursor-grabbing"
                        title="Click & drag card across tables"
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenInspect(task);
                        }}
                        className="bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006] text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <span>{task.orderCode}</span>
                        <Eye className="w-3.5 h-3.5 opacity-80" />
                      </button>
                    </div>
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFinishBaking(task.id);
                    }}
                    className="min-h-[54px] w-full bg-[#FFDEA4] hover:bg-[#ffd180] text-[#280006] rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 border border-amber-300 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                    <span>Baking Done → Move to Cool Down & Hand to Decor ➔</span>
                  </button>
                </article>
              );
            })}

            {inOvenTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-amber-300">
                All oven chambers are idle. Drag an order from Column 1 to start baking!
              </div>
            )}
          </div>

          <div className="bg-white/80 rounded-xl p-3 border border-[#7A3E2D]/15 flex items-center gap-2 text-xs text-[#71594D]">
            <Info className="w-4 h-4 text-[#C9A45C] shrink-0" />
            <span>
              Drag card to Column 3 or tap <strong>&apos;Baking Done&apos;</strong> to hand over sponge to Decorator Workbench (GD-35).
            </span>
          </div>
        </section>

        {/* ========================================================= */}
        {/* COLUMN 3: SPONGE READY (DECOR)                            */}
        {/* ========================================================= */}
        <section
          data-kanban-column="READY_FOR_DECOR"
          onDragOver={handleHtml5DragOver}
          onDrop={(e) => handleHtml5Drop(e, "READY_FOR_DECOR")}
          className={`bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-xs border-2 flex flex-col gap-4 transition-all duration-200 ${
            dragState?.overColumn === "READY_FOR_DECOR" && draggedTask?.status !== "READY_FOR_DECOR"
              ? "ring-4 ring-emerald-500/50 bg-emerald-50/80 border-dashed border-emerald-600 scale-[1.01]"
              : "border-emerald-200"
          }`}
        >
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

          {/* Visual Drop Slot Indicator when dragging from other column */}
          {dragState?.isDragging && draggedTask?.status !== "READY_FOR_DECOR" && (
            <div
              className={`w-full py-3.5 px-3 rounded-xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-bold transition-all duration-200 ${
                dragState.overColumn === "READY_FOR_DECOR"
                  ? "border-emerald-600 bg-emerald-100 text-emerald-950 scale-[1.02] animate-pulse"
                  : "border-emerald-300 bg-white/70 text-emerald-800"
              }`}
            >
              <ArrowDown className="w-4 h-4 animate-bounce text-emerald-700" />
              <span>Release mouse to mark cooled & dispatch to Decorator</span>
            </div>
          )}

          <div className="flex flex-col gap-4 min-h-[140px]">
            {readyTasks.map((task) => {
              const isBeingDragged = dragState?.task?.id === task.id;

              return (
                <article
                  key={task.id}
                  draggable={true}
                  onDragStart={(e) => handleHtml5DragStart(e, task)}
                  onPointerDown={(e) => handleStartCardPointerDrag(e, task)}
                  className={`bg-white rounded-xl relative overflow-hidden p-4 sm:p-5 flex flex-col gap-3 transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                    isBeingDragged
                      ? "opacity-30 scale-[0.97] border-dashed border-2 border-emerald-500 shadow-none rotate-1"
                      : "border border-emerald-300 shadow-sm hover:shadow-md hover:-translate-y-0.5"
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500"></div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="text-[#71594D] hover:text-emerald-800 p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 transition-colors cursor-grab active:cursor-grabbing"
                        title="Click & drag card across tables"
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenInspect(task);
                        }}
                        className="bg-[#4C0816] text-[#FFDEA4] hover:bg-[#280006] text-xs font-mono font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <span>{task.orderCode}</span>
                        <Eye className="w-3.5 h-3.5 opacity-80" />
                      </button>
                    </div>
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
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewSlip(task);
                    }}
                    className="min-h-[44px] w-full bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>View Decor Handoff Slip</span>
                  </button>
                </article>
              );
            })}

            {readyTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-emerald-200">
                No baked sponges completed yet.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ========================================================= */}
      {/* FLOATING GHOST CARD PREVIEW (Follows cursor smoothly)     */}
      {/* ========================================================= */}
      {dragState?.isDragging && dragState.task && (
        <div
          style={{
            position: "fixed",
            left: `${dragState.currentX - 160}px`,
            top: `${dragState.currentY - 40}px`,
            pointerEvents: "none",
            zIndex: 9999,
            width: "320px",
          }}
          className="bg-white rounded-2xl p-4 shadow-2xl border-2 border-[#4C0816] rotate-2 opacity-95 transition-transform"
        >
          <div className="flex items-center justify-between">
            <span className="bg-[#4C0816] text-[#FFDEA4] text-xs font-mono font-bold px-2.5 py-1 rounded-lg">
              {dragState.task.orderCode}
            </span>
            <span className="text-xs text-[#71594D] font-bold">
              {dragState.task.targetHandover}
            </span>
          </div>
          <div className="font-serif font-bold text-sm text-[#280006] mt-2 truncate">
            {dragState.task.cakeTitle}
          </div>
          <div className="text-[11px] text-[#71594D] mt-0.5 truncate">
            {dragState.task.customerName}
          </div>
          <div className="mt-2.5 pt-2 border-t border-gray-100 text-[11px] font-bold text-[#4C0816] flex items-center justify-between">
            <span>Destination:</span>
            <span className="underline decoration-[#4C0816]">
              {dragState.overColumn
                ? getStatusMeta(dragState.overColumn).shortName
                : "Hover over a table..."}
            </span>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MANDATORY CONFIRMATION MODAL: YES OR NO DIALOG            */}
      {/* ========================================================= */}
      {pendingTransition && (
        <div
          onClick={handleCancelNo}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border-2 border-[#7A3E2D]/20 flex flex-col gap-5 animate-in zoom-in-95 duration-200"
          >
            {/* Modal Header */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[#4C0816] flex items-center justify-center shrink-0 shadow-xs">
                <HelpCircle className="w-7 h-7 text-[#4C0816] animate-pulse" />
              </div>
              <div className="flex-1">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#71594D]">
                  Kanban Movement Verification
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#280006]">
                  Are you sure you want to move this task?
                </h3>
                <p className="text-xs text-[#71594D] mt-1">
                  Please confirm to prevent accidental card movements during kitchen shifts.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelNo}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Task Card Summary */}
            <div className="bg-[#FFF8F4] rounded-2xl p-4 border border-[#7A3E2D]/20 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="bg-[#4C0816] text-[#FFDEA4] text-xs font-mono font-bold px-2.5 py-1 rounded-lg">
                  {pendingTransition.task.orderCode}
                </span>
                <span className="text-xs text-[#71594D] font-semibold">
                  Handover: <strong className="text-[#1D1B19]">{pendingTransition.task.targetHandover}</strong>
                </span>
              </div>
              <div>
                <h4 className="font-serif text-base font-bold text-[#280006]">
                  {pendingTransition.task.cakeTitle}
                </h4>
                <p className="text-xs text-[#71594D] mt-0.5">
                  Customer: <strong className="text-[#1D1B19]">{pendingTransition.task.customerName}</strong> ({pendingTransition.task.customerPhone})
                </p>
              </div>
            </div>

            {/* Transition Path Visualization: Source ➔ Target */}
            <div className="bg-white rounded-2xl p-4 border-2 border-dashed border-[#7A3E2D]/30 flex flex-col gap-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#71594D]">
                Moving from Table to Table:
              </div>
              <div className="flex items-center justify-between gap-2">
                {/* Source table */}
                <div className="flex-1 p-3 rounded-xl bg-gray-50 border border-gray-200 flex flex-col items-center text-center gap-1">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">From Table</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${getStatusMeta(pendingTransition.sourceStatus).badgeBg}`}>
                    {getStatusMeta(pendingTransition.sourceStatus).shortName}
                  </span>
                </div>

                <div className="w-8 h-8 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/30 flex items-center justify-center shrink-0 text-[#4C0816]">
                  <ArrowRight className="w-4 h-4" />
                </div>

                {/* Target table */}
                <div className="flex-1 p-3 rounded-xl bg-[#FFF8F4] border-2 border-[#4C0816] flex flex-col items-center text-center gap-1 shadow-xs">
                  <span className="text-[10px] text-[#4C0816] font-bold uppercase">To Table</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${getStatusMeta(pendingTransition.targetStatus).badgeBg}`}>
                    {getStatusMeta(pendingTransition.targetStatus).shortName}
                  </span>
                </div>
              </div>

              {/* Operational Consequence Note */}
              <div className="mt-2 text-xs text-[#1D1B19] bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20 leading-relaxed">
                {pendingTransition.targetStatus === "IN_OVEN" && (
                  <p>
                    🔥 <strong>Oven Action:</strong> Loading into Oven Deck 1. A <strong>35-minute countdown</strong> will activate and Live Tracking will show <em>&apos;Baking in Oven&apos;</em>.
                  </p>
                )}
                {pendingTransition.targetStatus === "READY_FOR_DECOR" && (
                  <p>
                    ✨ <strong>Quality Handoff:</strong> Sponge bake cycle will complete. Order will transfer directly to <strong>Decorator Workbench (GD-35)</strong>.
                  </p>
                )}
                {pendingTransition.targetStatus === "WAITING" && (
                  <p>
                    ⚠️ <strong>Reversion Notice:</strong> Order will return to the waiting queue. Any ongoing oven countdown will reset.
                  </p>
                )}
              </div>
            </div>

            {/* YES OR NO Confirmation Buttons (Tactile >= 54px min-height) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* NO BUTTON */}
              <button
                type="button"
                onClick={handleCancelNo}
                className="min-h-[54px] w-full px-5 rounded-xl border-2 border-gray-300 hover:bg-gray-100 text-[#71594D] hover:text-[#1D1B19] font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-xs"
              >
                <X className="w-5 h-5 text-gray-500" />
                <span>No — Keep in Current Table</span>
              </button>

              {/* YES BUTTON */}
              <button
                type="button"
                onClick={handleConfirmYes}
                className="min-h-[54px] w-full px-5 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <Check className="w-5 h-5 text-[#FFDEA4]" />
                <span>Yes — Confirm Move ➔</span>
              </button>
            </div>
          </div>
        </div>
      )}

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
                className="w-9 h-9 rounded-full bg-white hover:bg-gray-100 text-[#71594D] flex items-center justify-center border border-gray-200 transition-colors cursor-pointer"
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
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#1D1B19] font-bold text-xs rounded-xl transition-colors cursor-pointer"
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
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/20 text-[11px] font-semibold text-[#4C0816] transition-colors cursor-pointer"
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
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitIssue}
                className="px-5 py-2 bg-[#BA1A1A] hover:bg-red-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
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
                className="p-1 rounded-lg hover:bg-gray-100 cursor-pointer"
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
                className="px-4 py-2 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#7A3E2D]/20 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Handoff Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="px-4 py-2 bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-xs rounded-xl cursor-pointer"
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
