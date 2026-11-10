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
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  User,
  Phone,
  ShieldAlert,
} from "lucide-react";
import { KitchenTask, KitchenTaskStatus } from "../types";
import { initialKitchenTasks } from "../mockKitchenTasks";
import { kitchenService } from "@/services/kitchenService";

export default function KitchenBoardView() {
  const [tasks, setTasks] = useState<KitchenTask[]>(initialKitchenTasks);

  // Real-time API sync
  useEffect(() => {
    let mounted = true;
    kitchenService
      .fetchTasks()
      .then((liveTasks) => {
        if (mounted && liveTasks && liveTasks.length > 0) {
          setTasks(liveTasks);
        }
      })
      .catch(console.warn);
    return () => {
      mounted = false;
    };
  }, []);

  // Modals & Drawers
  const [selectedDrawerTask, setSelectedDrawerTask] = useState<KitchenTask | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [slipTask, setSlipTask] = useState<KitchenTask | null>(null);
  const [issueDescription, setIssueDescription] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentTimeStr, setCurrentTimeStr] = useState("14:30:00");
  const [helpTooltipOpen, setHelpTooltipOpen] = useState(false);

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

  // Escape key closes side drawer & help tooltip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedDrawerTask(null);
        setHelpTooltipOpen(false);
        setConfirmTransferTask(null);
        setIsReportModalOpen(false);
        setIsSlipModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Real-time clock in toolbar
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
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
          title: "Chờ nướng (To Bake)",
          shortName: "Chờ nướng",
          colorClass: "bg-[#4C0816] text-[#FFDEA4]",
          borderClass: "border-[#4C0816]",
        };
      case "IN_OVEN":
        return {
          title: "Đang trong lò (In The Oven)",
          shortName: "Trong lò",
          colorClass: "bg-[#B45309] text-white",
          borderClass: "border-[#B45309]",
        };
      case "READY_FOR_DECOR":
        return {
          title: "Cốt bánh sẵn sàng (Sponge Ready)",
          shortName: "Sẵn sàng",
          colorClass: "bg-[#2D6A4F] text-white",
          borderClass: "border-[#2D6A4F]",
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

  // Drag over Column 1
  const handleDragEnterWaiting = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol1.current++;
    setIsDraggingOverCol1(true);
  };
  const handleDragOverWaiting = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverCol1) setIsDraggingOverCol1(true);
  };
  const handleDragLeaveWaiting = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol1.current--;
    if (dragCounterCol1.current <= 0) {
      dragCounterCol1.current = 0;
      setIsDraggingOverCol1(false);
    }
  };
  const handleDropOnWaiting = (e: React.DragEvent) => {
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

    if (found.status !== "WAITING") {
      setConfirmTransferTask({
        task: found,
        sourceStatus: found.status,
        targetStatus: "WAITING",
      });
    }
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
  };

  // Drag over Column 2
  const handleDragEnterOven = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol2.current++;
    setIsDraggingOverCol2(true);
  };
  const handleDragOverOven = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverCol2) setIsDraggingOverCol2(true);
  };
  const handleDragLeaveOven = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol2.current--;
    if (dragCounterCol2.current <= 0) {
      dragCounterCol2.current = 0;
      setIsDraggingOverCol2(false);
    }
  };
  const handleDropOnOven = (e: React.DragEvent) => {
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

    if (found.status !== "IN_OVEN") {
      setConfirmTransferTask({
        task: found,
        sourceStatus: found.status,
        targetStatus: "IN_OVEN",
      });
    }
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
  };

  // Drag over Column 3
  const handleDragEnterDecor = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol3.current++;
    setIsDraggingOverCol3(true);
  };
  const handleDragOverDecor = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverCol3) setIsDraggingOverCol3(true);
  };
  const handleDragLeaveDecor = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounterCol3.current--;
    if (dragCounterCol3.current <= 0) {
      dragCounterCol3.current = 0;
      setIsDraggingOverCol3(false);
    }
  };
  const handleDropOnDecor = (e: React.DragEvent) => {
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

    if (found.status !== "READY_FOR_DECOR") {
      setConfirmTransferTask({
        task: found,
        sourceStatus: found.status,
        targetStatus: "READY_FOR_DECOR",
      });
    }
    setDraggedTaskId(null);
    draggedTaskRef.current = null;
  };

  // Confirm Transfer YES / NO Handlers
  const handleConfirmYes = () => {
    if (!confirmTransferTask) return;
    const { task, targetStatus } = confirmTransferTask;

    const nowStr = new Date().toLocaleTimeString("vi-VN", {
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
            cooledTime: targetStatus === "READY_FOR_DECOR" ? `Nướng xong lúc ${nowStr}` : t.cooledTime,
          };
          return updated;
        }
        return t;
      })
    );

    if (targetStatus === "IN_OVEN") {
      kitchenService.startBaking(task.id).catch(console.warn);
      showToast(`✓ Đã đưa đơn ${task.orderCode} vào Lò nướng Deck 1!`);
    } else if (targetStatus === "READY_FOR_DECOR") {
      kitchenService.completeSponge(task.id).catch(console.warn);
      showToast(`✓ Cốt bánh ${task.orderCode} đã nướng xong! Sẵn sàng cho Trạm Decor.`);
    } else if (targetStatus === "WAITING") {
      showToast(`✓ Đã đưa đơn ${task.orderCode} trở lại hàng đợi Chờ nướng.`);
    }

    setConfirmTransferTask(null);
  };

  const handleCancelNo = () => {
    setConfirmTransferTask(null);
  };

  // Incident reporting
  const handleSubmitIssue = () => {
    if (!issueDescription.trim()) {
      showToast("Vui lòng nhập mô tả sự cố trước khi gửi!");
      return;
    }
    showToast(`✓ Đã phát cảnh báo khẩn đến Quầy Thu Ngân Sales: "${issueDescription}"`);
    setIsReportModalOpen(false);
    setIssueDescription("");
  };

  // View Handoff Slip
  const handleViewSlip = (task: KitchenTask) => {
    setSlipTask(task);
    setIsSlipModalOpen(true);
  };

  // Helper formatting specs compactly
  const formatCompactSpecs = (tiers: KitchenTask["tiers"]) => {
    if (!tiers || tiers.length === 0) return "Cốt bánh chuẩn";
    if (tiers.length === 1) {
      const t = tiers[0];
      const shortFlavor = t.flavor.split(" ")[0];
      return `T1 ${t.panDiameterCm}cm · ${shortFlavor} · ${t.layersCount} lớp`;
    }
    const shortFlavor = tiers[0].flavor.split(" ")[0];
    const tiersStr = tiers.map((t) => `T${t.tierNumber} ${t.panDiameterCm}cm`).join("+");
    return `${tiersStr} · ${shortFlavor}`;
  };

  const formatOvenCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}p ${secs < 10 ? "0" : ""}${secs}s`;
  };

  // Filtered Task Groups
  const waitingTasks = useMemo(() => tasks.filter((t) => t.status === "WAITING"), [tasks]);
  const inOvenTasks = useMemo(() => tasks.filter((t) => t.status === "IN_OVEN"), [tasks]);
  const readyTasks = useMemo(() => tasks.filter((t) => t.status === "READY_FOR_DECOR"), [tasks]);

  const filteredWaiting = useMemo(() => {
    if (!filterCol1.trim()) return waitingTasks;
    const q = filterCol1.toLowerCase().trim();
    return waitingTasks.filter(
      (t) =>
        t.orderCode.toLowerCase().includes(q) ||
        t.cakeTitle.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q)
    );
  }, [waitingTasks, filterCol1]);

  const filteredInOven = useMemo(() => {
    if (!filterCol2.trim()) return inOvenTasks;
    const q = filterCol2.toLowerCase().trim();
    return inOvenTasks.filter(
      (t) =>
        t.orderCode.toLowerCase().includes(q) ||
        t.cakeTitle.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q)
    );
  }, [inOvenTasks, filterCol2]);

  const filteredReady = useMemo(() => {
    if (!filterCol3.trim()) return readyTasks;
    const q = filterCol3.toLowerCase().trim();
    return readyTasks.filter(
      (t) =>
        t.orderCode.toLowerCase().includes(q) ||
        t.cakeTitle.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q)
    );
  }, [readyTasks, filterCol3]);

  // Display slices when > 8 tasks (Requirement D)
  const displayedWaiting = expandedCol1 ? filteredWaiting : filteredWaiting.slice(0, 8);
  const displayedInOven = expandedCol2 ? filteredInOven : filteredInOven.slice(0, 8);
  const displayedReady = expandedCol3 ? filteredReady : filteredReady.slice(0, 8);

  // Dynamic Column Width Fractions (Requirement 2):
  // Cột rỗng thu hẹp (0.7fr), cột có đơn rộng hơn (1.2fr - 1.6fr), vẫn là vùng thả hợp lệ
  const isCol1Empty = filteredWaiting.length === 0;
  const isCol2Empty = filteredInOven.length === 0;
  const isCol3Empty = filteredReady.length === 0;

  let col1Fr = 1.2;
  let col2Fr = 1.2;
  let col3Fr = 1.2;

  if (isCol3Empty && !isCol1Empty && !isCol2Empty) {
    col1Fr = 1.2;
    col2Fr = 1.2;
    col3Fr = 0.7;
  } else if (isCol2Empty && !isCol1Empty && !isCol3Empty) {
    col1Fr = 1.2;
    col2Fr = 0.7;
    col3Fr = 1.2;
  } else if (isCol1Empty && !isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.2;
    col3Fr = 1.2;
  } else if (isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 0.7;
    col3Fr = 1.6;
  } else if (!isCol1Empty && isCol2Empty && isCol3Empty) {
    col1Fr = 1.6;
    col2Fr = 0.7;
    col3Fr = 0.7;
  } else if (isCol1Empty && !isCol2Empty && isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.6;
    col3Fr = 0.7;
  } else {
    col1Fr = isCol1Empty ? 0.7 : 1.2;
    col2Fr = isCol2Empty ? 0.7 : 1.2;
    col3Fr = isCol3Empty ? 0.7 : 1.2;
  }

  // Render Card Component: Sửa lỗi đè thẻ bằng flex-shrink: 0, chiều cao theo nội dung h-auto
  const renderCompactCard = (task: KitchenTask) => {
    const compactSpecs = formatCompactSpecs(task.tiers);
    const fullSpecs = task.tiers
      .map((t) => `Tầng ${t.tierNumber}: ${t.panDiameterCm}cm (${t.flavor})`)
      .join(" + ");

    return (
      <div
        key={task.id}
        draggable={true}
        onDragStart={(e) => handleDragStart(e, task)}
        onDragEnd={handleDragEnd}
        onClick={() => setSelectedDrawerTask(task)}
        className={`shrink-0 w-full bg-[#FFFFFF] rounded-xl p-2.5 sm:p-3 shadow-2xs border transition-all cursor-pointer relative select-none flex flex-col justify-between gap-1.5 group min-h-[96px] h-auto ${
          draggedTaskId === task.id
            ? "opacity-40 scale-95 border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4]"
            : "border-[#7A3E2D]/20 hover:border-[#7A3E2D] hover:shadow-md hover:-translate-y-0.5"
        }`}
      >
        {/* Dòng 1: Badge mã đơn + Giờ hẹn giao + Nút kéo thả */}
        <div className="flex items-center justify-between gap-1.5 leading-none shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="bg-[#4C0816] text-[#FFDEA4] text-[11px] font-mono font-bold px-2 py-0.5 rounded shadow-2xs shrink-0">
              {task.orderCode}
            </span>
            <span className="bg-red-50 text-[#BA1A1A] border border-red-200 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-tight whitespace-nowrap truncate">
              ⏱ {task.targetHandover}
            </span>
          </div>
          <div
            className="p-1 text-[#C9A45C] group-hover:text-[#4C0816] cursor-grab active:cursor-grabbing shrink-0"
            title="Kéo thả thẻ bánh qua các công đoạn"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Dòng 2: Tên bánh (1 dòng truncate) + Tên khách hàng */}
        <div className="min-w-0 py-0.5">
          <h3
            className="font-serif text-[13px] font-bold text-[#280006] leading-tight truncate"
            title={task.cakeTitle}
          >
            {task.cakeTitle}
          </h3>
          <p className="text-[11px] text-[#71594D] font-medium truncate mt-0.5">
            Khách: <strong className="text-[#280006]">{task.customerName}</strong>
            {task.customerPhone ? ` • ${task.customerPhone}` : ""}
          </p>
        </div>

        {/* Dòng 3: Chip specs vắn tắt + Icon ghi chú + Nút hành động inline bên phải */}
        <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-[#7A3E2D]/10 shrink-0">
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <span
              className="text-[10px] bg-[#FFF8F4] border border-[#7A3E2D]/20 text-[#71594D] px-1.5 py-0.5 rounded font-mono font-semibold truncate max-w-[170px]"
              title={fullSpecs}
            >
              {compactSpecs}
            </span>
            {task.customerNote && (
              <span
                className="text-[#B45309] bg-amber-50 border border-amber-200 p-0.5 rounded cursor-help shrink-0"
                title={`Ghi chú khách hàng: ${task.customerNote}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDrawerTask(task);
                }}
              >
                <Sparkles className="w-3 h-3" />
              </span>
            )}
          </div>

          {/* Nút hành động nhỏ gọn bên phải */}
          <div className="shrink-0 flex items-center gap-1">
            {task.status === "WAITING" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmTransferTask({
                    task,
                    sourceStatus: "WAITING",
                    targetStatus: "IN_OVEN",
                  });
                }}
                className="px-2 py-1 text-[11px] font-bold bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1"
                title="Đưa bánh vào Lò nướng Deck 1"
              >
                <Flame className="w-3 h-3 text-[#FFDEA4]" />
                <span>Vào lò</span>
              </button>
            )}

            {task.status === "IN_OVEN" && (
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-mono font-bold text-[#B45309] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                  {formatOvenCountdown(task.ovenRemainingSeconds)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmTransferTask({
                      task,
                      sourceStatus: "IN_OVEN",
                      targetStatus: "READY_FOR_DECOR",
                    });
                  }}
                  className="px-2 py-1 text-[11px] font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1"
                  title="Đánh dấu nướng xong"
                >
                  <Check className="w-3 h-3" />
                  <span>Xong</span>
                </button>
              </div>
            )}

            {task.status === "READY_FOR_DECOR" && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewSlip(task);
                }}
                className="px-2 py-1 text-[11px] font-bold bg-[#2D6A4F] hover:bg-[#1B4332] text-white rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1"
                title="Xem phiếu chuyển giao Decor"
              >
                <FileText className="w-3 h-3" />
                <span>Phiếu</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col min-h-0 overflow-hidden font-sans text-[#1D1B19] select-none">
      {/* ========================================================= */}
      {/* 1. TOOLBAR THANH MẢNH 1 HÀNG DUY NHẤT (<= 40px)          */}
      {/* ========================================================= */}
      <div className="w-full shrink-0 h-10 px-3 bg-white rounded-xl border border-[#7A3E2D]/20 shadow-2xs flex items-center justify-between gap-3 mb-2">
        {/* Bên trái: Thông tin ca làm & Đồng hồ thời gian thực */}
        <div className="flex items-center gap-2 text-xs text-[#71594D] shrink-0 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="font-bold text-[#4C0816]">Ca 1 (Sáng)</span>
          <span className="hidden sm:inline text-gray-300">•</span>
          <span className="hidden sm:inline">Lò Deck 1–4</span>
          <span className="hidden md:inline text-gray-300">•</span>
          <span className="font-mono text-[11px] text-[#71594D] bg-[#F9F2EE] px-1.5 py-0.5 rounded border border-[#7A3E2D]/15">
            {currentTimeStr}
          </span>
        </div>

        {/* Ở giữa: Các viên thông số thời gian thực (Stat Pills) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs font-bold">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#FFF8F4] border border-[#4C0816]/30 text-[#4C0816]">
            <span className="w-2 h-2 rounded-full bg-[#4C0816]"></span>
            <span>{waitingTasks.length} Chờ nướng</span>
          </div>
          <span className="text-gray-300">•</span>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#FFF8F4] border border-[#B45309]/30 text-[#B45309]">
            <span className="w-2 h-2 rounded-full bg-[#B45309]"></span>
            <span>{inOvenTasks.length} Đang nướng</span>
          </div>
          <span className="text-gray-300">•</span>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#FFF8F4] border border-[#2D6A4F]/30 text-[#2D6A4F]">
            <span className="w-2 h-2 rounded-full bg-[#2D6A4F]"></span>
            <span>{readyTasks.length} Sẵn sàng</span>
          </div>
        </div>

        {/* Bên phải: Trợ giúp & Báo sự cố */}
        <div className="flex items-center gap-2 shrink-0 relative">
          {/* Nút trợ giúp kèm Tooltip */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setHelpTooltipOpen(!helpTooltipOpen)}
              onMouseEnter={() => setHelpTooltipOpen(true)}
              onMouseLeave={() => setHelpTooltipOpen(false)}
              className="w-7 h-7 rounded-lg bg-[#F9F2EE] hover:bg-[#F3EDE9] text-[#71594D] hover:text-[#4C0816] border border-[#7A3E2D]/20 flex items-center justify-center text-xs font-bold transition-colors cursor-pointer"
              title="Hướng dẫn thao tác Bảng nướng"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            {helpTooltipOpen && (
              <div className="absolute right-0 top-9 w-72 bg-[#280006] text-[#FFF8F4] p-3 rounded-xl shadow-2xl border border-[#C9A45C] text-xs z-50 animate-in fade-in duration-150">
                <p className="font-bold text-[#FFDEA4] mb-1 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  Hướng dẫn thao tác Bảng nướng:
                </p>
                <p className="text-[11px] leading-relaxed text-[#F3EDE9]">
                  • Kéo thẻ bánh sang cột tiếp theo để nướng cốt hoặc chuyển sang Trạm Decor.<br/>
                  • Hộp thoại xác nhận <strong>Yes / No</strong> sẽ xuất hiện trước khi cập nhật.<br/>
                  • Bấm trực tiếp vào thẻ để mở <strong>Side Drawer chi tiết</strong> xem đủ công thức &amp; specs.
                </p>
              </div>
            )}
          </div>

          {/* Nút Báo sự cố đến Thu ngân */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="h-7 px-2.5 rounded-lg bg-red-50 hover:bg-red-100 text-[#BA1A1A] font-bold text-xs flex items-center gap-1 border border-red-200 transition-all active:scale-95 shadow-2xs cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Báo sự cố Thu ngân</span>
            <span className="sm:hidden">Báo sự cố</span>
          </button>
        </div>
      </div>

      {/* Thông báo Toast */}
      {toastMessage && (
        <div className="w-full shrink-0 mb-2 bg-[#2D6A4F] text-white px-3 py-1.5 rounded-xl shadow-md flex items-center justify-between text-xs animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. KHU VỰC KANBAN 3 CỘT (Tỉ lệ thích ứng: 1.2fr/0.7fr)     */}
      {/* ========================================================= */}
      <div
        className="w-full flex-1 min-h-0 grid gap-2.5 sm:gap-3 overflow-hidden"
        style={{
          gridTemplateColumns: `${col1Fr}fr ${col2Fr}fr ${col3Fr}fr`,
        }}
      >
        {/* ========================================================= */}
        {/* CỘT 1: CHỜ NƯỚNG (TO BAKE)                               */}
        {/* ========================================================= */}
        <section
          onDragEnter={handleDragEnterWaiting}
          onDragOver={handleDragOverWaiting}
          onDragLeave={handleDragLeaveWaiting}
          onDrop={handleDropOnWaiting}
          className={`w-full h-full min-h-0 bg-[#FFF8F4] rounded-2xl p-2.5 sm:p-3 shadow-2xs border flex flex-col overflow-hidden transition-all ${
            isDraggingOverCol1
              ? "border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] ring-4 ring-[#FFDEA4]/50 scale-[1.005]"
              : "border border-[#7A3E2D]/20"
          }`}
        >
          {/* Header cột cố định kèm thanh lọc nhanh */}
          <div className="shrink-0 pb-2 mb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <Layers className="w-4 h-4 text-[#4C0816] shrink-0" />
                <h2 className="font-serif font-bold text-sm text-[#4C0816] truncate">
                  1. Chờ nướng (To Bake)
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#4C0816] text-[#FFDEA4] font-bold text-[11px] shadow-2xs tabular-nums shrink-0">
                {filteredWaiting.length} đơn
              </span>
            </div>

            {/* Ô tìm kiếm nhanh */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-[#71594D]/60" />
              <input
                type="text"
                value={filterCol1}
                onChange={(e) => setFilterCol1(e.target.value)}
                placeholder="Lọc mã đơn / tên bánh..."
                className="w-full pl-7 pr-6 py-1 text-[11px] rounded-lg bg-white border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
              />
              {filterCol1 && (
                <button
                  type="button"
                  onClick={() => setFilterCol1("")}
                  className="absolute right-1.5 top-1.5 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Vùng thả khi kéo thẻ */}
          {isDraggingOverCol1 && (
            <div className="shrink-0 mb-2 p-3 rounded-xl border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] flex items-center justify-center gap-2 animate-pulse text-xs text-[#4C0816] font-bold">
              <span>Thả thẻ vào đây để đưa về Chờ nướng</span>
            </div>
          )}

          {/* Danh sách thẻ cuộn dọc với khoảng cách cố định gap-2.5 */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/40">
            {displayedWaiting.map(renderCompactCard)}

            {/* Trạng thái rỗng */}
            {filteredWaiting.length === 0 && (
              <div className="p-4 text-center text-xs text-[#71594D] bg-white/70 rounded-xl border border-dashed border-[#7A3E2D]/20 flex flex-col items-center justify-center gap-1">
                <Layers className="w-5 h-5 text-gray-300" />
                <span className="font-medium">Chưa có bánh nào đang chờ nướng</span>
              </div>
            )}

            {/* Nút Xem thêm khi có > 8 đơn */}
            {filteredWaiting.length > 8 && (
              <button
                type="button"
                onClick={() => setExpandedCol1(!expandedCol1)}
                className="w-full py-1.5 px-2 mt-1 rounded-lg bg-white border border-[#7A3E2D]/20 text-[11px] font-bold text-[#4C0816] hover:bg-[#F3EDE9] flex items-center justify-center gap-1 transition-colors"
              >
                {expandedCol1 ? (
                  <>
                    <span>Thu gọn danh sách</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Xem thêm {filteredWaiting.length - 8} đơn nữa</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* CỘT 2: ĐANG TRONG LÒ (IN THE OVEN)                        */}
        {/* ========================================================= */}
        <section
          onDragEnter={handleDragEnterOven}
          onDragOver={handleDragOverOven}
          onDragLeave={handleDragLeaveOven}
          onDrop={handleDropOnOven}
          className={`w-full h-full min-h-0 bg-[#FFF8F4] rounded-2xl p-2.5 sm:p-3 shadow-2xs border flex flex-col overflow-hidden transition-all ${
            isDraggingOverCol2
              ? "border-2 border-dashed border-[#B45309] bg-[#FFF8F4] ring-4 ring-[#B45309]/30 scale-[1.005]"
              : "border border-[#7A3E2D]/20"
          }`}
        >
          {/* Header cột cố định */}
          <div className="shrink-0 pb-2 mb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <Flame className="w-4 h-4 text-[#B45309] shrink-0" />
                <h2 className="font-serif font-bold text-sm text-[#B45309] truncate">
                  2. Đang trong lò (In The Oven)
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#B45309] text-white font-bold text-[11px] shadow-2xs tabular-nums shrink-0">
                {filteredInOven.length} đơn
              </span>
            </div>

            {/* Ô tìm kiếm nhanh */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-[#71594D]/60" />
              <input
                type="text"
                value={filterCol2}
                onChange={(e) => setFilterCol2(e.target.value)}
                placeholder="Lọc mã đơn / tên bánh..."
                className="w-full pl-7 pr-6 py-1 text-[11px] rounded-lg bg-white border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#B45309]"
              />
              {filterCol2 && (
                <button
                  type="button"
                  onClick={() => setFilterCol2("")}
                  className="absolute right-1.5 top-1.5 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Vùng thả khi kéo thẻ */}
          {isDraggingOverCol2 && (
            <div className="shrink-0 mb-2 p-3 rounded-xl border-2 border-dashed border-[#B45309] bg-[#FFF8F4] flex items-center justify-center gap-2 animate-pulse text-xs text-[#B45309] font-bold">
              <span>Thả thẻ vào đây để đưa bánh vào Lò nướng Deck 1</span>
            </div>
          )}

          {/* Danh sách thẻ cuộn dọc với khoảng cách cố định gap-2.5 */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/40">
            {displayedInOven.map(renderCompactCard)}

            {/* Trạng thái rỗng */}
            {filteredInOven.length === 0 && (
              <div className="p-4 text-center text-xs text-[#71594D] bg-white/70 rounded-xl border border-dashed border-[#7A3E2D]/20 flex flex-col items-center justify-center gap-1">
                <Flame className="w-5 h-5 text-gray-300" />
                <span className="font-medium">Hiện không có bánh nào đang nướng</span>
              </div>
            )}

            {/* Nút Xem thêm khi có > 8 đơn */}
            {filteredInOven.length > 8 && (
              <button
                type="button"
                onClick={() => setExpandedCol2(!expandedCol2)}
                className="w-full py-1.5 px-2 mt-1 rounded-lg bg-white border border-[#7A3E2D]/20 text-[11px] font-bold text-[#B45309] hover:bg-[#F3EDE9] flex items-center justify-center gap-1 transition-colors"
              >
                {expandedCol2 ? (
                  <>
                    <span>Thu gọn danh sách</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Xem thêm {filteredInOven.length - 8} đơn nữa</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* CỘT 3: CỐT BÁNH SẴN SÀNG (SPONGE READY)                  */}
        {/* ========================================================= */}
        <section
          onDragEnter={handleDragEnterDecor}
          onDragOver={handleDragOverDecor}
          onDragLeave={handleDragLeaveDecor}
          onDrop={handleDropOnDecor}
          className={`w-full h-full min-h-0 bg-[#FFF8F4] rounded-2xl p-2.5 sm:p-3 shadow-2xs border flex flex-col overflow-hidden transition-all ${
            isDraggingOverCol3
              ? "border-2 border-dashed border-[#2D6A4F] bg-[#FFF8F4] ring-4 ring-[#2D6A4F]/30 scale-[1.005]"
              : "border border-[#7A3E2D]/20"
          }`}
        >
          {/* Header cột cố định */}
          <div className="shrink-0 pb-2 mb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                <h2 className="font-serif font-bold text-sm text-[#2D6A4F] truncate">
                  3. Cốt bánh sẵn sàng (Sponge Ready)
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#2D6A4F] text-white font-bold text-[11px] shadow-2xs tabular-nums shrink-0">
                {filteredReady.length} đơn
              </span>
            </div>

            {/* Ô tìm kiếm nhanh */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-[#71594D]/60" />
              <input
                type="text"
                value={filterCol3}
                onChange={(e) => setFilterCol3(e.target.value)}
                placeholder="Lọc mã đơn / tên bánh..."
                className="w-full pl-7 pr-6 py-1 text-[11px] rounded-lg bg-white border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#2D6A4F]"
              />
              {filterCol3 && (
                <button
                  type="button"
                  onClick={() => setFilterCol3("")}
                  className="absolute right-1.5 top-1.5 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Vùng thả khi kéo thẻ */}
          {isDraggingOverCol3 && (
            <div className="shrink-0 mb-2 p-3 rounded-xl border-2 border-dashed border-[#2D6A4F] bg-[#FFF8F4] flex items-center justify-center gap-2 animate-pulse text-xs text-[#2D6A4F] font-bold">
              <span>Thả thẻ vào đây để hoàn tất nướng &amp; chuyển sang Decor</span>
            </div>
          )}

          {/* Danh sách thẻ cuộn dọc với khoảng cách cố định gap-2.5 */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/40">
            {displayedReady.map(renderCompactCard)}

            {/* Trạng thái rỗng */}
            {filteredReady.length === 0 && (
              <div className="p-4 text-center text-xs text-[#71594D] bg-white/70 rounded-xl border border-dashed border-[#7A3E2D]/20 flex flex-col items-center justify-center gap-1">
                <CheckCircle2 className="w-5 h-5 text-gray-300" />
                <span className="font-medium">Chưa có cốt bánh nào nướng xong</span>
              </div>
            )}

            {/* Nút Xem thêm khi có > 8 đơn */}
            {filteredReady.length > 8 && (
              <button
                type="button"
                onClick={() => setExpandedCol3(!expandedCol3)}
                className="w-full py-1.5 px-2 mt-1 rounded-lg bg-white border border-[#7A3E2D]/20 text-[11px] font-bold text-[#2D6A4F] hover:bg-[#F3EDE9] flex items-center justify-center gap-1 transition-colors"
              >
                {expandedCol3 ? (
                  <>
                    <span>Thu gọn danh sách</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Xem thêm {filteredReady.length - 8} đơn nữa</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>
        </section>
      </div>

      {/* ========================================================= */}
      {/* 3. SIDE DRAWER CHI TIẾT ĐƠN HÀNG (~400px trượt từ phải sang) */}
      {/* ========================================================= */}
      {selectedDrawerTask && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          {/* Backdrop (Click to close) */}
          <div
            className="fixed inset-0 bg-black/35 backdrop-blur-2xs transition-opacity"
            onClick={() => setSelectedDrawerTask(null)}
          />

          {/* Drawer Panel */}
          <aside className="relative w-[400px] max-w-[92vw] h-full bg-[#FFF8F4] shadow-2xl border-l-2 border-[#7A3E2D]/20 flex flex-col z-50 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-4 bg-white border-b border-[#7A3E2D]/20 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="bg-[#4C0816] text-[#FFDEA4] font-mono font-bold text-xs px-2.5 py-1 rounded">
                  {selectedDrawerTask.orderCode}
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${getStatusMeta(selectedDrawerTask.status).colorClass}`}>
                  {getStatusMeta(selectedDrawerTask.status).shortName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDrawerTask(null)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#4C0816] flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs text-[#1D1B19] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/20 [&::-webkit-scrollbar-thumb]:rounded-full">
              {/* Thông tin khách hàng & giờ hẹn */}
              <div className="bg-white p-3 rounded-xl border border-[#7A3E2D]/15 space-y-1.5 shadow-2xs">
                <div className="flex items-center justify-between text-[#71594D] text-[11px]">
                  <span className="flex items-center gap-1 font-bold">
                    <User className="w-3.5 h-3.5" />
                    Khách hàng:
                  </span>
                  <span className="font-bold text-[#280006] text-xs">{selectedDrawerTask.customerName}</span>
                </div>
                <div className="flex items-center justify-between text-[#71594D] text-[11px]">
                  <span className="flex items-center gap-1 font-bold">
                    <Phone className="w-3.5 h-3.5" />
                    Điện thoại:
                  </span>
                  <span className="font-mono text-[#4C0816] font-bold">{selectedDrawerTask.customerPhone}</span>
                </div>
                <div className="flex items-center justify-between text-[#71594D] text-[11px] pt-1 border-t border-[#7A3E2D]/10">
                  <span className="flex items-center gap-1 font-bold text-[#BA1A1A]">
                    <Clock className="w-3.5 h-3.5" />
                    Hẹn giao:
                  </span>
                  <span className="font-bold text-[#BA1A1A]">{selectedDrawerTask.targetHandover}</span>
                </div>
              </div>

              {/* Tên bánh */}
              <div className="bg-white p-3 rounded-xl border border-[#7A3E2D]/15 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                  Tên mẫu bánh nghệ nhân:
                </span>
                <h4 className="font-serif text-base font-bold text-[#280006] mt-0.5 leading-snug">
                  {selectedDrawerTask.cakeTitle}
                </h4>
              </div>

              {/* Quy cách khuôn & cốt bánh */}
              <div className="bg-white p-3 rounded-xl border border-[#7A3E2D]/15 shadow-2xs space-y-2">
                <span className="text-[10px] uppercase font-bold text-[#4C0816] tracking-wider flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  Thông số khuôn &amp; cốt bánh theo tầng:
                </span>
                <div className="space-y-2">
                  {selectedDrawerTask.tiers.map((t) => (
                    <div
                      key={t.tierNumber}
                      className="bg-[#FFF8F4] p-2.5 rounded-lg border border-[#7A3E2D]/20 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-[#4C0816]">
                        <span>Tầng {t.tierNumber}: Khuôn {t.panDiameterCm}cm</span>
                        <span className="bg-[#4C0816] text-[#FFDEA4] px-1.5 py-0.5 rounded text-[10px] font-mono">
                          {t.layersCount} lớp
                        </span>
                      </div>
                      <div className="text-[11px] text-[#1D1B19]">
                        Vị: <strong>{t.flavor}</strong>
                      </div>
                      <div className="text-[10px] text-[#71594D] italic leading-tight">
                        {t.formulaNote}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ghi chú khách hàng */}
              {selectedDrawerTask.customerNote && (
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs space-y-1">
                  <span className="font-bold text-[#B45309] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#C9A45C]" />
                    Ghi chú của khách hàng:
                  </span>
                  <p className="text-[#1D1B19] italic">{selectedDrawerTask.customerNote}</p>
                </div>
              )}

              {/* Lưu ý từ lễ tân / quầy sales */}
              {selectedDrawerTask.frontDeskNote && (
                <div className="bg-red-50 p-3 rounded-xl border border-red-200 text-xs space-y-1">
                  <span className="font-bold text-[#BA1A1A] flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#BA1A1A]" />
                    Lưu ý từ Lễ tân / Bán hàng:
                  </span>
                  <p className="text-[#1D1B19]">{selectedDrawerTask.frontDeskNote}</p>
                </div>
              )}

              {/* Link mở trang chi tiết đầy đủ */}
              <div className="pt-1">
                <Link
                  href={`/kitchen/sponge/${selectedDrawerTask.orderCode.replace("#", "")}`}
                  className="w-full py-2 bg-white hover:bg-[#F3EDE9] border border-[#7A3E2D]/20 text-[#4C0816] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Mở trang thông số đầy đủ (In Pan Collar)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Drawer Footer với nút hành động chính */}
            <div className="p-3.5 bg-white border-t border-[#7A3E2D]/20 flex flex-col gap-2 shrink-0">
              {selectedDrawerTask.status === "WAITING" && (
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
                  className="w-full py-2.5 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-[#FFDEA4]" />
                  <span>Chuyển vào Lò nướng (Vào lò Deck 1)</span>
                </button>
              )}

              {selectedDrawerTask.status === "IN_OVEN" && (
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
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Xác nhận Nướng Xong (Chuyển Trạm Decor)</span>
                </button>
              )}

              {selectedDrawerTask.status === "READY_FOR_DECOR" && (
                <button
                  type="button"
                  onClick={() => {
                    const task = selectedDrawerTask;
                    setSelectedDrawerTask(null);
                    handleViewSlip(task);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#1B4332] text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Xem Phiếu Bàn Giao Decor</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedDrawerTask(null)}
                className="w-full py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#71594D] font-bold text-xs transition-colors cursor-pointer"
              >
                Đóng ngăn kéo (Esc)
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. MODAL XÁC NHẬN CHUYỂN TRẠNG THÁI (YES / NO)            */}
      {/* ========================================================= */}
      {confirmTransferTask && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-lg w-full p-6 shadow-2xl border-2 border-[#C9A45C] flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-base font-bold text-[#280006]">
                    Xác nhận chuyển trạng thái bánh?
                  </h3>
                  <p className="text-[11px] text-[#71594D] font-semibold">
                    Xác nhận di chuyển giữa các cột Kanban
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelNo}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#280006] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Thông tin tóm tắt đơn */}
            <div className="bg-[#FFF8F4] p-3.5 rounded-xl border border-[#7A3E2D]/20 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="bg-[#4C0816] text-[#FFFFFF] font-mono text-xs font-bold px-2 py-0.5 rounded">
                  {confirmTransferTask.task.orderCode}
                </span>
                <span className="text-[11px] font-bold text-[#93000A] bg-[#FFDAD6] px-2 py-0.5 rounded border border-[#FFB4AB]">
                  ⏱ {confirmTransferTask.task.targetHandover}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#71594D] font-bold block">
                  Khách hàng: {confirmTransferTask.task.customerName} ({confirmTransferTask.task.customerPhone})
                </span>
                <h4 className="font-serif text-sm font-bold text-[#280006] leading-tight mt-0.5">
                  {confirmTransferTask.task.cakeTitle}
                </h4>
              </div>
            </div>

            {/* Lộ trình di chuyển & Phân bổ trạm */}
            <div className="bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15 flex items-start gap-2.5">
              <ArrowRightLeft className="w-4 h-4 text-[#7A3E2D] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1 w-full">
                <div className="flex items-center justify-between font-bold text-[#280006]">
                  <span>{getStatusMeta(confirmTransferTask.sourceStatus).shortName}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#C9A45C]" />
                  <span className="text-[#4C0816] underline font-bold">
                    {getStatusMeta(confirmTransferTask.targetStatus).shortName}
                  </span>
                </div>
                <p className="text-[11px] text-[#544243] leading-relaxed pt-0.5">
                  {confirmTransferTask.targetStatus === "IN_OVEN" &&
                    "Đưa bánh vào Buồng Lò 1. Đồng hồ đếm ngược kích hoạt, Live Tracking của khách sẽ cập nhật 'Đang nướng cốt bánh'."}
                  {confirmTransferTask.targetStatus === "READY_FOR_DECOR" &&
                    "Ghi nhận nướng chín hoàn tất. Cốt bánh chuyển sang trạng thái chờ nguội và chuyển giao cho Trạm Decor."}
                  {confirmTransferTask.targetStatus === "WAITING" &&
                    "Trả bánh về hàng đợi chuẩn bị nướng."}
                </p>
              </div>
            </div>

            {/* Hành động: Nút Yes và No */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCancelNo}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#544243] font-bold text-xs cursor-pointer active:scale-95 transition-all"
              >
                No — Giữ nguyên
              </button>
              <button
                type="button"
                onClick={handleConfirmYes}
                className="px-5 py-2 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-[#FFFFFF] font-bold text-xs shadow-md flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 text-[#FFDEA4]" />
                <span>Yes — Xác nhận chuyển ➔</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. MODAL BÁO CÁO SỰ CỐ ĐẾN QUẦY SALES                     */}
      {/* ========================================================= */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-red-200 flex flex-col gap-3 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2 text-[#BA1A1A]">
              <MessageSquareWarning className="w-5 h-5 shrink-0" />
              <h3 className="font-serif text-base font-bold text-[#BA1A1A]">
                Báo cáo Sự cố cho Quầy Thu ngân (NV-BH)
              </h3>
            </div>
            <p className="text-xs text-[#71594D]">
              Cảnh báo sẽ phát tín hiệu âm thanh và hiển thị banner đỏ ưu tiên cao đến Quầy Thu Ngân Sales để phối hợp xử lý.
            </p>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                "Lò Deck 1 chênh lệch nhiệt độ",
                "Hết cốt bánh Chiffon Socola",
                "Mặt cốt bánh bị nứt sau khi nướng",
                "Xin gia hạn thêm 15 phút",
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
              placeholder="Nhập mô tả sự cố chi tiết..."
              className="w-full p-2.5 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSubmitIssue}
                className="px-4 py-1.5 bg-[#BA1A1A] hover:bg-red-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                Gửi cảnh báo ➔
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. MODAL PHIẾU BÀN GIAO DECOR                             */}
      {/* ========================================================= */}
      {isSlipModalOpen && slipTask && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#7A3E2D]/30 flex flex-col gap-3.5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2D6A4F]" />
                <h3 className="font-serif text-sm font-bold text-[#280006]">
                  Phiếu Bàn Giao Cốt Bánh (Decor Handoff Slip)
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

            <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20 text-xs space-y-1.5">
              <div className="flex justify-between font-mono font-bold text-xs text-[#4C0816]">
                <span>MÃ ĐƠN: {slipTask.orderCode}</span>
                <span>GIỜ NGUỘI: {slipTask.cooledTime}</span>
              </div>
              <div>Tên mẫu bánh: <strong>{slipTask.cakeTitle}</strong></div>
              <div>Khách hàng: {slipTask.customerName} ({slipTask.customerPhone})</div>
              <div className="border-t border-dashed border-[#7A3E2D]/20 pt-1.5 text-[11px]">
                Thông số chuyển giao:
                {slipTask.tiers.map((t) => (
                  <div key={t.tierNumber}>
                    • Tầng {t.tierNumber}: {t.panDiameterCm}cm — {t.flavor} ({t.layersCount} lớp)
                  </div>
                ))}
              </div>
              <div className="bg-emerald-50 text-emerald-800 p-1.5 rounded border border-emerald-200 font-semibold text-[11px] mt-1">
                Trạng thái: Trạm Decor Bay 2 đã tiếp nhận. Sẵn sàng phết kem &amp; trang trí.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="px-3.5 py-1.5 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#7A3E2D]/20 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In Phiếu</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="px-4 py-1.5 bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
