"use client";

import React, { useState, useEffect } from "react";
import { decoratorService } from "@/services/decoratorService";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QaModal from "@/components/Decorator/QaModal";
import {
  ExternalLink,
  Schedule,
  Layers,
  Palette,
  Celebration,
  Savings,
  ArrowForward,
  PhotoCamera,
  Sync,
  Verified,
  TaskAlt,
  ReceiptLong,
  Inventory2,
  Warning,
  Close,
  CheckCircle,
  Timer,
  Cake,
  ExpandMore,
  ExpandLess,
  GripVertical,
} from "@/components/Decorator/Icons";

interface CakeTask {
  id: string;
  code: string;
  status: "received" | "in_progress" | "qa_complete";
  customerName: string;
  customerPhone?: string;
  cakeName: string;
  dueTime: string;
  dueTagType: "urgent" | "normal" | "secondary";
  ratio?: string;
  sketchUrl?: string;
  specs: string[];
  boardLettering?: {
    text: string;
    style?: string;
  };
  accents?: string;
  turntable?: {
    bay: string;
    elapsed: string;
  };
  qaPhotos?: {
    turntableUrl: string;
    boxUrl: string;
    approvedAt: string;
  };
}

const INITIAL_TASKS: CakeTask[] = [
  // Column 1: Sponge Received
  {
    id: "CC-2609-881",
    code: "#CC-2609-881",
    status: "received",
    customerName: "Thạch Hoài Trang",
    customerPhone: "0905 123 456",
    cakeName: "2-Tier Custom Birthday Showstopper",
    dueTime: "Due: 14:00 Today",
    dueTagType: "urgent",
    ratio: "Ratio: 22cm + 16cm",
    sketchUrl:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
    specs: [
      "2 Tiers: 22cm Base + 16cm Top (Sponge Leveled)",
      "Pastel Blush Pink Whipped Buttercream",
    ],
    boardLettering: {
      text: "“Happy 5th Birthday An”",
      style: "Pastel Buttercream cursive",
    },
    accents: "1 Gold Acrylic Topper • 1 Number 5 Candle",
  },
  {
    id: "CC-2609-883",
    code: "#CC-2609-883",
    status: "received",
    customerName: "Lê Minh Anh",
    customerPhone: "0914 882 190",
    cakeName: "3-Tier Stack Ceremony Cake",
    dueTime: "Due: 14:30 Today",
    dueTagType: "secondary",
    specs: [
      "24cm + 18cm + 12cm • Earl Grey Chiffon",
      "Delicate Floral Buttercream Ruffles",
    ],
    accents: "Edible Pressed Flowers • Silk Ribbon",
  },
  {
    id: "CC-2609-884",
    code: "#CC-2609-884",
    status: "received",
    customerName: "Đặng Thị Hải",
    cakeName: "18cm Japanese Strawberry Bento",
    dueTime: "Due: 15:15 Today",
    dueTagType: "normal",
    specs: [
      "18cm Pan • Soft Pink Crumb",
      "Hand-piped strawberry cream lettering",
    ],
  },

  // Column 2: Decorating in Progress
  {
    id: "CC-2609-876",
    code: "#CC-2609-876",
    status: "in_progress",
    customerName: "Võ Hoàng Yến",
    cakeName: "Japanese Uji Matcha Chiffon (20cm Round)",
    dueTime: "Due in 45 mins • 13:15",
    dueTagType: "urgent",
    specs: ["Single Tier 20cm", "Pure Uji Matcha Crumb + Mascarpone Frosting"],
    boardLettering: {
      text: "“Chúc Mừng Sinh Nhật Mẹ Yêu”",
      style: "White Buttercream Cursive • Lower Rim",
    },
    turntable: {
      bay: "Turntable 02 Active",
      elapsed: "38m",
    },
  },
  {
    id: "CC-2609-879",
    code: "#CC-2609-879",
    status: "in_progress",
    customerName: "Đinh Văn Hùng",
    cakeName: "Pure Vanilla Chiffon Duo (16cm + 20cm)",
    dueTime: "Due in 1h 15m (13:45)",
    dueTagType: "secondary",
    specs: ["2-Tier Stack • Vanilla Bean Buttercream"],
    boardLettering: {
      text: "“Happy Sweet 16 Jenny”",
      style: "Baby Blue Pipings",
    },
    turntable: {
      bay: "Turntable 03 Active",
      elapsed: "14m",
    },
  },

  // Column 3: QA Complete
  {
    id: "CC-2609-872",
    code: "#CC-2609-872",
    status: "qa_complete",
    customerName: "Phạm Thuỳ Chi",
    cakeName: "Valrhona Chocolate Sponge (20cm)",
    dueTime: "Passed QA at 10:45 AM",
    dueTagType: "normal",
    specs: ["20cm Sponge • Glossy Dark Chocolate Ganache Drip"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "10:45 AM",
    },
  },
  {
    id: "CC-2609-874",
    code: "#CC-2609-874",
    status: "qa_complete",
    customerName: "Nguyễn Quốc Bảo",
    cakeName: "Strawberry Chiffon Bento (16cm)",
    dueTime: "Passed QA at 10:15 AM",
    dueTagType: "normal",
    specs: ["16cm Bento • Minimalist Korean Piping"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "10:15 AM",
    },
  },
];

