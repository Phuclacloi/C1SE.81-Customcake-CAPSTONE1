"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Flame,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  ArrowRight,
  X,
  FileText,
  Printer,
  ChevronRight,
  Check,
  MessageSquareWarning,
  ArrowRightLeft,
  HelpCircle,
} from "lucide-react";
import { KitchenTask, KitchenTaskStatus } from "../types";
import { kitchenService } from "@/services/kitchenService";
import {
  KanbanBoardShell,
  KanbanToolbar,
  KanbanColumn,
  CompactOrderCard,
  OrderDetailDrawer,
  formatTime24H,
  getShiftInfo,
  formatHumanOverdue,
  parseDueStatus,
  formatDueTime,
  formatSharedSpecChip,
  normalizeNFC,
  removeVietnameseTones,
  formatEnglishCakeTitle,
  StatPill,
} from "@/components/Shared/Kanban";

export default function KitchenBoardView() {
  const [tasks, setTasks] = useState<KitchenTask[]>([]);
  const [currentTimeStr, setCurrentTimeStr] = useState("12:00:00");
  const [ticker, setTicker] = useState(0); // 1-second ticker for oven countdown

  // Modals & Drawers
  const [selectedDrawerTask, setSelectedDrawerTask] = useState<KitchenTask | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [slipTask, setSlipTask] = useState<KitchenTask | null>(null);
  const [issueDescription, setIssueDescription] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Quick Filter inputs per column
  const [filterCol1, setFilterCol1] = useState("");
  const [filterCol2, setFilterCol2] = useState("");
  const [filterCol3, setFilterCol3] = useState("");

  // Expand / Collapse when > 8 tasks
  const [expandedCol1, setExpandedCol1] = useState(false);
  const [expandedCol2, setExpandedCol2] = useState(false);
  const [expandedCol3, setExpandedCol3] = useState(false);

  // Drag and Drop States
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [isDraggingOverCol1, setIsDraggingOverCol1] = useState(false);
  const [isDraggingOverCol2, setIsDraggingOverCol2] = useState(false);
  const [isDraggingOverCol3, setIsDraggingOverCol3] = useState(false);
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);
  const [confirmTransferTask, setConfirmTransferTask] = useState<{
    task: KitchenTask;
    sourceStatus: KitchenTaskStatus;
    targetStatus: KitchenTaskStatus;
  } | null>(null);

  // Drag Refs
  const draggedTaskRef = useRef<KitchenTask | null>(null);
  const dragCounterCol1 = useRef(0);
  const dragCounterCol2 = useRef(0);
  const dragCounterCol3 = useRef(0);

  // Real-time API sync
  const fetchLiveTasks = () => {
    kitchenService
      .fetchTasks()
      .then((liveTasks) => {
        setTasks(Array.isArray(liveTasks) ? liveTasks : []);
        showToast("Database synchronized successfully.");
      })
      .catch((err) => {
        console.warn("Failed to sync tasks:", err);
      });
  };

  useEffect(() => {
    let mounted = true;
    const syncBoard = () => {
      kitchenService
        .fetchTasks()
        .then((liveTasks) => {
          if (mounted) {
            setTasks(Array.isArray(liveTasks) ? liveTasks : []);
          }
        })
        .catch(console.warn);
    };
    syncBoard();
    const timer = setInterval(syncBoard, 10000);
    const onFocus = () => syncBoard();
    window.addEventListener("focus", onFocus);
    return () => {
      mounted = false;
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  // Keyboard shortcut: Escape closes active overlays
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedDrawerTask(null);
        setConfirmTransferTask(null);
        setIsReportModalOpen(false);
        setIsSlipModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Real-time clock in toolbar + oven ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTimeStr(formatTime24H(new Date()));
      setTicker((prev) => prev + 1);
    }, 1000);
    setCurrentTimeStr(formatTime24H(new Date()));
    return () => clearInterval(interval);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 4000);
  };

  const getStatusMeta = (status: KitchenTaskStatus) => {
    switch (status) {
      case "WAITING":
        return {
          title: "To Bake (Waiting)",
          shortName: "To Bake",
          colorClass: "bg-[#4C0816] text-[#FFDEA4]",
        };
      case "IN_OVEN":
        return {
          title: "In The Oven (Baking)",
          shortName: "In Oven",
          colorClass: "bg-[#B45309] text-white",
        };
      case "READY_FOR_DECOR":
        return {
          title: "Sponge Ready (Decor)",
          shortName: "Ready",
          colorClass: "bg-[#2D6A4F] text-white",
        };
    }
  };

  // Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent, task: KitchenTask) => {
    setDraggedTaskId(task.id);
    draggedTaskRef.current = task;
    e.dataTransfer.setData("application/x-task-id", task.id);
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
    setIsDraggingOverCol1(false);
    setIsDraggingOverCol2(false);
    setIsDraggingOverCol3(false);
    dragCounterCol1.current = 0;
    dragCounterCol2.current = 0;
    dragCounterCol3.current = 0;
  };

  // Drop targets with Forward-Only Validation
  const handleDragEnterCol1 = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTaskRef.current && draggedTaskRef.current.status !== "WAITING") {
      return;
    }
    dragCounterCol1.current++;
    setIsDraggingOverCol1(true);
  };
  const handleDragOverCol1 = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTaskRef.current && draggedTaskRef.current.status !== "WAITING") {
      e.dataTransfer.dropEffect = "none";
      return;
    }
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverCol1) setIsDraggingOverCol1(true);
  };
  const handleDragLeaveCol1 = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol1.current--;
    if (dragCounterCol1.current <= 0) {
      dragCounterCol1.current = 0;
      setIsDraggingOverCol1(false);
    }
  };
  const handleDropOnCol1 = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterCol1.current = 0;
    setIsDraggingOverCol1(false);

    const taskId =
      e.dataTransfer.getData("application/x-task-id") ||
      e.dataTransfer.getData("text/plain") ||
      draggedTaskId ||
      draggedTaskRef.current?.id;
    const found = tasks.find((t) => t.id === taskId) || draggedTaskRef.current;
    if (!found) return;

    // FORWARD-ONLY GUARD: Cannot move backward to WAITING
    if (found.status !== "WAITING") {
      showToast("Workflow is forward-only. Confirmed orders cannot be moved backward.");
      setDraggedTaskId(null);
      draggedTaskRef.current = null;
      return;
    }
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
  };

  const handleDragEnterCol2 = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTaskRef.current?.status === "READY_FOR_DECOR" || draggedTaskRef.current?.status === "IN_OVEN") {
      return;
    }
    dragCounterCol2.current++;
    setIsDraggingOverCol2(true);
  };
  const handleDragOverCol2 = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTaskRef.current?.status === "READY_FOR_DECOR" || draggedTaskRef.current?.status === "IN_OVEN") {
      e.dataTransfer.dropEffect = "none";
      return;
    }
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverCol2) setIsDraggingOverCol2(true);
  };
  const handleDragLeaveCol2 = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol2.current--;
    if (dragCounterCol2.current <= 0) {
      dragCounterCol2.current = 0;
      setIsDraggingOverCol2(false);
    }
  };
  const handleDropOnCol2 = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterCol2.current = 0;
    setIsDraggingOverCol2(false);

    const taskId =
      e.dataTransfer.getData("application/x-task-id") ||
      e.dataTransfer.getData("text/plain") ||
      draggedTaskId ||
      draggedTaskRef.current?.id;
    const found = tasks.find((t) => t.id === taskId) || draggedTaskRef.current;
    if (!found) return;

    // FORWARD-ONLY GUARD: Completed sponges cannot return to oven
    if (found.status === "READY_FOR_DECOR") {
      showToast("Workflow is forward-only. Completed sponges cannot be returned to the oven.");
      setDraggedTaskId(null);
      draggedTaskRef.current = null;
      return;
    }

    if (found.status === "WAITING") {
      setConfirmTransferTask({
        task: found,
        sourceStatus: "WAITING",
        targetStatus: "IN_OVEN",
      });
    }
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
  };

  const handleDragEnterCol3 = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTaskRef.current?.status === "WAITING" || draggedTaskRef.current?.status === "READY_FOR_DECOR") {
      return;
    }
    dragCounterCol3.current++;
    setIsDraggingOverCol3(true);
  };
  const handleDragOverCol3 = (e: React.DragEvent) => {
    e.preventDefault();
    if (draggedTaskRef.current?.status === "WAITING" || draggedTaskRef.current?.status === "READY_FOR_DECOR") {
      e.dataTransfer.dropEffect = "none";
      return;
    }
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverCol3) setIsDraggingOverCol3(true);
  };
  const handleDragLeaveCol3 = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol3.current--;
    if (dragCounterCol3.current <= 0) {
      dragCounterCol3.current = 0;
      setIsDraggingOverCol3(false);
    }
  };
  const handleDropOnCol3 = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterCol3.current = 0;
    setIsDraggingOverCol3(false);

    const taskId =
      e.dataTransfer.getData("application/x-task-id") ||
      e.dataTransfer.getData("text/plain") ||
      draggedTaskId ||
      draggedTaskRef.current?.id;
    const found = tasks.find((t) => t.id === taskId) || draggedTaskRef.current;
    if (!found) return;

    // VALIDATION: Cannot jump directly from WAITING to READY_FOR_DECOR without baking
    if (found.status === "WAITING") {
      showToast("Sponges must be loaded into the oven and baked before moving to Ready.");
      setDraggedTaskId(null);
      draggedTaskRef.current = null;
      return;
    }

    if (found.status === "IN_OVEN") {
      setConfirmTransferTask({
        task: found,
        sourceStatus: "IN_OVEN",
        targetStatus: "READY_FOR_DECOR",
      });
    }
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
  };

  // Confirm Transfer YES / NO Handlers (with isSubmitting protection)
  const handleConfirmYes = async () => {
    if (!confirmTransferTask || isSubmittingTransfer) return;
    const { task, targetStatus } = confirmTransferTask;
    setIsSubmittingTransfer(true);

    const nowStr = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === task.id) {
          const updated: KitchenTask = {
            ...t,
            status: targetStatus,
            ovenChamber: targetStatus === "IN_OVEN" ? "Deck Oven 01" : t.ovenChamber,
            ovenStartTime: targetStatus === "IN_OVEN" ? new Date().toISOString() : t.ovenStartTime,
            cooledTime: targetStatus === "READY_FOR_DECOR" ? `Baked at ${nowStr}` : t.cooledTime,
          };
          return updated;
        }
        return t;
      })
    );

    if (targetStatus === "IN_OVEN") {
      try {
        localStorage.setItem("oven_start_" + task.id, new Date().toISOString());
      } catch {}
      await kitchenService.startBaking(task.id).catch(console.warn);
      showToast(`✓ Order ${task.orderCode} placed into Deck Oven 1!`);
    } else if (targetStatus === "READY_FOR_DECOR") {
      try {
        localStorage.removeItem("oven_start_" + task.id);
      } catch {}
      await kitchenService.completeSponge(task.id).catch(console.warn);
      showToast(`✓ Order ${task.orderCode} baked successfully! Staged for Decorator.`);
    }

    setIsSubmittingTransfer(false);
    setConfirmTransferTask(null);
  };

  const handleCancelNo = () => {
    if (isSubmittingTransfer) return;
    setConfirmTransferTask(null);
  };

  // Incident reporting
  const handleSubmitIssue = () => {
    if (!issueDescription.trim()) {
      showToast("Please enter an issue description before submitting!");
      return;
    }
    showToast(`✓ Urgent alert sent to Sales front desk: "${issueDescription}"`);
    setIsReportModalOpen(false);
    setIssueDescription("");
  };

  // View Handoff Slip
  const handleViewSlip = (task: KitchenTask) => {
    setSlipTask(task);
    setIsSlipModalOpen(true);
  };

  // Spec chip formatting
  const formatCompactSpecs = (tiers: KitchenTask["tiers"]) => {
    if (!tiers || tiers.length === 0) return "Standard Sponge";
    if (tiers.length === 1) {
      const t = tiers[0];
      const shortFlavor = t.flavor.split(" ")[0];
      return `T1 ${t.panDiameterCm}cm · ${shortFlavor} · ${t.layersCount} layers`;
    }
    const shortFlavor = tiers[0].flavor.split(" ")[0];
    const tiersStr = tiers.map((t) => `T${t.tierNumber} ${t.panDiameterCm}cm`).join(" + ");
    return `${tiersStr} · ${shortFlavor}`;
  };

  const formatFullSpecs = (tiers: KitchenTask["tiers"]) => {
    return tiers
      .map((t) => `Tier ${t.tierNumber}: ${t.panDiameterCm}cm (${t.flavor}, ${t.layersCount} layers)`)
      .join(" + ");
  };

  // Format Oven Timer (Persists across page refresh via localStorage & API timestamps)
  const computeOvenTimer = (task: KitchenTask) => {
    let startTimeIso = task.ovenStartTime;
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("oven_start_" + task.id);
      if (stored) startTimeIso = stored;
    }

    let remaining = task.ovenRemainingSeconds ?? 1800;
    if (startTimeIso) {
      const startTime = new Date(startTimeIso).getTime();
      if (!isNaN(startTime)) {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const total = task.ovenTotalSeconds || 1800;
        remaining = total - elapsed;
      }
    }

    if (remaining <= 0) {
      const overdue = Math.abs(remaining);
      const { shortLabel, fullDuration } = formatHumanOverdue(overdue);
      return {
        remainingSeconds: remaining,
        formattedTime: shortLabel,
        isOverdue: true,
        tooltip: `Bake overdue by ${fullDuration}${startTimeIso ? ` (Bake started: ${new Date(startTimeIso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })})` : ""}`,
      };
    }

    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const formatted = `${mins.toString().padStart(2, "0")}m ${secs.toString().padStart(2, "0")}s`;
    return {
      remainingSeconds: remaining,
      formattedTime: formatted,
      isOverdue: false,
      tooltip: `Oven bake time remaining: ${mins}m ${secs}s`,
    };
  };

  // Sorting: most overdue / earliest due first
  const sortByEarliestDue = (a: KitchenTask, b: KitchenTask) => {
    const timeA = parseDueStatus(a.targetHandover || a.dueTime).targetDate?.getTime() ?? 0;
    const timeB = parseDueStatus(b.targetHandover || b.dueTime).targetDate?.getTime() ?? 0;
    return timeA - timeB;
  };

  // Helper: compute bake completion timestamp (bake end time)
  const getBakeEndTime = (t: KitchenTask): number => {
    let startIso = t.ovenStartTime;
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("oven_start_" + t.id);
      if (stored) startIso = stored;
    }
    const startMs = startIso ? new Date(startIso).getTime() : 0;
    const durationMs = (t.ovenTotalSeconds || 1800) * 1000;
    return startMs > 0 ? startMs + durationMs : 0;
  };

  // Sorting for "In The Oven": sort by bake completion time (earliest end time / most bake overdue first)
  const sortByBakeUrgency = (a: KitchenTask, b: KitchenTask) => {
    const endA = getBakeEndTime(a);
    const endB = getBakeEndTime(b);
    if (endA > 0 && endB > 0 && endA !== endB) {
      return endA - endB;
    }
    if (endA > 0 && endB === 0) return -1;
    if (endB > 0 && endA === 0) return 1;
    return sortByEarliestDue(a, b);
  };

  const [sortMode, setSortMode] = useState<"newest" | "due">("newest");
  const [globalSearch, setGlobalSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<"ALL" | "MULTI_TIER" | "BESPOKE">("ALL");

  const matchesQuickAndGlobal = (t: KitchenTask) => {
    if (quickFilter === "MULTI_TIER" && (t.tiers?.length || 1) < 2) return false;
    if (
      quickFilter === "BESPOKE" &&
      !t.orderItems?.some((it) => it.is_custom) &&
      !t.cakeTitle.toLowerCase().includes("personalized") &&
      !t.cakeTitle.toLowerCase().includes("custom")
    ) {
      return false;
    }
    const gq = removeVietnameseTones(globalSearch).toLowerCase().trim();
    if (!gq) return true;
    return (
      t.orderCode.toLowerCase().includes(gq) ||
      t.cakeTitle.toLowerCase().includes(gq) ||
      formatEnglishCakeTitle(t.cakeTitle).toLowerCase().includes(gq) ||
      t.customerName.toLowerCase().includes(gq) ||
      removeVietnameseTones(t.customerName).toLowerCase().includes(gq) ||
      (t.customerPhone || "").replace(/\D/g, "").includes(gq.replace(/\D/g, "") || gq) ||
      (t.letteringText || "").toLowerCase().includes(gq)
    );
  };

  // Filtered Task Groups (Newest First by default so freshly approved orders sit at #1)
  const waitingTasks = useMemo(() => {
    const base = tasks.filter((t) => t.status === "WAITING" && matchesQuickAndGlobal(t));
    return sortMode === "due" ? [...base].sort(sortByEarliestDue) : base;
  }, [tasks, sortMode, globalSearch, quickFilter]);

  const inOvenTasks = useMemo(() => {
    const base = tasks.filter((t) => t.status === "IN_OVEN" && matchesQuickAndGlobal(t));
    return sortMode === "due" ? [...base].sort(sortByBakeUrgency) : base;
  }, [tasks, sortMode, globalSearch, quickFilter]);

  const readyTasks = useMemo(() => {
    const base = tasks.filter((t) => t.status === "READY_FOR_DECOR" && matchesQuickAndGlobal(t));
    return sortMode === "due" ? [...base].sort(sortByEarliestDue) : base;
  }, [tasks, sortMode, globalSearch, quickFilter]);

  const filteredWaiting = useMemo(() => {
    if (!filterCol1.trim()) return waitingTasks;
    const q = filterCol1.toLowerCase().trim();
    return waitingTasks.filter(
      (t) =>
        t.orderCode.toLowerCase().includes(q) ||
        t.cakeTitle.toLowerCase().includes(q) ||
        formatEnglishCakeTitle(t.cakeTitle).toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        removeVietnameseTones(t.customerName).toLowerCase().includes(q)
    );
  }, [waitingTasks, filterCol1]);

  const filteredInOven = useMemo(() => {
    if (!filterCol2.trim()) return inOvenTasks;
    const q = filterCol2.toLowerCase().trim();
    return inOvenTasks.filter(
      (t) =>
        t.orderCode.toLowerCase().includes(q) ||
        t.cakeTitle.toLowerCase().includes(q) ||
        formatEnglishCakeTitle(t.cakeTitle).toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        removeVietnameseTones(t.customerName).toLowerCase().includes(q)
    );
  }, [inOvenTasks, filterCol2]);

  const filteredReady = useMemo(() => {
    if (!filterCol3.trim()) return readyTasks;
    const q = filterCol3.toLowerCase().trim();
    return readyTasks.filter(
      (t) =>
        t.orderCode.toLowerCase().includes(q) ||
        t.cakeTitle.toLowerCase().includes(q) ||
        formatEnglishCakeTitle(t.cakeTitle).toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        removeVietnameseTones(t.customerName).toLowerCase().includes(q)
    );
  }, [readyTasks, filterCol3]);

  // Display slices when > 8 tasks
  const displayedWaiting = expandedCol1 ? filteredWaiting : filteredWaiting.slice(0, 8);
  const displayedInOven = expandedCol2 ? filteredInOven : filteredInOven.slice(0, 8);
  const displayedReady = expandedCol3 ? filteredReady : filteredReady.slice(0, 8);

  // Dynamic Grid Proportions: Kitchen 1.2fr 1.2fr 0.8fr (empty columns narrow to 0.7fr)
  const isCol1Empty = filteredWaiting.length === 0;
  const isCol2Empty = filteredInOven.length === 0;
  const isCol3Empty = filteredReady.length === 0;

  const col1Fr = isCol1Empty ? 0.7 : 1.2;
  const col2Fr = isCol2Empty ? 0.7 : 1.2;
  const col3Fr = isCol3Empty ? 0.7 : 0.8;
  const gridTemplate = `${col1Fr}fr ${col2Fr}fr ${col3Fr}fr`;

  // Stat Pills for Toolbar
  const statPills: StatPill[] = [
    {
      label: "Waiting",
      count: waitingTasks.length,
      colorDotClass: "bg-[#4C0816]",
      badgeBgClass: "bg-[#FFF8F4] border-[#4C0816]/30 text-[#4C0816]",
    },
    {
      label: "In Oven",
      count: inOvenTasks.length,
      colorDotClass: "bg-[#B45309]",
      badgeBgClass: "bg-[#FFF8F4] border-[#B45309]/30 text-[#B45309]",
    },
    {
      label: "Ready for Decor",
      count: readyTasks.length,
      colorDotClass: "bg-[#2D6A4F]",
      badgeBgClass: "bg-[#FFF8F4] border-[#2D6A4F]/30 text-[#2D6A4F]",
    },
  ];

  return (
    <KanbanBoardShell
      gridTemplateColumns={gridTemplate}
      toolbar={
        <>
          {/* 1. SINGLE-ROW TOOLBAR (≤40px) */}
          <KanbanToolbar
            statPills={statPills}
            onReportIssue={() => setIsReportModalOpen(true)}
          />

          {/* Quick Find & Priority Bar (Zero Order-Code Memorization) */}
          <div className="w-full shrink-0 mb-2 flex flex-wrap items-center justify-between gap-2 bg-white/90 border border-[#7A3E2D]/15 rounded-xl px-3 py-1.5 shadow-2xs">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Find by customer name, cake theme, phone, or #code..."
                className="w-full max-w-sm bg-[#FFF8F4] border border-[#7A3E2D]/20 rounded-lg px-2.5 py-1 text-xs text-[#1D1B19] placeholder:text-[#71594D]/70 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch("")}
                  className="text-[11px] font-semibold text-[#7A3E2D] hover:text-[#4C0816] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["ALL", "BESPOKE", "MULTI_TIER"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setQuickFilter(f)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                    quickFilter === f
                      ? "bg-[#4C0816] text-[#FFDEA4]"
                      : "bg-[#F3EDE9] text-[#544243] hover:bg-[#E8DCD5]"
                  }`}
                >
                  {f === "ALL" ? "All Orders" : f === "BESPOKE" ? "Custom AI" : "Multi-Tier (2T+)"}
                </button>
              ))}
              <div className="h-4 w-px bg-[#7A3E2D]/20 mx-0.5" />
              <button
                type="button"
                onClick={() => setSortMode("newest")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                  sortMode === "newest"
                    ? "bg-[#2D6A4F] text-white"
                    : "bg-[#F3EDE9] text-[#544243] hover:bg-[#E8DCD5]"
                }`}
              >
                Newest First
              </button>
              <button
                type="button"
                onClick={() => setSortMode("due")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                  sortMode === "due"
                    ? "bg-[#B45309] text-white"
                    : "bg-[#F3EDE9] text-[#544243] hover:bg-[#E8DCD5]"
                }`}
              >
                Urgent Due
              </button>
            </div>
          </div>

          {/* Toast Alert */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="w-full shrink-0 mb-2 bg-[#2D6A4F] text-white px-3 py-1.5 rounded-xl shadow-md flex items-center justify-between text-xs animate-in fade-in slide-in-from-top-1 duration-200"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
                <span className="font-semibold">{toastMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss toast"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      }
    >
      {/* 2. THREE-COLUMN KANBAN BOARD */}
        {/* COLUMN 1: 1. To Bake (Waiting) */}
        <KanbanColumn
          id="col-waiting"
          icon={<Layers className="w-4 h-4 text-[#4C0816]" />}
          title="1. To Bake"
          subtitle="(Waiting)"
          count={filteredWaiting.length}
          badgeClass="bg-[#4C0816] text-[#FFDEA4]"
          filterValue={filterCol1}
          onFilterChange={setFilterCol1}
          filterPlaceholder="Filter by order ID or cake name…"
          isDraggingOver={isDraggingOverCol1}
          dropPlaceholderText="Cannot return orders to To Bake"
          isDropDisabled={!!draggedTaskId && (draggedTaskRef.current?.status === "IN_OVEN" || draggedTaskRef.current?.status === "READY_FOR_DECOR")}
          emptyStateText="No orders waiting"
          emptyStateSubtext="New orders from Sales will appear here."
          emptyStateIcon={<Layers className="w-6 h-6 text-stone-300" />}
          onDragEnter={handleDragEnterCol1}
          onDragOver={handleDragOverCol1}
          onDragLeave={handleDragLeaveCol1}
          onDrop={handleDropOnCol1}
          hasMoreThanEight={filteredWaiting.length > 8}
          isExpanded={expandedCol1}
          onToggleExpand={() => setExpandedCol1(!expandedCol1)}
          totalTaskCount={filteredWaiting.length}
        >
          {displayedWaiting.map((task) => {
            const rawDue = task.targetHandover || task.dueTime;
            const due = parseDueStatus(rawDue);
            return (
              <CompactOrderCard
                key={task.id}
                id={task.id}
                orderCode={task.orderCode}
                dueTime={rawDue}
                dueTagType={due.tagType}
                cakeTitle={task.cakeTitle}
                customerName={task.customerName}
                specChip={formatSharedSpecChip({ tiers: task.tiers })}
                fullSpecsTooltip={formatFullSpecs(task.tiers)}
                customerNote={task.customerNote}
                isDragging={draggedTaskId === task.id}
                onDragStart={(e) => handleDragStart(e, task)}
                onDragEnd={handleDragEnd}
                onClickCard={() => setSelectedDrawerTask(task)}
                actionButton={
                  <button
                    type="button"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      setConfirmTransferTask({
                        task,
                        sourceStatus: "WAITING",
                        targetStatus: "IN_OVEN",
                      });
                    }}
                    className="px-2.5 py-1 text-[12px] font-bold bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#C9A45C]"
                    title="Load cake sponge into Deck Oven 1"
                  >
                    <Flame className="w-3.5 h-3.5 text-[#FFDEA4]" />
                    <span>Start Baking</span>
                  </button>
                }
              />
            );
          })}
        </KanbanColumn>

        {/* COLUMN 2: 2. In The Oven (Baking) */}
        <KanbanColumn
          id="col-in-oven"
          icon={<Flame className="w-4 h-4 text-[#B45309]" />}
          title="2. In The Oven"
          subtitle="(Baking)"
          count={filteredInOven.length}
          badgeClass="bg-[#B45309] text-white"
          filterValue={filterCol2}
          onFilterChange={setFilterCol2}
          filterPlaceholder="Filter by order ID or cake name…"
          isDraggingOver={isDraggingOverCol2}
          dropPlaceholderText="Drop ticket here to load sponge into Oven"
          isDropDisabled={!!draggedTaskId && (draggedTaskRef.current?.status === "READY_FOR_DECOR" || draggedTaskRef.current?.status === "IN_OVEN")}
          emptyStateText="Oven is currently empty"
          emptyStateSubtext="Drag sponge tickets here to start baking."
          emptyStateIcon={<Flame className="w-6 h-6 text-stone-300" />}
          onDragEnter={handleDragEnterCol2}
          onDragOver={handleDragOverCol2}
          onDragLeave={handleDragLeaveCol2}
          onDrop={handleDropOnCol2}
          hasMoreThanEight={filteredInOven.length > 8}
          isExpanded={expandedCol2}
          onToggleExpand={() => setExpandedCol2(!expandedCol2)}
          totalTaskCount={filteredInOven.length}
        >
          {displayedInOven.map((task) => {
            const ovenTimer = computeOvenTimer(task);
            const rawDue = task.targetHandover || task.dueTime;
            const due = parseDueStatus(rawDue);
            return (
              <CompactOrderCard
                key={task.id}
                id={task.id}
                orderCode={task.orderCode}
                dueTime={rawDue}
                dueTagType={due.tagType}
                cakeTitle={task.cakeTitle}
                customerName={task.customerName}
                specChip={formatSharedSpecChip({ tiers: task.tiers })}
                fullSpecsTooltip={formatFullSpecs(task.tiers)}
                customerNote={task.customerNote}
                isDragging={draggedTaskId === task.id}
                onDragStart={(e) => handleDragStart(e, task)}
                onDragEnd={handleDragEnd}
                onClickCard={() => setSelectedDrawerTask(task)}
                ovenCountdown={ovenTimer}
                actionButton={
                  <button
                    type="button"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      setConfirmTransferTask({
                        task,
                        sourceStatus: "IN_OVEN",
                        targetStatus: "READY_FOR_DECOR",
                      });
                    }}
                    className="px-2.5 py-1 text-[12px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-amber-300"
                    title="Mark baking as completed"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Baking Done</span>
                  </button>
                }
              />
            );
          })}
        </KanbanColumn>

        {/* COLUMN 3: 3. Sponge Ready (Decor) - Final Stage: Non-Draggable */}
        <KanbanColumn
          id="col-sponge-ready"
          icon={<CheckCircle2 className="w-4 h-4 text-[#2D6A4F]" />}
          title="3. Sponge Ready"
          subtitle="(Decor)"
          count={filteredReady.length}
          badgeClass="bg-[#2D6A4F] text-white"
          filterValue={filterCol3}
          onFilterChange={setFilterCol3}
          filterPlaceholder="Filter by order ID or cake name…"
          isDraggingOver={isDraggingOverCol3}
          dropPlaceholderText="Drop ticket here to finalize bake & stage for Decor"
          isDropDisabled={!!draggedTaskId && (draggedTaskRef.current?.status === "WAITING" || draggedTaskRef.current?.status === "READY_FOR_DECOR")}
          emptyStateText="No baked sponges completed yet."
          emptyStateSubtext="Finished sponges appear here, ready for the Decorator."
          emptyStateIcon={<CheckCircle2 className="w-6 h-6 text-stone-300" />}
          onDragEnter={handleDragEnterCol3}
          onDragOver={handleDragOverCol3}
          onDragLeave={handleDragLeaveCol3}
          onDrop={handleDropOnCol3}
          hasMoreThanEight={filteredReady.length > 8}
          isExpanded={expandedCol3}
          onToggleExpand={() => setExpandedCol3(!expandedCol3)}
          totalTaskCount={filteredReady.length}
        >
          {displayedReady.map((task) => {
            const rawDue = task.targetHandover || task.dueTime;
            const due = parseDueStatus(rawDue);
            return (
              <CompactOrderCard
                key={task.id}
                id={task.id}
                orderCode={task.orderCode}
                dueTime={rawDue}
                dueTagType={due.tagType}
                cakeTitle={task.cakeTitle}
                customerName={task.customerName}
                specChip={formatSharedSpecChip({ tiers: task.tiers })}
                fullSpecsTooltip={formatFullSpecs(task.tiers)}
                customerNote={task.customerNote}
                isDragging={false}
                onClickCard={() => setSelectedDrawerTask(task)}
                actionButton={
                  <button
                    type="button"
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      handleViewSlip(task);
                    }}
                    className="px-2.5 py-1 text-[12px] font-bold bg-[#2D6A4F] hover:bg-[#1B4332] text-white rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-emerald-300"
                    title="View Decorator Handoff Slip"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View Slip</span>
                  </button>
                }
              />
            );
          })}
        </KanbanColumn>

      {/* 3. ORDER DETAIL DRAWER (~420px slide-in) */}
      {selectedDrawerTask && (
        <OrderDetailDrawer
          isOpen={!!selectedDrawerTask}
          onClose={() => setSelectedDrawerTask(null)}
          orderCode={selectedDrawerTask.orderCode}
          cakeTitle={selectedDrawerTask.cakeTitle}
          customerName={selectedDrawerTask.customerName}
          customerPhone={selectedDrawerTask.customerPhone}
          dueTime={selectedDrawerTask.targetHandover}
          statusBadge={
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded shadow-2xs ${
                getStatusMeta(selectedDrawerTask.status).colorClass
              }`}
            >
              {getStatusMeta(selectedDrawerTask.status).shortName}
            </span>
          }
          tiers={selectedDrawerTask.tiers}
          orderItems={selectedDrawerTask.orderItems}
          mode="kitchen"
          customerNote={selectedDrawerTask.customerNote}
          internalNote={selectedDrawerTask.frontDeskNote}
          actionButton={
            selectedDrawerTask.status === "WAITING" ? (
              <button
                type="button"
                onClick={() => {
                  const task = selectedDrawerTask;
                  setSelectedDrawerTask(null);
                  setConfirmTransferTask({
                    task,
                    sourceStatus: "WAITING",
                    targetStatus: "IN_OVEN",
                  });
                }}
                className="px-4 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Flame className="w-4 h-4 text-[#FFDEA4]" />
                <span>Start Baking (Deck 1)</span>
              </button>
            ) : selectedDrawerTask.status === "IN_OVEN" ? (
              <button
                type="button"
                onClick={() => {
                  const task = selectedDrawerTask;
                  setSelectedDrawerTask(null);
                  setConfirmTransferTask({
                    task,
                    sourceStatus: "IN_OVEN",
                    targetStatus: "READY_FOR_DECOR",
                  });
                }}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Confirm Baking Done</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const task = selectedDrawerTask;
                  setSelectedDrawerTask(null);
                  handleViewSlip(task);
                }}
                className="px-4 py-2 rounded-lg bg-[#2D6A4F] hover:bg-[#1B4332] text-white font-bold text-xs shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>View Handoff Slip</span>
              </button>
            )
          }
        />
      )}

      {/* 4. CONFIRMATION DIALOG (YES / NO) */}
      {confirmTransferTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm stage transfer"
          className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-[#FFFFFF] rounded-3xl max-w-lg w-full p-6 shadow-2xl border-2 border-[#C9A45C] flex flex-col gap-4 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline text-base font-bold text-[#280006]">
                    Confirm Stage Transfer
                  </h3>
                  <p className="text-[11px] text-[#71594D] font-medium">
                    Review and verify ticket stage transition
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelNo}
                aria-label="Close confirmation dialog"
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#280006] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Order Summary */}
            <div className="bg-[#FFF8F4] p-3.5 rounded-xl border border-[#7A3E2D]/20 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="bg-[#4C0816] text-[#FFDEA4] font-mono text-xs font-bold px-2 py-0.5 rounded">
                  {confirmTransferTask.task.orderCode}
                </span>
                <span className="text-[11px] font-bold text-[#93000A] bg-[#FFDAD6] px-2 py-0.5 rounded border border-[#FFB4AB]">
                  ⏱ {confirmTransferTask.task.targetHandover}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#71594D] font-medium block">
                  Customer: <strong className="text-[#280006]">{removeVietnameseTones(confirmTransferTask.task.customerName)}</strong>
                </span>
                <h4 className="font-headline text-sm font-bold text-[#280006] leading-tight mt-0.5">
                  {formatEnglishCakeTitle(confirmTransferTask.task.cakeTitle)}
                </h4>
              </div>
            </div>

            {/* Stage Transfer Route */}
            <div className="bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15 flex items-start gap-2.5">
              <ArrowRightLeft className="w-4 h-4 text-[#7A3E2D] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1 w-full">
                <div className="flex items-center justify-between font-bold text-[#280006]">
                  <span>{getStatusMeta(confirmTransferTask.sourceStatus).title}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#C9A45C]" />
                  <span className="text-[#4C0816] font-bold underline">
                    {getStatusMeta(confirmTransferTask.targetStatus).title}
                  </span>
                </div>
                <p className="text-[11px] text-[#544243] leading-relaxed pt-0.5">
                  {confirmTransferTask.targetStatus === "IN_OVEN" &&
                    "Load cake sponges into Deck Oven 1. Oven countdown will activate and live tracking will update to 'Baking In Progress'."}
                  {confirmTransferTask.targetStatus === "READY_FOR_DECOR" &&
                    "Confirm baking is finished. Sponges will cool down and stage immediately for the Decorator station."}
                </p>
              </div>
            </div>

            {/* Action Buttons: Yes / No (with isSubmitting protection) */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSubmittingTransfer}
                onClick={handleCancelNo}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#544243] font-bold text-xs cursor-pointer active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
              >
                No — Keep as is
              </button>
              <button
                type="button"
                disabled={isSubmittingTransfer}
                onClick={handleConfirmYes}
                className="px-5 py-2 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-[#FFFFFF] font-bold text-xs shadow-md flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                {isSubmittingTransfer ? (
                  <span className="inline-block w-3.5 h-3.5 border-2 border-[#FFDEA4] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-[#FFDEA4]" />
                )}
                <span>
                  {confirmTransferTask.targetStatus === "IN_OVEN"
                    ? "Yes — Start Baking ➔"
                    : "Yes — Baking Done ➔"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. REPORT INCIDENT MODAL (SALES NOTIFICATION) */}
      {isReportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report issue to sales"
          className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-red-200 flex flex-col gap-3 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2 text-[#BA1A1A]">
              <MessageSquareWarning className="w-5 h-5 shrink-0" />
              <h3 className="font-headline text-base font-bold text-[#BA1A1A]">
                Report Issue to Sales / Front Desk
              </h3>
            </div>
            <p className="text-xs text-[#71594D]">
              This alert will trigger a high-priority banner at the Sales front desk for prompt customer coordination.
            </p>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                "Deck 1 temperature discrepancy",
                "Out of Chocolate Chiffon sponge",
                "Sponge top cracked during bake",
                "Requesting 15-minute time extension",
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setIssueDescription(quick)}
                  className="px-2 py-1 rounded-lg bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/20 text-[10px] font-semibold text-[#4C0816] transition-colors cursor-pointer"
                >
                  {quick}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder="Enter detailed incident description..."
              className="w-full p-2.5 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitIssue}
                className="px-4 py-1.5 bg-[#BA1A1A] hover:bg-red-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                Send Urgent Alert ➔
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. KITCHEN SPONGE HANDOFF SLIP MODAL */}
      {isSlipModalOpen && slipTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Kitchen sponge handoff slip for ${slipTask.orderCode}`}
          className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#7A3E2D]/30 flex flex-col gap-3.5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2D6A4F]" />
                <h3 className="font-headline text-sm font-bold text-[#280006]">
                  Kitchen Sponge Handoff Slip
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                aria-label="Close handoff slip"
                className="p-1 rounded-lg hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20 text-xs space-y-1.5">
              <div className="flex justify-between font-mono font-bold text-xs text-[#4C0816]">
                <span>ORDER: {slipTask.orderCode}</span>
                <span>COOLED: {slipTask.cooledTime || "Ready"}</span>
              </div>
              <div>
                Cake: <strong>{formatEnglishCakeTitle(slipTask.cakeTitle)}</strong>
              </div>
              <div>
                Customer: {removeVietnameseTones(slipTask.customerName)} ({slipTask.customerPhone})
              </div>
              <div className="border-t border-dashed border-[#7A3E2D]/20 pt-1.5 text-[11px]">
                Handoff Specifications:
                {slipTask.tiers.map((t) => (
                  <div key={t.tierNumber}>
                    • Tier {t.tierNumber}: {t.panDiameterCm}cm — {t.flavor} ({t.layersCount} layers)
                  </div>
                ))}
              </div>
              <div className="bg-emerald-50 text-emerald-800 p-1.5 rounded border border-emerald-200 font-semibold text-[11px] mt-1">
                Status: Staged for Decorator Bay 2. Ready for icing &amp; styling.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#7A3E2D]/20 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="px-4 py-1.5 bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </KanbanBoardShell>
  );
}