export default function DecorBoardView() {
  const router = useRouter();
  const [tasks, setTasks] = useState<CakeTask[]>(INITIAL_TASKS);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchLiveTasks = async () => {
      try {
        const live = await decoratorService.fetchTasks();
        if (mounted && live && live.length > 0) {
          setTasks(live);
        }
      } catch (err) {
        console.warn("[DecoratorBoard] Error loading tasks:", err);
      }
    };
    fetchLiveTasks();
    return () => {
      mounted = false;
    };
  }, []);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const live = await decoratorService.fetchTasks();
      if (live && live.length > 0) {
        setTasks(live);
        showToast("✓ Đã đồng bộ danh sách bánh từ CSDL xưởng!");
      } else {
        showToast("Bảng trang trí đã ở trạng thái mới nhất.");
      }
    } catch {
      showToast("Không thể kết nối đến máy chủ.");
    } finally {
      setIsSyncing(false);
    }
  };
  const [activeModalOrder, setActiveModalOrder] = useState<CakeTask | null>(null);
  const [activeSlipOrder, setActiveSlipOrder] = useState<CakeTask | null>(null);
  const [confirmTransferTask, setConfirmTransferTask] = useState<CakeTask | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [isDraggingOverProgress, setIsDraggingOverProgress] = useState(false);
  const [isDraggingOverQa, setIsDraggingOverQa] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isArchiveExpanded, setIsArchiveExpanded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const receivedTasks = tasks.filter((t) => t.status === "received");
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
  const qaCompleteTasks = tasks.filter((t) => t.status === "qa_complete");

  const handleDragStart = (e: React.DragEvent, task: CakeTask) => {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedTaskId(task.id);
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setIsDraggingOverProgress(false);
    setIsDraggingOverQa(false);
  };

  // Drag over Column 2 (In Progress)
  const handleDragOverProgress = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverProgress) {
      setIsDraggingOverProgress(true);
    }
  };

  const handleDragLeaveProgress = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggingOverProgress(false);
    }
  };

  const handleDropOnProgress = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOverProgress(false);
    const taskId = e.dataTransfer.getData("text/plain");
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;

    if (found.status === "received") {
      // Open confirmation pop-up modal!
      setConfirmTransferTask(found);
    }
    setDraggedTaskId(null);
  };

  // Drag over Column 3 (QA Complete)
  const handleDragOverQa = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverQa) {
      setIsDraggingOverQa(true);
    }
  };

  const handleDragLeaveQa = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggingOverQa(false);
    }
  };

  const handleDropOnQa = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOverQa(false);
    const taskId = e.dataTransfer.getData("text/plain");
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;

    if (found.status === "in_progress") {
      // Chuyển trực tiếp sang giao diện to chính Nghiệm thu QA!
      router.push(`/decorator/qa/${found.id}`);
    } else if (found.status === "received") {
      showToast("Vui lòng nhận và trang trí bánh ở cột 2 trước khi chuyển sang Nghiệm thu QA!");
    }
    setDraggedTaskId(null);
  };

  const handleStartDecorating = async (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "in_progress",
              turntable: { bay: "Turntable 02 Active", elapsed: "Just now" },
            }
          : t
      )
    );
    showToast("Đang nhận ca vào trạm xoay...");
    try {
      const res = await decoratorService.startDecorating(taskId);
      if (res.success) {
        showToast("✓ Đã nhận bánh vào trạm xoay trang trí Bay 2!");
      } else {
        showToast("Lưu ý: " + res.message);
      }
    } catch {
      showToast("Đã ghi nhận nhận bánh cục bộ.");
    }
  };

  const handleOpenQaModal = (task: CakeTask) => {
    // Chuyển sang giao diện to chính Nghiệm thu QA
    router.push(`/decorator/qa/${task.id}`);
  };

  const handleConfirmQaPass = async (
    orderId?: string,
    note?: string,
    photo1?: string,
    photo2?: string
  ) => {
    const targetId = orderId || activeModalOrder?.id;
    if (!targetId) return;

    const cakePic =
      photo1 ||
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBzG7giCg6L5u76Esn2P2MPZf4PUOYrMuviy1jR8EhKZi0smhvXgFEopus-UKS87GWQaWmUfXzxGFnGKTnQ8mbeRUksieFbF3F-qwLKWsvD3aExigzGomAafXXzTrLc5w5pS73bbWYW37aewNe45BhDOr3y5MUqrsaGz2WcY_aIclvKIFPIF4svjerMMXwtcYpi0nOZXuzMGjnLGmkS_np6FyRCi3M14_9WIIfd-ga-6Dhbm2MEQOE";
    const boxPic =
      photo2 ||
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBihp-zZ-ipz917F690Ho65N_nGESvJmoxjbeBxuBaFB9Iv9_Vg68ZCjypjrESRm8Jo0FFLgQ_35mxpfkfPsPcWyu8XeAia_JcziI0QWNO8HztwrYmCTznZOSZjUrGZWnPTxpCNx52Ae5Ntan5nv187wCJVllFeil5ANDErgXuT-56_2fyMPW84CMDx3gP5Nt3nnJhCf3xVdtcddPB58a84qkX4hmUbq67oxBEseQFPiyCBiTK97kg";

    const approvedTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setTasks((prev) =>
      prev.map((t) =>
        t.id === targetId
          ? {
              ...t,
              status: "qa_complete",
              dueTime: `Passed QA at ${approvedTime}`,
              qaPhotos: {
                turntableUrl: cakePic,
                boxUrl: boxPic,
                approvedAt: approvedTime,
              },
            }
          : t
      )
    );
    setActiveModalOrder(null);
    showToast("Đang lưu hồ sơ nghiệm thu QA...");

    try {
      const res = await decoratorService.submitQaInspection({
        taskId: targetId,
        cakePicUrl: cakePic,
        boxPicUrl: boxPic,
        notes: note,
      });
      if (res.success) {
        showToast("✓ QA Gate Passed! Đã xác nhận 2 ảnh và bàn giao sang Dispatch!");
      } else {
        showToast("Lưu ý: " + res.message);
      }
    } catch {
      showToast("✓ Đã ghi nhận nghiệm thu!");
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 font-sans text-[#1D1B19]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#280006] text-[#FFF8F4] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-[#C9A45C] animate-bounce">
          <CheckCircle className="w-5 h-5 text-[#C9A45C]" />
          <span className="text-sm font-bold">{toastMessage}</span>
        </div>
      )}

      {/* TOP ATELIER HEADER BAR (Match Google Stitch GD-35 Layout) */}
      <header className="w-full bg-[#FFFFFF] rounded-2xl px-6 py-4 shadow-sm border border-[#7A3E2D]/15 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Left Brand & Station Details */}
        <div className="flex flex-col">
          <span className="text-[11px] uppercase font-bold text-[#71594D] tracking-widest block">
            CUSTOMCAKEAI ATELIER • CAKE DECORATION WORKSHOP (NV-DECOR)
          </span>
          <h1 className="font-headline text-2xl font-bold text-[#280006] mt-0.5">
            Da Nang Atelier Central — Decoration Bay 2
          </h1>
          <div className="inline-flex items-center gap-2 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-semibold text-[#544243]">
              Station D-02 • Turntable Workbench
            </span>
          </div>
        </div>

        {/* Center Live Production Status */}
        <div className="bg-[#F9F2EE] px-4 py-2.5 rounded-xl border border-[#7A3E2D]/20 flex items-center gap-3 text-xs font-bold text-[#1D1B19] shadow-inner whitespace-nowrap overflow-x-auto">
          <span className="w-2.5 h-2.5 rounded-full bg-[#4C0816]"></span>
          <span>{receivedTasks.length} Sponge Received</span>
          <span className="text-[#877273]">•</span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#E8C176]"></span>
          <span>{inProgressTasks.length} In Progress</span>
          <span className="text-[#877273]">•</span>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-700"></span>
          <span>{qaCompleteTasks.length} QA Completed</span>
        </div>

        {/* Right Authenticated Decorator Identity & Session Actions */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <div className="bg-[#F9F2EE] rounded-xl px-3.5 py-1.5 flex items-center gap-2.5 border border-[#7A3E2D]/20 shadow-sm">
            <div className="w-9 h-9 rounded-full bg-[#280006] text-[#FFDEA4] flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
              LA
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-xs font-bold text-[#1D1B19]">Lê Thị Lan Anh</span>
              <span className="text-[11px] font-semibold text-[#71594D]">
                Cake Decorator [NV-DECOR] • ID #DEC-01
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#4C0816] font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm whitespace-nowrap border border-[#7A3E2D]/20 active:translate-y-0.5"
            title="Đồng bộ danh sách ca làm từ CSDL"
          >
            <Sync className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
            <span>{isSyncing ? "Đang đồng bộ..." : "Đồng bộ CSDL"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm whitespace-nowrap border border-[#FFB4AB]"
          >
            <Warning className="w-4 h-4" />
            <span>Report Issue to Sales</span>
          </button>
        </div>
      </header>

      {/* MAIN 3-COLUMN KANBAN BOARD */}
      <main className="grid grid-cols-1 lg:grid-cols-3 gap-5 w-full items-start">
        {/* ========================================================= */}
        {/* COLUMN 1: SPONGE RECEIVED */}
        {/* ========================================================= */}
        <div className="w-full min-w-0 flex flex-col gap-4 bg-[#F9F2EE] rounded-2xl p-4 shadow-sm border border-[#7A3E2D]/15">
          {/* Header */}
          <div className="flex items-center justify-between pb-1 border-b border-[#7A3E2D]/10">
            <div className="flex items-center gap-2">
              <Cake className="w-5 h-5 text-[#4C0816]" />
              <h2 className="font-headline text-lg font-bold text-[#280006]">
                Sponge Received
              </h2>
            </div>
            <div className="w-7 h-7 rounded-full bg-[#4C0816] text-[#FFFFFF] font-bold text-xs flex items-center justify-center shadow-sm">
              {receivedTasks.length}
            </div>
          </div>
          <span className="text-xs text-[#71594D] -mt-2 block font-medium">
            Ready from kitchen staging bay
          </span>

          {/* Cards List */}
          <div className="flex flex-col gap-4">
            {receivedTasks.map((task) => (
              <div
                key={task.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, task)}
                onDragEnd={handleDragEnd}
                className={`w-full bg-[#FFFFFF] rounded-xl p-4 shadow-sm border ${
                  draggedTaskId === task.id
                    ? "opacity-40 scale-95 border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4]"
                    : "border-[#7A3E2D]/20 hover:border-[#7A3E2D] hover:shadow-md hover:-translate-y-0.5"
                } cursor-grab active:cursor-grabbing flex flex-col gap-3 relative transition-all select-none group`}
              >
                {/* Real Kanban Drag Grip Header */}
                <div className="flex items-center justify-between text-xs text-[#71594D] bg-[#F9F2EE] px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/15 group-hover:bg-[#F3EDE9] transition-colors">
                  <div className="flex items-center gap-1.5 font-bold text-[#4C0816]">
                    <GripVertical className="w-4 h-4 text-[#C9A45C] group-hover:text-[#4C0816]" />
                    <span className="text-[11px]">Kéo thẻ này sang cột 2 để nhận bánh</span>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#C9A45C] bg-[#280006] text-[#FFDEA4] px-1.5 py-0.5 rounded shadow-sm">
                    KANBAN
                  </span>
                </div>

                {/* Header row */}
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/decorator/cake/${task.id}`}
                    draggable={false}
                    className="bg-[#4C0816] text-[#FFFFFF] hover:bg-[#280006] text-xs font-bold px-2.5 py-1 rounded-md transition-colors flex items-center gap-1 shadow-sm"
                  >
                    <span>{task.code}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>

                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap flex items-center gap-1 ${
                      task.dueTagType === "urgent"
                        ? "bg-[#FFDAD6] text-[#93000A] border border-[#FFB4AB]"
                        : task.dueTagType === "secondary"
                        ? "bg-[#FDDCCC] text-[#785F53] border border-[#DFC0B1]"
                        : "bg-[#E8E1DD] text-[#544243]"
                    }`}
                  >
                    <Schedule className="w-3 h-3" />
                    <span>{task.dueTime}</span>
                  </span>
                </div>

                {/* Customer & Cake Title */}
                <div>
                  <span className="text-xs font-semibold text-[#71594D] block">
                    Customer: {task.customerName}{" "}
                    {task.customerPhone && `(${task.customerPhone})`}
                  </span>
                  <h3 className="font-headline text-base font-bold text-[#280006] leading-snug mt-0.5">
                    {task.cakeName}
                  </h3>
                </div>

                {/* 2D Approved Blueprint Thumbnail Box (if present) */}
                {task.sketchUrl && (
                  <div className="relative w-full h-36 sm:h-40 rounded-xl overflow-hidden bg-[#F3EDE9] flex items-center justify-center border border-[#7A3E2D]/20 shadow-inner group">
                    <img
                      src={task.sketchUrl}
                      alt="Cake concept sketch"
                      draggable={false}
                      style={{ pointerEvents: "none" }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 left-2 bg-[#FFF8F4]/95 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] font-bold text-[#4C0816] flex items-center gap-1 shadow">
                      <Verified className="w-3 h-3 text-[#C9A45C]" />
                      <span>Approved 2D Sketch</span>
                    </div>
                    {task.ratio && (
                      <div className="absolute bottom-2 right-2 bg-[#280006]/90 text-[#FFF8F4] px-2 py-0.5 rounded text-[11px] font-bold shadow">
                        {task.ratio}
                      </div>
                    )}
                  </div>
                )}

                {/* Specifications Box */}
                <div className="bg-[#F3EDE9] p-3 rounded-lg text-xs space-y-1.5 text-[#1D1B19] border border-[#7A3E2D]/10">
                  {task.specs.map((spec, i) => (
                    <div key={i} className="flex items-center gap-1.5 font-medium">
                      <Layers className="w-3.5 h-3.5 text-[#71594D] shrink-0" />
                      <span>{spec}</span>
                    </div>
                  ))}

                  {task.boardLettering && (
                    <div className="pt-1 border-t border-[#7A3E2D]/10">
                      <span className="text-[#71594D] font-bold uppercase text-[10px] block">
                        Board Lettering:
                      </span>
                      <span className="font-headline italic font-bold text-[#4C0816] text-sm block">
                        {task.boardLettering.text}
                      </span>
                    </div>
                  )}

                  {task.accents && (
                    <div className="flex items-center gap-1.5 pt-0.5 font-medium">
                      <Celebration className="w-3.5 h-3.5 text-[#71594D] shrink-0" />
                      <span>Accents: {task.accents}</span>
                    </div>
                  )}

                  {/* Artisanal Quality Flag */}
                  <div className="bg-[#D8F3DC]/60 text-[#2D6A4F] p-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm mt-1.5 border border-[#B7E4C7]">
                    <Verified className="w-4 h-4 text-[#2D6A4F] shrink-0" />
                    <span>Pure French Cream &amp; Fresh Fruit Decor</span>
                  </div>
                </div>

                {/* Action Button: Opens Confirmation Pop-up */}
                <button
                  type="button"
                  onClick={() => setConfirmTransferTask(task)}
                  className="min-h-[46px] w-full bg-[#280006] hover:bg-[#4C0816] text-[#FFFFFF] rounded-xl font-bold text-sm shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                >
                  <span>Start Decorating (Nhận bánh)</span>
                  <ArrowForward className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 2: DECORATING IN PROGRESS (DROP TARGET) */}
        {/* ========================================================= */}
        <div
          onDragOver={handleDragOverProgress}
          onDragLeave={handleDragLeaveProgress}
          onDrop={handleDropOnProgress}
          className={`w-full min-w-0 min-h-[580px] flex flex-col gap-4 bg-[#F9F2EE] rounded-2xl p-4 shadow-sm border transition-all ${
            isDraggingOverProgress
              ? "border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] ring-4 ring-[#FFDEA4]/50 scale-[1.01]"
              : "border-[#7A3E2D]/15"
          }`}
          id="column-progress"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-1 border-b border-[#7A3E2D]/10">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-[#C9A45C]" />
              <h2 className="font-headline text-lg font-bold text-[#280006]">
                Decorating in Progress
              </h2>
            </div>
            <div className="w-7 h-7 rounded-full bg-[#FFDEA4] text-[#261900] font-bold text-xs flex items-center justify-center shadow-sm">
              {inProgressTasks.length}
            </div>
          </div>
          <span className="text-xs text-[#71594D] -mt-2 block font-medium">
            Currently staged on Bay 2 turntable • Kéo thẻ sang Cột 3 để nghiệm thu QA
          </span>

          {/* Dedicated Visual Drop Slot (Kanban Ghost Placeholder) */}
          {isDraggingOverProgress && (
            <div className="w-full min-h-[140px] rounded-2xl border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] flex flex-col items-center justify-center gap-2 p-4 animate-pulse shadow-md">
              <div className="w-10 h-10 rounded-full bg-[#FFDEA4] flex items-center justify-center text-[#7A3E2D]">
                <Palette className="w-5 h-5" />
              </div>
              <span className="text-sm font-bold text-[#280006]">
                Thả thẻ vào đây để nhận cốt bánh vào Bàn xoay
              </span>
              <span className="text-xs text-[#71594D] text-center font-medium">
                Pop-up xác nhận phân công Bay 2 sẽ tự động bật lên!
              </span>
            </div>
          )}

          {/* Cards List */}
          <div className="flex flex-col gap-4">
            {inProgressTasks.map((task) => (
              <div
                key={task.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, task)}
                onDragEnd={handleDragEnd}
                className={`w-full bg-[#FFFFFF] rounded-xl p-4 shadow-md border-2 ${
                  draggedTaskId === task.id
                    ? "opacity-40 scale-95 border-dashed border-emerald-500 bg-emerald-50/50"
                    : "border-[#7A3E2D] hover:shadow-lg hover:-translate-y-0.5"
                } cursor-grab active:cursor-grabbing relative flex flex-col gap-3 transition-all select-none group`}
              >
                {/* Real Kanban Drag Grip Header */}
                <div className="flex items-center justify-between text-xs text-[#71594D] bg-[#F9F2EE] px-2.5 py-1.5 rounded-lg border border-[#7A3E2D]/15 group-hover:bg-[#F3EDE9] transition-colors">
                  <div className="flex items-center gap-1.5 font-bold text-[#280006]">
                    <GripVertical className="w-4 h-4 text-[#7A3E2D]" />
                    <span className="text-[11px]">Kéo sang Cột 3 khi hoàn tất để mở QA</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#2D6A4F] bg-[#D8F3DC] px-1.5 py-0.5 rounded">
                    BAY 2 ACTIVE
                  </span>
                </div>

                {/* Header row */}
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/decorator/cake/${task.id}`}
                    draggable={false}
                    className="bg-[#280006] text-[#FFFFFF] text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 shadow-sm"
                  >
                    <span>{task.code}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <span className="bg-[#FFDEA4] text-[#261900] px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 border border-[#C9A45C]">
                    <span className="w-2 h-2 rounded-full bg-[#7A3E2D] animate-ping"></span>
                    <span>Piping Frosting</span>
                  </span>
                </div>

                {/* Customer & Cake Title */}
                <div>
                  <span className="text-xs font-semibold text-[#71594D] block">
                    Customer: {task.customerName}
                  </span>
                  <h3 className="font-headline text-base font-bold text-[#280006] leading-snug mt-0.5">
                    {task.cakeName}
                  </h3>
                </div>

                {/* Due Countdown Indicator */}
                <div className="bg-[#FFDAD6] text-[#93000A] px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1 w-fit border border-[#FFB4AB]">
                  <Timer className="w-3.5 h-3.5" />
                  <span>{task.dueTime}</span>
                </div>

                {/* Board Lettering Reference Box */}
                {task.boardLettering && (
                  <div className="bg-[#EEE7E3] p-3 rounded-lg text-xs space-y-1 border border-[#7A3E2D]/20">
                    <span className="text-[10px] uppercase tracking-wider text-[#71594D] font-bold block">
                      BOARD LETTERING COPY
                    </span>
                    <span className="font-headline text-base italic font-bold text-[#280006] block leading-tight">
                      {task.boardLettering.text}
                    </span>
                    {task.boardLettering.style && (
                      <span className="text-[11px] text-[#544243] block">
                        {task.boardLettering.style}
                      </span>
                    )}
                  </div>
                )}

                {/* Turntable Live Indicator */}
                {task.turntable && (
                  <div className="flex items-center justify-between px-3 py-2 bg-[#F9F2EE] rounded-lg text-xs border border-[#7A3E2D]/15 shadow-inner">
                    <div className="flex items-center gap-1.5 font-bold text-[#1D1B19]">
                      <Sync className="w-4 h-4 text-[#7A3E2D] animate-spin" />
                      <span>{task.turntable.bay}</span>
                    </div>
                    <span className="text-xs font-bold text-[#71594D]">
                      Elapsed: {task.turntable.elapsed}
                    </span>
                  </div>
                )}

                {/* Touch Action CTA */}
                <div className="flex flex-col gap-1.5 mt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenQaModal(task)}
                    className="min-h-[48px] w-full bg-[#FFDEA4] hover:bg-[#E8C176] text-[#261900] rounded-xl font-bold text-sm shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 border border-[#C9A45C]"
                  >
                    <PhotoCamera className="w-5 h-5 text-[#7A3E2D]" />
                    <span>Decoration Finished • Take QA Photos</span>
                  </button>
                  <span className="text-[11px] text-[#71594D] text-center font-medium">
                    Tapping opens camera to capture 2 mandatory QA photos
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ========================================================= */}
        {/* COLUMN 3: DECORATED & VERIFIED (QA COMPLETE - DROP TARGET) */}
        {/* ========================================================= */}
        <div
          onDragOver={handleDragOverQa}
          onDragLeave={handleDragLeaveQa}
          onDrop={handleDropOnQa}
          className={`w-full min-w-0 min-h-[580px] flex flex-col gap-4 bg-[#F9F2EE] rounded-2xl p-4 shadow-sm border transition-all ${
            isDraggingOverQa
              ? "border-2 border-dashed border-emerald-500 bg-emerald-50/60 ring-4 ring-emerald-200 scale-[1.01]"
              : "border-[#7A3E2D]/15"
          }`}
          id="column-qa"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-1 border-b border-[#7A3E2D]/10">
            <div className="flex items-center gap-2">
              <Verified className="w-5 h-5 text-emerald-700" />
              <h2 className="font-headline text-lg font-bold text-[#280006]">
                Decorated &amp; Verified
              </h2>
            </div>
            <div className="w-7 h-7 rounded-full bg-emerald-800 text-[#FFF8F4] font-bold text-xs flex items-center justify-center shadow-sm">
              {qaCompleteTasks.length}
            </div>
          </div>
          <span className="text-xs text-[#71594D] -mt-2 block font-medium">
            Quality verified • Handed over to dispatch
          </span>

          {/* Dedicated Visual Drop Slot for Column 3 */}
          {isDraggingOverQa && (
            <div className="w-full min-h-[140px] rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 flex flex-col items-center justify-center gap-2 p-4 animate-pulse shadow-md">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-800">
                <PhotoCamera className="w-5 h-5" />
              </div>
              <span className="text-sm font-bold text-emerald-950">
                Thả thẻ vào đây để mở Cổng Chụp ảnh QA
              </span>
              <span className="text-xs text-emerald-800 text-center font-medium">
                Nghiệm thu 2 góc chụp bắt buộc trước khi bàn giao cho Shipper
              </span>
            </div>
          )}

          {/* Cards List */}
          <div className="flex flex-col gap-4">
            {qaCompleteTasks.map((task) => (
              <div
                key={task.id}
                className="w-full bg-[#FFFFFF] rounded-xl p-4 shadow-sm border border-[#7A3E2D]/20 flex flex-col gap-3 relative"
              >
                {/* Header row */}
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/decorator/cake/${task.id}`}
                    className="bg-[#F3EDE9] text-[#280006] text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1 border border-[#7A3E2D]/20 hover:bg-[#E8E1DD]"
                  >
                    <span>{task.code}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                  <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap flex items-center gap-1 border border-emerald-200">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{task.dueTime}</span>
                  </span>
                </div>

                {/* Customer & Cake Title */}
                <div>
                  <span className="text-xs font-semibold text-[#71594D] block">
                    Customer: {task.customerName}
                  </span>
                  <h3 className="font-headline text-base font-bold text-[#280006] leading-snug mt-0.5">
                    {task.cakeName}
                  </h3>
                </div>

                {/* Dual QA Photo Preview Grid (UNIFORM 4:3 RATIO) */}
                {task.qaPhotos && (
                  <div className="grid grid-cols-2 gap-2 w-full mt-0.5">
                    <div className="relative rounded-lg overflow-hidden bg-[#F3EDE9] shadow-inner border border-[#7A3E2D]/15">
                      <img
                        src={task.qaPhotos.turntableUrl}
                        alt="Turntable QA photo"
                        className="w-full h-24 sm:h-28 object-cover"
                      />
                      <div className="absolute bottom-1.5 left-1.5 bg-[#280006]/85 backdrop-blur-sm text-[#FFF8F4] text-[10px] font-bold px-1.5 py-0.5 rounded shadow whitespace-nowrap">
                        ✓ 1. Turntable QA
                      </div>
                    </div>
                    <div className="relative rounded-lg overflow-hidden bg-[#F3EDE9] shadow-inner border border-[#7A3E2D]/15">
                      <img
                        src={task.qaPhotos.boxUrl}
                        alt="Packaged Box QA photo"
                        className="w-full h-24 sm:h-28 object-cover"
                      />
                      <div className="absolute bottom-1.5 left-1.5 bg-[#280006]/85 backdrop-blur-sm text-[#FFF8F4] text-[10px] font-bold px-1.5 py-0.5 rounded shadow whitespace-nowrap">
                        ✓ 2. Packaged Box QA
                      </div>
                    </div>
                  </div>
                )}

                {/* Verification Callout Banner */}
                <div className="bg-emerald-50 text-emerald-900 p-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm border border-emerald-200">
                  <TaskAlt className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>✓ 2 QA Photos Approved • Handed over to Dispatch</span>
                </div>

                {/* Secondary Button */}
                <button
                  type="button"
                  onClick={() => setActiveSlipOrder(task)}
                  className="min-h-[40px] w-full bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#280006] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors border border-[#7A3E2D]/20 shadow-sm"
                >
                  <ReceiptLong className="w-4 h-4 text-[#7A3E2D]" />
                  <span>View QA Certificate &amp; Slip</span>
                </button>
              </div>
            ))}

            {/* Archived Completed Cakes Counter */}
            <div className="p-3 bg-[#FFFFFF] rounded-xl flex flex-col gap-2 border border-[#7A3E2D]/15 shadow-sm w-full">
              <div className="flex items-center justify-between text-xs text-[#544243] font-bold">
                <span className="flex items-center gap-1.5">
                  <Inventory2 className="w-4 h-4 text-[#71594D]" />
                  <span>+3 earlier morning cakes dispatched</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsArchiveExpanded(!isArchiveExpanded)}
                  className="text-[#4C0816] hover:text-[#280006] underline underline-offset-2 flex items-center gap-0.5"
                >
                  <span>{isArchiveExpanded ? "Collapse" : "Expand Archive"}</span>
                  {isArchiveExpanded ? (
                    <ExpandLess className="w-3.5 h-3.5" />
                  ) : (
                    <ExpandMore className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              {isArchiveExpanded && (
                <div className="pt-2 border-t border-[#7A3E2D]/10 flex flex-col gap-1.5 text-xs text-[#71594D]">
                  <div className="flex justify-between py-1 border-b border-dashed border-[#7A3E2D]/15">
                    <span>#CC-2609-865 • Tiramisu Classic (20cm)</span>
                    <span className="font-bold text-emerald-800">Dispatched 08:30</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-dashed border-[#7A3E2D]/15">
                    <span>#CC-2609-868 • Passion Fruit Cheesecake</span>
                    <span className="font-bold text-emerald-800">Dispatched 09:15</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span>#CC-2609-870 • Red Velvet Celebration</span>
                    <span className="font-bold text-emerald-800">Dispatched 09:50</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* BOTTOM SIMPLE STATUS BAR */}
      <footer className="w-full bg-[#FFFFFF] rounded-2xl px-6 py-3.5 shadow-sm border border-[#7A3E2D]/15 flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-[#71594D]">
        <div className="flex items-center gap-2 flex-wrap text-center md:text-left">
          <span className="font-bold text-[#4C0816]">💻 CustomCakeAI Decor Workstation</span>
          <span>•</span>
          <span>Authenticated: Lê Thị Lan Anh (ID #DEC-01)</span>
          <span>•</span>
          <span className="text-emerald-700 font-semibold">
            Real-time Sync with Kitchen &amp; Dispatch
          </span>
        </div>
        <div className="font-semibold text-[#544243] flex items-center gap-1 whitespace-nowrap">
          <span>Station D-02 • Da Nang Atelier Central (439 Phan Châu Trinh)</span>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* MODAL 0: CONFIRM TRANSFER TO TURNTABLE POP-UP */}
      {/* ========================================================= */}
      {confirmTransferTask && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-lg w-full p-6 shadow-2xl border-2 border-[#C9A45C] flex flex-col gap-5 animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow">
                  <Palette className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-headline text-lg font-bold text-[#280006]">
                    Xác nhận nhận cốt bánh vào Bàn xoay?
                  </h3>
                  <p className="text-xs text-[#71594D] font-semibold">
                    Chuyển sang trạng thái Decorating in Progress
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTransferTask(null)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#280006] flex items-center justify-center transition-colors"
              >
                <Close className="w-5 h-5" />
              </button>
            </div>

            {/* Order Summary Box */}
            <div className="bg-[#FFF8F4] p-4 rounded-2xl border border-[#7A3E2D]/20 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="bg-[#4C0816] text-[#FFFFFF] font-mono text-xs font-bold px-2.5 py-1 rounded">
                  {confirmTransferTask.code}
                </span>
                <span className="text-xs font-bold text-[#93000A] bg-[#FFDAD6] px-2 py-0.5 rounded border border-[#FFB4AB]">
                  {confirmTransferTask.dueTime}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#71594D] font-bold block">
                  Khách hàng: {confirmTransferTask.customerName}
                </span>
                <h4 className="font-headline text-base font-bold text-[#280006] leading-tight mt-0.5">
                  {confirmTransferTask.cakeName}
                </h4>
              </div>
              <div className="text-xs text-[#544243] space-y-1 pt-1 border-t border-[#7A3E2D]/10">
                {confirmTransferTask.specs.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7A3E2D]"></span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Station assignment details */}
            <div className="bg-[#F9F2EE] p-3.5 rounded-xl border border-[#7A3E2D]/15 flex items-start gap-3">
              <Sync className="w-5 h-5 text-[#7A3E2D] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <span className="font-bold text-[#280006] block">
                  Bàn xoay tiếp nhận: Turntable 02 (Bay 2 - Nghệ nhân Lê Thị Lan Anh)
                </span>
                <p className="text-[#544243] leading-relaxed">
                  Hệ thống sẽ bắt đầu đếm thời gian thực hiện, đồng thời tự động cập nhật tiến độ
                  sang màn hình Khách hàng (Đang trang trí) và màn hình Quầy Sales.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTransferTask(null)}
                className="px-5 py-2.5 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#544243] font-bold text-xs"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  handleStartDecorating(confirmTransferTask.id);
                  setConfirmTransferTask(null);
                }}
                className="px-6 py-2.5 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-[#FFFFFF] font-bold text-xs shadow-md flex items-center gap-2 active:scale-95 transition-all"
              >
                <CheckCircle className="w-4 h-4 text-[#FFDEA4]" />
                <span>Xác nhận nhận bánh &amp; Bắt đầu trang trí</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: FULL STITCH GD-37 QA MODAL */}
      {/* ========================================================= */}
      <QaModal
        order={activeModalOrder}
        isOpen={!!activeModalOrder}
        onClose={() => setActiveModalOrder(null)}
        onConfirmSuccess={(orderId, note) => handleConfirmQaPass(orderId, note)}
      />

      {/* ========================================================= */}
      {/* MODAL 2: VIEW QA CERTIFICATE & DELIVERY SLIP */}
      {/* ========================================================= */}
      {activeSlipOrder && (
        <div className="fixed inset-0 z-50 bg-[#280006]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-lg w-full p-6 shadow-2xl border-2 border-[#7A3E2D]/30 flex flex-col gap-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2">
                <ReceiptLong className="w-5 h-5 text-[#4C0816]" />
                <h3 className="font-headline text-lg font-bold text-[#280006]">
                  Phiếu QA Hoàn thiện &bull; {activeSlipOrder.code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#280006] flex items-center justify-center"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#71594D]">Khách hàng:</span>
                <span className="font-bold text-[#280006]">{activeSlipOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Mẫu bánh:</span>
                <span className="font-bold text-[#280006]">{activeSlipOrder.cakeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Nghệ nhân thực hiện:</span>
                <span className="font-bold text-[#4C0816]">Lê Thị Lan Anh (NV-DECOR)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Trạng thái QA:</span>
                <span className="font-bold text-emerald-800">
                  {activeSlipOrder.dueTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Điểm giao tiếp tiếp theo:</span>
                <span className="font-bold text-[#280006]">Cửa giao bánh Dispatch</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="px-5 py-2 rounded-xl bg-[#280006] text-[#FFFFFF] font-bold text-xs"
              >
                Đóng phiếu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: REPORT ISSUE TO SALES */}
      {/* ========================================================= */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#280006]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-[#FFB4AB] flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#FFB4AB]">
              <div className="flex items-center gap-2 text-[#93000A]">
                <Warning className="w-5 h-5" />
                <h3 className="font-headline text-lg font-bold">
                  Báo cáo Sự cố cho Nhân viên Sales
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#544243]">
              Gửi cảnh báo tức thì đến quầy NV-BH nếu phát hiện sai lệch bạt bánh, thiếu phụ kiện
              topper/nến, hoặc cần xác nhận lại yêu cầu khách hàng.
            </p>

            <textarea
              rows={3}
              placeholder="Nhập nội dung sự cố tại trạm Decor..."
              className="w-full p-3 rounded-xl border border-[#7A3E2D]/30 text-xs focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#544243] font-bold text-xs"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReportModalOpen(false);
                  showToast("Đã gửi cảnh báo sự cố đến quầy Sales!");
                }}
                className="px-5 py-2 rounded-xl bg-[#BA1A1A] text-[#FFFFFF] font-bold text-xs shadow-md"
              >
                Gửi cảnh báo ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
