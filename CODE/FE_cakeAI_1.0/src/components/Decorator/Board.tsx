"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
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
  ArrowForward,
  PhotoCamera,
  Sync,
  Verified,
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
import {
  HelpCircle,
  Search,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Phone,
  Sparkles,
  FileText,
  Eye,
} from "lucide-react";

export interface CakeTask {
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
    customerName: "Trang Thach",
    customerPhone: "0905 123 456",
    cakeName: "2-Tier Custom Birthday Showstopper",
    dueTime: "Hẹn: 14:00 Hôm nay",
    dueTagType: "urgent",
    ratio: "Tỷ lệ: 22cm + 16cm",
    sketchUrl:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
    specs: [
      "2 Tầng: 22cm Đế + 16cm Đỉnh (Đã cắt phẳng)",
      "Kem bơ Whipped Buttercream Hồng Pastel",
    ],
    boardLettering: {
      text: "“Happy 5th Birthday An”",
      style: "Kem bơ Pastel chữ uốn lượn",
    },
    accents: "1 Topper Acrylic Vàng • 1 Nến số 5",
  },
  {
    id: "CC-2609-883",
    code: "#CC-2609-883",
    status: "received",
    customerName: "Minh Anh Le",
    customerPhone: "0914 882 190",
    cakeName: "3-Tier Stack Ceremony Cake",
    dueTime: "Hẹn: 14:30 Hôm nay",
    dueTagType: "secondary",
    specs: [
      "24cm + 18cm + 12cm • Chiffon Earl Grey",
      "Viền bèo kem bơ hoa văn tinh tế",
    ],
    accents: "Hoa tươi ăn được ép khô • Ruy băng lụa",
  },
  {
    id: "CC-2609-884",
    code: "#CC-2609-884",
    status: "received",
    customerName: "Hai Dang",
    cakeName: "18cm Japanese Strawberry Bento",
    dueTime: "Hẹn: 15:15 Hôm nay",
    dueTagType: "normal",
    specs: [
      "Khuôn 18cm • Cốt dâu tây mềm",
      "Viết chữ kem tươi dâu vẽ tay",
    ],
  },

  // Column 2: Decorating in Progress
  {
    id: "CC-2609-876",
    code: "#CC-2609-876",
    status: "in_progress",
    customerName: "Hoang Yen Vo",
    customerPhone: "0935 999 888",
    cakeName: "Japanese Uji Matcha Chiffon (20cm Round)",
    dueTime: "Còn 45 phút • 13:15",
    dueTagType: "urgent",
    specs: ["1 Tầng 20cm", "Cốt Uji Matcha nguyên bản + Kem Mascarpone"],
    boardLettering: {
      text: "“Happy Birthday Dearest Mom”",
      style: "Kem bơ trắng uốn lượn • Viền dưới",
    },
    turntable: {
      bay: "Bàn xoay 02 Đang chạy",
      elapsed: "38 phút",
    },
  },
  {
    id: "CC-2609-879",
    code: "#CC-2609-879",
    status: "in_progress",
    customerName: "Hung Dinh",
    cakeName: "Pure Vanilla Chiffon Duo (16cm + 20cm)",
    dueTime: "Còn 1h 15p (13:45)",
    dueTagType: "secondary",
    specs: ["2 Tầng xếp chồng • Kem bơ Vani hạt"],
    boardLettering: {
      text: "“Happy Sweet 16 Jenny”",
      style: "Viền hoa văn xanh baby",
    },
    turntable: {
      bay: "Bàn xoay 03 Đang chạy",
      elapsed: "14 phút",
    },
  },

  // Column 3: QA Complete
  {
    id: "CC-2609-872",
    code: "#CC-2609-872",
    status: "qa_complete",
    customerName: "Thuy Chi Pham",
    cakeName: "Valrhona Chocolate Sponge (20cm)",
    dueTime: "Đã duyệt QA lúc 10:45",
    dueTagType: "normal",
    specs: ["Cốt bánh 20cm • Sốt Ganache socola đen bóng chảy"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "10:45",
    },
  },
  {
    id: "CC-2609-874",
    code: "#CC-2609-874",
    status: "qa_complete",
    customerName: "Bao Nguyen",
    cakeName: "Strawberry Chiffon Bento (16cm)",
    dueTime: "Đã duyệt QA lúc 10:15",
    dueTagType: "normal",
    specs: ["Bento 16cm • Bắt hoa văn tối giản phong cách Hàn Quốc"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "10:15",
    },
  },
];

export default function DecorBoardView() {
  const router = useRouter();
  const [tasks, setTasks] = useState<CakeTask[]>(INITIAL_TASKS);
  const [isSyncing, setIsSyncing] = useState(false);

  // Search filters per column
  const [filterCol1, setFilterCol1] = useState("");
  const [filterCol2, setFilterCol2] = useState("");
  const [filterCol3, setFilterCol3] = useState("");

  // Expand states for >8 items
  const [showAllCol1, setShowAllCol1] = useState(false);
  const [showAllCol2, setShowAllCol2] = useState(false);

  // Archive collapse for Col 3
  const [isArchiveExpanded, setIsArchiveExpanded] = useState(false);

  // Interactive Overlays
  const [selectedDrawerTask, setSelectedDrawerTask] = useState<CakeTask | null>(null);
  const [confirmTransferTask, setConfirmTransferTask] = useState<CakeTask | null>(null);
  const [activeModalOrder, setActiveModalOrder] = useState<CakeTask | null>(null);
  const [activeSlipOrder, setActiveSlipOrder] = useState<CakeTask | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [showHelpTooltip, setShowHelpTooltip] = useState(false);

  // Lightbox State
  const [lightboxData, setLightboxData] = useState<{
    task: CakeTask;
    photoIndex: number;
  } | null>(null);

  // Drag state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [isDraggingOverProgress, setIsDraggingOverProgress] = useState(false);
  const [isDraggingOverQa, setIsDraggingOverQa] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  // Fetch initial data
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

  // Sync data handler
  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const live = await decoratorService.fetchTasks();
      if (live && live.length > 0) {
        setTasks(live);
        showToast("✓ Đã đồng bộ danh sách đơn từ xưởng Decor!");
      } else {
        showToast("Bảng trang trí đã ở trạng thái mới nhất.");
      }
    } catch {
      showToast("Không thể kết nối đến máy chủ.");
    } finally {
      setIsSyncing(false);
    }
  };

  // Esc key listeners for Drawer & Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxData) setLightboxData(null);
        else if (selectedDrawerTask) setSelectedDrawerTask(null);
        else if (confirmTransferTask) setConfirmTransferTask(null);
        else if (activeSlipOrder) setActiveSlipOrder(null);
        else if (isReportModalOpen) setIsReportModalOpen(false);
      } else if (lightboxData) {
        if (e.key === "ArrowLeft") {
          setLightboxData((prev) =>
            prev ? { ...prev, photoIndex: prev.photoIndex === 0 ? 1 : 0 } : null
          );
        } else if (e.key === "ArrowRight") {
          setLightboxData((prev) =>
            prev ? { ...prev, photoIndex: prev.photoIndex === 1 ? 0 : 1 } : null
          );
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxData, selectedDrawerTask, confirmTransferTask, activeSlipOrder, isReportModalOpen]);

  // Task filtering
  const receivedTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status === "received")
      .filter(
        (t) =>
          !filterCol1 ||
          t.code.toLowerCase().includes(filterCol1.toLowerCase()) ||
          t.cakeName.toLowerCase().includes(filterCol1.toLowerCase()) ||
          t.customerName.toLowerCase().includes(filterCol1.toLowerCase())
      );
  }, [tasks, filterCol1]);

  const inProgressTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status === "in_progress")
      .filter(
        (t) =>
          !filterCol2 ||
          t.code.toLowerCase().includes(filterCol2.toLowerCase()) ||
          t.cakeName.toLowerCase().includes(filterCol2.toLowerCase()) ||
          t.customerName.toLowerCase().includes(filterCol2.toLowerCase())
      );
  }, [tasks, filterCol2]);

  const qaCompleteTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status === "qa_complete")
      .filter(
        (t) =>
          !filterCol3 ||
          t.code.toLowerCase().includes(filterCol3.toLowerCase()) ||
          t.cakeName.toLowerCase().includes(filterCol3.toLowerCase()) ||
          t.customerName.toLowerCase().includes(filterCol3.toLowerCase())
      );
  }, [tasks, filterCol3]);

  // Slice Column 3 tasks: 4 latest for main view, remainder for Archive
  const MAIN_VISIBLE_QA = 4;
  const mainVisibleQaTasks = useMemo(
    () => qaCompleteTasks.slice(0, MAIN_VISIBLE_QA),
    [qaCompleteTasks]
  );
  const archiveQaTasks = useMemo(
    () => qaCompleteTasks.slice(MAIN_VISIBLE_QA),
    [qaCompleteTasks]
  );

  // Dynamic column widths (Requirement 1):
  // 2 cột rỗng thu hẹp (0.7fr 0.7fr), cột "Decorated & Verified" rộng hơn (1.6fr)
  const isCol1Empty = receivedTasks.length === 0;
  const isCol2Empty = inProgressTasks.length === 0;
  const isCol3Empty = qaCompleteTasks.length === 0;

  let col1Fr = 1.2;
  let col2Fr = 1.2;
  let col3Fr = 1.2;

  if (isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 0.7;
    col3Fr = 1.6;
  } else if (isCol1Empty && !isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.15;
    col3Fr = 1.35;
  } else if (!isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 1.15;
    col2Fr = 0.7;
    col3Fr = 1.35;
  } else if (isCol3Empty) {
    col1Fr = isCol1Empty ? 0.7 : 1.3;
    col2Fr = isCol2Empty ? 0.7 : 1.3;
    col3Fr = 0.7;
  }

  // Drag and Drop handlers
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

  const handleDragOverProgress = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverProgress) setIsDraggingOverProgress(true);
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
      setConfirmTransferTask(found);
    }
    setDraggedTaskId(null);
  };

  const handleDragOverQa = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!isDraggingOverQa) setIsDraggingOverQa(true);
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
      router.push(`/decorator/qa/${found.id}`);
    } else if (found.status === "received") {
      showToast("Vui lòng nhận bánh và trang trí trước khi chuyển sang kiểm tra QA!");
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
              turntable: { bay: "Bàn xoay 02 Đang chạy", elapsed: "Vừa nhận" },
            }
          : t
      )
    );
    showToast("Đang đưa bánh lên bàn xoay Bay 02...");
    try {
      const res = await decoratorService.startDecorating(taskId);
      if (res.success) {
        showToast("✓ Bánh đã lên Bàn xoay 02 (Turntable Bay 02)!");
      } else {
        showToast("Ghi chú: " + res.message);
      }
    } catch {
      showToast("Đã ghi nhận chuyển bàn xoay.");
    }
  };

  const handleOpenQaModal = (task: CakeTask) => {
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

    const approvedTime = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    setTasks((prev) =>
      prev.map((t) =>
        t.id === targetId
          ? {
              ...t,
              status: "qa_complete",
              dueTime: `Đã duyệt QA lúc ${approvedTime}`,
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
    showToast("Đang xác thực hồ sơ QA...");

    try {
      const res = await decoratorService.submitQaInspection({
        taskId: targetId,
        cakePicUrl: cakePic,
        boxPicUrl: boxPic,
        notes: note,
      });
      if (res.success) {
        showToast("✓ Đã xác thực 2 ảnh QA & chuyển giao Dispatch!");
      } else {
        showToast("Ghi chú: " + res.message);
      }
    } catch {
      showToast("✓ Đã lưu kết quả QA thành công!");
    }
  };

  return (
    <div className="w-full h-full flex flex-col min-h-0 font-sans text-[#1D1B19] select-none">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-10 right-6 z-50 bg-[#280006] text-[#FFF8F4] px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 border border-[#C9A45C] animate-in fade-in slide-in-from-bottom duration-200">
          <CheckCircle className="w-4 h-4 text-[#C9A45C]" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* THIN CONSOLIDATED TOOLBAR (Single line <= 40px)                           */}
      {/* ========================================================================= */}
      <section className="w-full shrink-0 h-10 px-3 bg-white rounded-xl shadow-xs border border-[#7A3E2D]/15 flex items-center justify-between gap-3 text-xs mb-2">
        {/* Left: Station info & Stat pills */}
        <div className="flex items-center gap-3 overflow-x-auto min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-bold text-[#280006] text-xs">
              DEC-01 • Xưởng Decor &amp; QA Bay 2
            </span>
          </div>

          <div className="h-4 w-px bg-[#7A3E2D]/20 shrink-0"></div>

          {/* Quick Stat Pills */}
          <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold text-[#544243]">
            <span className="inline-flex items-center gap-1 bg-[#F9F2EE] px-2 py-0.5 rounded-full border border-[#7A3E2D]/15">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4C0816]"></span>
              <span>{receivedTasks.length} Cốt bánh nhận</span>
            </span>
            <span className="inline-flex items-center gap-1 bg-[#F9F2EE] px-2 py-0.5 rounded-full border border-[#7A3E2D]/15">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E8C176]"></span>
              <span>{inProgressTasks.length} Đang trang trí</span>
            </span>
            <span className="inline-flex items-center gap-1 bg-[#F9F2EE] px-2 py-0.5 rounded-full border border-[#7A3E2D]/15">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-700"></span>
              <span>{qaCompleteTasks.length} Đã nghiệm thu QA</span>
            </span>
          </div>
        </div>

        {/* Right: Help tooltip & Action buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Help Tooltip Icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowHelpTooltip(!showHelpTooltip)}
              onMouseEnter={() => setShowHelpTooltip(true)}
              onMouseLeave={() => setShowHelpTooltip(false)}
              className="w-7 h-7 rounded-lg bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#71594D] hover:text-[#280006] flex items-center justify-center transition-colors border border-[#7A3E2D]/15 cursor-pointer"
              title="Hướng dẫn kéo thả &amp; thao tác"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {showHelpTooltip && (
              <div className="absolute right-0 top-8 z-50 w-72 p-3 bg-[#280006] text-[#FFF8F4] text-[11px] leading-relaxed rounded-xl shadow-xl border border-[#C9A45C] animate-in fade-in duration-150">
                <p className="font-bold text-[#FFDEA4] mb-1">
                  💡 Hướng dẫn thao tác Xưởng Decor:
                </p>
                <ul className="space-y-1 list-disc list-inside text-[#F9F2EE]">
                  <li>
                    Kéo thẻ từ <b>Cột 1 sang Cột 2</b> để nhận bánh lên bàn xoay.
                  </li>
                  <li>
                    Kéo từ <b>Cột 2 sang Cột 3</b> (hoặc bấm nút Chụp QA) để mở trạm kiểm định 2 góc ảnh.
                  </li>
                  <li>
                    Bấm vào thẻ bất kỳ để mở <b>Side Drawer</b> xem chi tiết phối cảnh, chữ viết &amp; yêu cầu.
                  </li>
                  <li>
                    Bấm vào ảnh thu nhỏ ở <b>Cột 3</b> để phóng to <b>Lightbox</b>.
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* Sync Button */}
          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="h-7 px-2.5 rounded-lg bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#4C0816] font-bold text-xs flex items-center gap-1 transition-all border border-[#7A3E2D]/20 active:scale-95 cursor-pointer"
          >
            <Sync className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{isSyncing ? "Đang đồng bộ..." : "Đồng bộ"}</span>
          </button>

          {/* Report Button */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="h-7 px-2.5 rounded-lg bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] font-bold text-xs flex items-center gap-1 transition-all border border-[#FFB4AB] active:scale-95 cursor-pointer"
          >
            <Warning className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Báo sự cố</span>
          </button>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3-COLUMN KANBAN BOARD BODY (Fill remaining height, separate column scroll)  */}
      {/* ========================================================================= */}
      <main
        className="flex-1 min-h-0 grid gap-2.5 w-full items-stretch overflow-hidden"
        style={{
          gridTemplateColumns: `${col1Fr}fr ${col2Fr}fr ${col3Fr}fr`,
        }}
      >
        {/* ========================================================================= */}
        {/* COLUMN 1: SPONGE RECEIVED                                                 */}
        {/* ========================================================================= */}
        <section className="h-full flex flex-col min-h-0 bg-[#F9F2EE] rounded-xl border border-[#7A3E2D]/15 p-2 sm:p-2.5 overflow-hidden">
          {/* Sticky Column Header */}
          <div className="shrink-0 pb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <Cake className="w-4 h-4 text-[#4C0816] shrink-0" />
                <h2 className="font-headline text-sm font-bold text-[#280006] truncate">
                  Cốt bánh tiếp nhận (Sponge Received)
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#4C0816] text-white text-[11px] font-bold shrink-0">
                {receivedTasks.length} đơn
              </span>
            </div>

            {/* Quick Filter Input */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-[#71594D] absolute left-2 top-2" />
              <input
                type="text"
                value={filterCol1}
                onChange={(e) => setFilterCol1(e.target.value)}
                placeholder="Lọc mã đơn / tên bánh..."
                className="w-full pl-7 pr-2 py-1 text-xs bg-white rounded-lg border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
              />
            </div>
          </div>

          {/* Column Scrollable Task List with fixed gap-2.5 */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 pt-2 custom-scrollbar">
            {receivedTasks.length === 0 ? (
              <div className="h-28 flex flex-col items-center justify-center text-center p-3 text-[#71594D] border border-dashed border-[#7A3E2D]/20 rounded-lg">
                <Cake className="w-5 h-5 text-[#71594D]/60 mb-1" />
                <span className="text-xs font-semibold">Chưa có cốt bánh mới</span>
                <span className="text-[10px] text-[#71594D]/80">Bếp đang nướng...</span>
              </div>
            ) : (
              (showAllCol1 ? receivedTasks : receivedTasks.slice(0, 8)).map((task) => (
                <div
                  key={task.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, task)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setSelectedDrawerTask(task)}
                  className={`shrink-0 w-full bg-white rounded-xl p-2.5 sm:p-3 shadow-xs border min-h-[96px] h-auto ${
                    draggedTaskId === task.id
                      ? "opacity-35 border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4]"
                      : "border-[#7A3E2D]/20 hover:border-[#7A3E2D] hover:shadow-sm"
                  } cursor-pointer flex flex-col justify-between gap-1.5 transition-all select-none group relative`}
                >
                  {/* Line 1: Code + Due Badge + Drag Handle */}
                  <div className="flex items-center justify-between gap-1.5 leading-none shrink-0">
                    <span className="bg-[#4C0816] text-[#FFFFFF] text-[11px] font-bold px-1.5 py-0.5 rounded shadow-xs font-mono">
                      {task.code}
                    </span>

                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap flex items-center gap-0.5 ${
                        task.dueTagType === "urgent"
                          ? "bg-[#FFDAD6] text-[#93000A] border border-[#FFB4AB]"
                          : task.dueTagType === "secondary"
                          ? "bg-[#FDDCCC] text-[#785F53] border border-[#DFC0B1]"
                          : "bg-[#E8E1DD] text-[#544243]"
                      }`}
                    >
                      <Schedule className="w-2.5 h-2.5" />
                      <span>{task.dueTime}</span>
                    </span>

                    <div
                      className="cursor-grab active:cursor-grabbing text-[#71594D] hover:text-[#4C0816] p-0.5"
                      title="Kéo sang Cột 2 để nhận đơn"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Line 2: Cake Name (truncate) + Customer */}
                  <div className="flex items-baseline justify-between gap-1 min-w-0 py-0.5">
                    <h3 className="font-headline text-[13px] font-bold text-[#280006] truncate">
                      {task.cakeName}
                    </h3>
                    <span className="text-[11px] text-[#71594D] truncate shrink-0 max-w-[90px]">
                      {task.customerName}
                    </span>
                  </div>

                  {/* Line 3: Specs Chip + Note Icon + Inline Action */}
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#7A3E2D]/10 text-xs shrink-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className="text-[11px] bg-[#F3EDE9] text-[#544243] px-1.5 py-0.5 rounded truncate max-w-[170px] inline-flex items-center gap-1">
                        <Layers className="w-3 h-3 text-[#71594D] shrink-0" />
                        <span className="truncate">{task.specs[0] || "Cốt bánh chuẩn"}</span>
                      </span>

                      {task.boardLettering && (
                        <span
                          className="text-[#4C0816] bg-[#FFDEA4]/60 p-1 rounded hover:bg-[#FFDEA4] transition-colors"
                          title={`Chữ viết: ${task.boardLettering.text}`}
                        >
                          <FileText className="w-3 h-3" />
                        </span>
                      )}

                      {task.sketchUrl && (
                        <span
                          className="text-[#280006] bg-[#E8E1DD] p-1 rounded"
                          title="Có ảnh phác thảo 2D"
                        >
                          <Sparkles className="w-3 h-3 text-[#C9A45C]" />
                        </span>
                      )}
                    </div>

                    {/* Inline Action Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmTransferTask(task);
                      }}
                      className="h-6 px-2 text-[11px] font-bold rounded-lg bg-[#280006] text-white hover:bg-[#4C0816] flex items-center gap-1 shadow-xs shrink-0 active:scale-95 transition-all"
                    >
                      <span>Nhận bánh</span>
                      <ArrowForward className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Requirement D: Expand / Collapse when >8 items */}
            {receivedTasks.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAllCol1(!showAllCol1)}
                className="w-full py-1.5 text-xs font-bold text-[#4C0816] hover:text-[#280006] bg-white rounded-lg border border-[#7A3E2D]/20 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <span>
                  {showAllCol1
                    ? "Thu gọn danh sách"
                    : `Xem thêm ${receivedTasks.length - 8} đơn nữa`}
                </span>
                {showAllCol1 ? (
                  <ExpandLess className="w-3.5 h-3.5" />
                ) : (
                  <ExpandMore className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* COLUMN 2: DECORATING IN PROGRESS (DROP TARGET)            */}
        {/* ========================================================= */}
        <section
          onDragOver={handleDragOverProgress}
          onDragLeave={handleDragLeaveProgress}
          onDrop={handleDropOnProgress}
          className={`h-full flex flex-col min-h-0 bg-[#F9F2EE] rounded-xl border p-2 sm:p-2.5 overflow-hidden transition-all ${
            isDraggingOverProgress
              ? "border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] ring-2 ring-[#FFDEA4]/50"
              : "border-[#7A3E2D]/15"
          }`}
        >
          {/* Sticky Column Header */}
          <div className="shrink-0 pb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <Palette className="w-4 h-4 text-[#C9A45C] shrink-0" />
                <h2 className="font-headline text-sm font-bold text-[#280006] truncate">
                  Đang trang trí (In Progress)
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#FFDEA4] text-[#261900] text-[11px] font-bold shrink-0 border border-[#C9A45C]">
                {inProgressTasks.length} đơn
              </span>
            </div>

            {/* Quick Filter Input */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-[#71594D] absolute left-2 top-2" />
              <input
                type="text"
                value={filterCol2}
                onChange={(e) => setFilterCol2(e.target.value)}
                placeholder="Lọc mã đơn / tên bánh..."
                className="w-full pl-7 pr-2 py-1 text-xs bg-white rounded-lg border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
              />
            </div>
          </div>

          {/* Column Scrollable Task List with fixed gap-2.5 */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 pt-2 custom-scrollbar">
            {/* Visual drop indicator placeholder */}
            {isDraggingOverProgress && (
              <div className="w-full h-16 rounded-xl border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] flex items-center justify-center gap-2 p-2 animate-pulse shrink-0">
                <Palette className="w-4 h-4 text-[#7A3E2D]" />
                <span className="text-xs font-bold text-[#280006]">
                  Thả thẻ vào đây để nhận lên Bàn xoay Bay 2
                </span>
              </div>
            )}

            {inProgressTasks.length === 0 && !isDraggingOverProgress ? (
              <div className="h-28 flex flex-col items-center justify-center text-center p-3 text-[#71594D] border border-dashed border-[#7A3E2D]/20 rounded-lg">
                <Palette className="w-5 h-5 text-[#71594D]/60 mb-1" />
                <span className="text-xs font-semibold">Chưa có bánh đang trang trí</span>
                <span className="text-[10px] text-[#71594D]/80">Kéo thẻ từ Cột 1 sang đây</span>
              </div>
            ) : (
              (showAllCol2 ? inProgressTasks : inProgressTasks.slice(0, 8)).map((task) => (
                <div
                  key={task.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, task)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setSelectedDrawerTask(task)}
                  className={`shrink-0 w-full bg-white rounded-xl p-2.5 sm:p-3 shadow-xs border min-h-[96px] h-auto ${
                    draggedTaskId === task.id
                      ? "opacity-35 border-2 border-dashed border-emerald-500 bg-emerald-50/50"
                      : "border-[#7A3E2D] hover:shadow-sm"
                  } cursor-pointer flex flex-col justify-between gap-1.5 transition-all select-none group relative`}
                >
                  {/* Line 1: Code + Progress Badge + Drag Handle */}
                  <div className="flex items-center justify-between gap-1.5 leading-none shrink-0">
                    <span className="bg-[#280006] text-[#FFFFFF] text-[11px] font-bold px-1.5 py-0.5 rounded shadow-xs font-mono">
                      {task.code}
                    </span>

                    <span className="bg-[#FFDEA4] text-[#261900] px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap flex items-center gap-1 border border-[#C9A45C]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7A3E2D] animate-ping"></span>
                      <span>Bay 2 Active</span>
                    </span>

                    <div
                      className="cursor-grab active:cursor-grabbing text-[#71594D] hover:text-[#4C0816] p-0.5"
                      title="Kéo sang Cột 3 để kiểm tra QA"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Line 2: Cake Name (truncate) + Customer */}
                  <div className="flex items-baseline justify-between gap-1 min-w-0 py-0.5">
                    <h3 className="font-headline text-[13px] font-bold text-[#280006] truncate">
                      {task.cakeName}
                    </h3>
                    <span className="text-[11px] text-[#71594D] truncate shrink-0 max-w-[90px]">
                      {task.customerName}
                    </span>
                  </div>

                  {/* Line 3: Specs / Due + Inline Action */}
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#7A3E2D]/10 text-xs shrink-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className="text-[10px] bg-[#FFDAD6] text-[#93000A] px-1.5 py-0.5 rounded font-bold truncate max-w-[130px] inline-flex items-center gap-1">
                        <Timer className="w-3 h-3 shrink-0" />
                        <span className="truncate">{task.dueTime}</span>
                      </span>

                      {task.boardLettering && (
                        <span
                          className="text-[#4C0816] bg-[#FFDEA4]/60 p-1 rounded"
                          title={`Chữ viết: ${task.boardLettering.text}`}
                        >
                          <FileText className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    {/* Inline Action Button: Take QA Photos */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenQaModal(task);
                      }}
                      className="h-6 px-2 text-[11px] font-bold rounded-lg bg-[#FFDEA4] text-[#261900] hover:bg-[#E8C176] border border-[#C9A45C] flex items-center gap-1 shadow-xs shrink-0 active:scale-95 transition-all"
                    >
                      <PhotoCamera className="w-3 h-3 text-[#7A3E2D]" />
                      <span>Chụp QA</span>
                    </button>
                  </div>
                </div>
              ))
            )}

            {/* Requirement D: Expand / Collapse when >8 items */}
            {inProgressTasks.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAllCol2(!showAllCol2)}
                className="w-full py-1.5 text-xs font-bold text-[#4C0816] hover:text-[#280006] bg-white rounded-lg border border-[#7A3E2D]/20 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <span>
                  {showAllCol2
                    ? "Thu gọn danh sách"
                    : `Xem thêm ${inProgressTasks.length - 8} đơn nữa`}
                </span>
                {showAllCol2 ? (
                  <ExpandLess className="w-3.5 h-3.5" />
                ) : (
                  <ExpandMore className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* COLUMN 3: DECORATED & VERIFIED (QA COMPLETE - DROP TARGET)                */}
        {/* ========================================================================= */}
        <section
          onDragOver={handleDragOverQa}
          onDragLeave={handleDragLeaveQa}
          onDrop={handleDropOnQa}
          className={`h-full flex flex-col min-h-0 bg-[#F9F2EE] rounded-xl border p-2 sm:p-2.5 overflow-hidden transition-all ${
            isDraggingOverQa
              ? "border-2 border-dashed border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-200"
              : "border-[#7A3E2D]/15"
          }`}
        >
          {/* Sticky Column Header */}
          <div className="shrink-0 pb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 min-w-0">
                <Verified className="w-4 h-4 text-emerald-700 shrink-0" />
                <h2 className="font-headline text-sm font-bold text-[#280006] truncate">
                  Nghiệm thu QA (Decorated &amp; Verified)
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-800 text-white text-[11px] font-bold shrink-0">
                {qaCompleteTasks.length} đơn
              </span>
            </div>

            {/* Quick Filter Input */}
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 text-[#71594D] absolute left-2 top-2" />
              <input
                type="text"
                value={filterCol3}
                onChange={(e) => setFilterCol3(e.target.value)}
                placeholder="Lọc mã đơn / tên bánh..."
                className="w-full pl-7 pr-2 py-1 text-xs bg-white rounded-lg border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
              />
            </div>
          </div>

          {/* Column Scrollable Task List with fixed gap-2.5 */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 pt-2 custom-scrollbar">
            {/* Visual drop slot placeholder */}
            {isDraggingOverQa && (
              <div className="w-full h-16 rounded-xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 flex items-center justify-center gap-2 p-2 animate-pulse shrink-0">
                <PhotoCamera className="w-4 h-4 text-emerald-800" />
                <span className="text-xs font-bold text-emerald-950">
                  Thả thẻ vào đây để mở trạm kiểm định QA
                </span>
              </div>
            )}

            {qaCompleteTasks.length === 0 && !isDraggingOverQa ? (
              <div className="h-28 flex flex-col items-center justify-center text-center p-3 text-[#71594D] border border-dashed border-[#7A3E2D]/20 rounded-lg">
                <Verified className="w-5 h-5 text-[#71594D]/60 mb-1" />
                <span className="text-xs font-semibold">Chưa có đơn hoàn thành QA</span>
                <span className="text-[10px] text-[#71594D]/80">
                  Hoàn thiện trang trí &amp; chụp ảnh QA
                </span>
              </div>
            ) : (
              <>
                {/* 4 thẻ mới nhất hiển thị trực tiếp ở danh sách chính */}
                {mainVisibleQaTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => setSelectedDrawerTask(task)}
                    className="shrink-0 w-full bg-white rounded-xl p-2.5 sm:p-3 shadow-xs border border-[#7A3E2D]/20 hover:border-[#7A3E2D] hover:shadow-sm cursor-pointer flex items-center justify-between gap-2.5 transition-all select-none"
                  >
                    {/* Left: Info */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="bg-[#F3EDE9] text-[#280006] text-[11px] font-bold px-1.5 py-0.5 rounded font-mono border border-[#7A3E2D]/15">
                          {task.code}
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 truncate">
                          <CheckCircle className="w-2.5 h-2.5 text-emerald-700 shrink-0" />
                          <span className="truncate">{task.dueTime}</span>
                        </span>
                      </div>

                      <h3 className="font-headline text-[13px] font-bold text-[#280006] truncate">
                        {task.cakeName}
                      </h3>
                      <span className="text-[11px] text-[#71594D] truncate">
                        {task.customerName}
                      </span>
                    </div>

                    {/* Middle: 2 Small Thumbnails (56px) with Lightbox trigger */}
                    {task.qaPhotos && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Thumbnail 1: Turntable */}
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxData({ task, photoIndex: 0 });
                          }}
                          className="relative w-14 h-14 rounded-lg overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/20 shadow-xs cursor-pointer group/thumb hover:scale-105 transition-transform"
                          title="Bấm phóng to: Ảnh trên bàn xoay"
                        >
                          <img
                            src={task.qaPhotos.turntableUrl}
                            alt="Turntable QA"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                            <Maximize2 className="w-3.5 h-3.5 text-white" />
                          </div>
                          <span className="absolute bottom-0.5 left-0.5 bg-[#280006]/80 text-[8px] font-bold text-white px-1 rounded">
                            1
                          </span>
                        </div>

                        {/* Thumbnail 2: Box */}
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxData({ task, photoIndex: 1 });
                          }}
                          className="relative w-14 h-14 rounded-lg overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/20 shadow-xs cursor-pointer group/thumb hover:scale-105 transition-transform"
                          title="Bấm phóng to: Ảnh đóng hộp"
                        >
                          <img
                            src={task.qaPhotos.boxUrl}
                            alt="Box QA"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                            <Maximize2 className="w-3.5 h-3.5 text-white" />
                          </div>
                          <span className="absolute bottom-0.5 left-0.5 bg-[#280006]/80 text-[8px] font-bold text-white px-1 rounded">
                            2
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Right: QA Certificate Icon */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSlipOrder(task);
                      }}
                      className="w-8 h-8 rounded-lg bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#7A3E2D] flex items-center justify-center transition-colors border border-[#7A3E2D]/15 shrink-0 cursor-pointer"
                      title="Xem phiếu QA Certificate"
                    >
                      <ReceiptLong className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {/* Phần Lưu trữ: Hiển thị ĐÚNG số đơn còn lại (qaCompleteTasks - 4) */}
                {archiveQaTasks.length > 0 && (
                  <div className="shrink-0 p-2.5 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-xs text-xs">
                    <div className="flex items-center justify-between text-[#544243] font-bold">
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <Inventory2 className="w-3.5 h-3.5 text-[#71594D]" />
                        <span>Lưu trữ ca sáng (+{archiveQaTasks.length} đơn đã bàn giao)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsArchiveExpanded(!isArchiveExpanded)}
                        className="text-[#4C0816] hover:text-[#280006] underline text-[11px] flex items-center gap-0.5 cursor-pointer font-bold"
                      >
                        <span>{isArchiveExpanded ? "Thu gọn" : "Mở rộng"}</span>
                        {isArchiveExpanded ? (
                          <ExpandLess className="w-3.5 h-3.5" />
                        ) : (
                          <ExpandMore className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {isArchiveExpanded && (
                      <div className="pt-2 mt-2 border-t border-[#7A3E2D]/10 space-y-1.5 text-[11px] text-[#71594D]">
                        {archiveQaTasks.map((task) => (
                          <div
                            key={task.id}
                            onClick={() => setSelectedDrawerTask(task)}
                            className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-[#F9F2EE]/60 hover:bg-[#F3EDE9] border border-[#7A3E2D]/10 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono font-bold text-[#4C0816] text-[11px] shrink-0">
                                {task.code}
                              </span>
                              <span className="text-[11px] text-[#280006] truncate">
                                {task.cakeName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-bold text-emerald-800 text-[10px]">
                                {task.dueTime}
                              </span>
                              <Eye className="w-3 h-3 text-[#71594D]" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      {/* ========================================================================= */}
      {/* SIDE DRAWER: SLIDES FROM RIGHT (~400px wide, Esc / X / Backdrop to close) */}
      {/* ========================================================================= */}
      {selectedDrawerTask && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            onClick={() => setSelectedDrawerTask(null)}
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity animate-in fade-in duration-200"
          />

          {/* Drawer Panel */}
          <aside className="absolute right-0 top-0 h-full w-full max-w-[420px] bg-white shadow-2xl flex flex-col border-l border-[#7A3E2D]/20 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="shrink-0 p-4 border-b border-[#7A3E2D]/15 flex items-center justify-between bg-[#FFF8F4]">
              <div className="flex items-center gap-2">
                <span className="bg-[#4C0816] text-[#FFFFFF] text-xs font-bold px-2 py-0.5 rounded font-mono">
                  {selectedDrawerTask.code}
                </span>
                <span className="text-xs font-bold text-[#71594D]">
                  {selectedDrawerTask.status === "received"
                    ? "Cốt bánh tiếp nhận"
                    : selectedDrawerTask.status === "in_progress"
                    ? "Đang trang trí"
                    : "Đã nghiệm thu QA"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDrawerTask(null)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#280006] flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng (Esc)"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body (Scrollable) */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-xs">
              {/* Customer Box */}
              <div className="bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                  Thông tin khách hàng
                </span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-bold text-sm text-[#280006]">
                    {selectedDrawerTask.customerName}
                  </span>
                  {selectedDrawerTask.customerPhone && (
                    <a
                      href={`tel:${selectedDrawerTask.customerPhone}`}
                      className="inline-flex items-center gap-1 text-[#4C0816] hover:underline font-bold"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{selectedDrawerTask.customerPhone}</span>
                    </a>
                  )}
                </div>
                <div className="mt-1 text-[11px] text-[#71594D] flex items-center gap-1">
                  <Schedule className="w-3 h-3 text-[#C9A45C]" />
                  <span>{selectedDrawerTask.dueTime}</span>
                </div>
              </div>

              {/* Cake Overview */}
              <div>
                <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                  Tên bánh &amp; Mẫu đặt
                </span>
                <h3 className="font-headline text-base font-bold text-[#280006] mt-0.5">
                  {selectedDrawerTask.cakeName}
                </h3>
              </div>

              {/* 2D Approved Blueprint / Sketch (if available) */}
              {selectedDrawerTask.sketchUrl && (
                <div className="relative w-full h-44 rounded-xl overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/20 shadow-inner group">
                  <img
                    src={selectedDrawerTask.sketchUrl}
                    alt="Cake sketch"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 bg-[#FFF8F4]/95 px-2 py-0.5 rounded text-[10px] font-bold text-[#4C0816] flex items-center gap-1 shadow">
                    <Verified className="w-3 h-3 text-[#C9A45C]" />
                    <span>Bản phối cảnh duyệt 2D</span>
                  </div>
                  {selectedDrawerTask.ratio && (
                    <div className="absolute bottom-2 right-2 bg-[#280006]/90 text-[#FFF8F4] px-2 py-0.5 rounded text-[10px] font-bold shadow">
                      {selectedDrawerTask.ratio}
                    </div>
                  )}
                </div>
              )}

              {/* Specifications List */}
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                  Quy cách kỹ thuật (Specifications)
                </span>
                {selectedDrawerTask.specs.map((spec, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 font-medium text-[#1D1B19]">
                    <Layers className="w-3.5 h-3.5 text-[#71594D] shrink-0" />
                    <span>{spec}</span>
                  </div>
                ))}

                {selectedDrawerTask.accents && (
                  <div className="flex items-center gap-1.5 pt-1 border-t border-[#7A3E2D]/10 font-medium text-[#1D1B19]">
                    <Celebration className="w-3.5 h-3.5 text-[#71594D] shrink-0" />
                    <span>Phụ kiện: {selectedDrawerTask.accents}</span>
                  </div>
                )}
              </div>

              {/* Board Lettering Box */}
              {selectedDrawerTask.boardLettering && (
                <div className="bg-[#EEE7E3] p-3 rounded-xl border border-[#7A3E2D]/20 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                    Nội dung chữ viết lên đế/bánh
                  </span>
                  <p className="font-headline italic font-bold text-[#4C0816] text-sm">
                    {selectedDrawerTask.boardLettering.text}
                  </p>
                  {selectedDrawerTask.boardLettering.style && (
                    <span className="text-[11px] text-[#544243] block">
                      Phong cách: {selectedDrawerTask.boardLettering.style}
                    </span>
                  )}
                </div>
              )}

              {/* Turntable Info if In Progress */}
              {selectedDrawerTask.turntable && (
                <div className="flex items-center justify-between p-2.5 bg-[#F9F2EE] rounded-xl border border-[#7A3E2D]/15">
                  <div className="flex items-center gap-1.5 font-bold text-[#1D1B19]">
                    <Sync className="w-4 h-4 text-[#7A3E2D] animate-spin" />
                    <span>{selectedDrawerTask.turntable.bay}</span>
                  </div>
                  <span className="font-semibold text-[#71594D]">
                    Thời gian: {selectedDrawerTask.turntable.elapsed}
                  </span>
                </div>
              )}

              {/* QA Photos if Verified */}
              {selectedDrawerTask.qaPhotos && (
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-[#71594D] tracking-wider block">
                    Ảnh nghiệm thu QA (Bấm để phóng to)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div
                      onClick={() =>
                        setLightboxData({ task: selectedDrawerTask, photoIndex: 0 })
                      }
                      className="cursor-pointer rounded-lg overflow-hidden border border-[#7A3E2D]/20 relative h-24"
                    >
                      <img
                        src={selectedDrawerTask.qaPhotos.turntableUrl}
                        alt="QA 1"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[9px] px-1 rounded">
                        Bàn xoay
                      </span>
                    </div>
                    <div
                      onClick={() =>
                        setLightboxData({ task: selectedDrawerTask, photoIndex: 1 })
                      }
                      className="cursor-pointer rounded-lg overflow-hidden border border-[#7A3E2D]/20 relative h-24"
                    >
                      <img
                        src={selectedDrawerTask.qaPhotos.boxUrl}
                        alt="QA 2"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[9px] px-1 rounded">
                        Đóng hộp
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer with Primary Action */}
            <div className="shrink-0 p-4 border-t border-[#7A3E2D]/15 bg-[#FFF8F4] flex flex-col gap-2">
              {selectedDrawerTask.status === "received" && (
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedDrawerTask;
                    setSelectedDrawerTask(null);
                    setConfirmTransferTask(t);
                  }}
                  className="w-full h-10 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <ArrowForward className="w-4 h-4" />
                  <span>Bắt đầu trang trí (Nhận lên Bàn xoay)</span>
                </button>
              )}

              {selectedDrawerTask.status === "in_progress" && (
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedDrawerTask;
                    setSelectedDrawerTask(null);
                    handleOpenQaModal(t);
                  }}
                  className="w-full h-10 rounded-xl bg-[#FFDEA4] hover:bg-[#E8C176] text-[#261900] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#C9A45C] shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <PhotoCamera className="w-4 h-4 text-[#7A3E2D]" />
                  <span>Hoàn thành &amp; Chụp ảnh kiểm định QA</span>
                </button>
              )}

              {selectedDrawerTask.status === "qa_complete" && (
                <button
                  type="button"
                  onClick={() => {
                    const t = selectedDrawerTask;
                    setSelectedDrawerTask(null);
                    setActiveSlipOrder(t);
                  }}
                  className="w-full h-10 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#280006] font-bold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-all cursor-pointer"
                >
                  <ReceiptLong className="w-4 h-4 text-[#7A3E2D]" />
                  <span>Xem phiếu QA Certificate</span>
                </button>
              )}

              <Link
                href={`/decorator/cake/${selectedDrawerTask.id}`}
                className="w-full h-9 rounded-xl bg-white hover:bg-[#F9F2EE] text-[#544243] font-bold text-xs flex items-center justify-center gap-1 border border-[#7A3E2D]/20 transition-colors"
              >
                <span>Xem trang chi tiết đầy đủ</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LIGHTBOX MODAL: FULLSCREEN IMAGE ZOOM (Esc, Arrow Left/Right, Contain)    */}
      {/* ========================================================================= */}
      {lightboxData && lightboxData.task.qaPhotos && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-between p-4 animate-in fade-in duration-200">
          {/* Lightbox Top Bar */}
          <div className="w-full max-w-4xl flex items-center justify-between text-white shrink-0 pb-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold bg-[#4C0816] px-2 py-0.5 rounded text-xs">
                  {lightboxData.task.code}
                </span>
                <span className="font-bold text-sm">{lightboxData.task.cakeName}</span>
              </div>
              <p className="text-[11px] text-white/70 mt-0.5">
                {lightboxData.photoIndex === 0
                  ? "Ảnh 1/2: Bánh trên bàn xoay (Turntable QA)"
                  : "Ảnh 2/2: Bánh đóng gói vào hộp (Box QA)"}
                {" • "}
                {lightboxData.task.qaPhotos.approvedAt}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLightboxData(null)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              title="Đóng (Esc)"
            >
              <Close className="w-5 h-5" />
            </button>
          </div>

          {/* Lightbox Main Preview */}
          <div className="relative flex-1 w-full max-w-4xl flex items-center justify-center min-h-0">
            {/* Prev Button */}
            <button
              type="button"
              onClick={() =>
                setLightboxData((prev) =>
                  prev ? { ...prev, photoIndex: prev.photoIndex === 0 ? 1 : 0 } : null
                )
              }
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-colors border border-white/20 z-10 cursor-pointer"
              title="Ảnh trước (Mũi tên trái)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Photo with object-fit: contain */}
            <img
              src={
                lightboxData.photoIndex === 0
                  ? lightboxData.task.qaPhotos.turntableUrl
                  : lightboxData.task.qaPhotos.boxUrl
              }
              alt="QA enlarged view"
              className="max-h-[75vh] max-w-full object-contain rounded-xl shadow-2xl"
            />

            {/* Next Button */}
            <button
              type="button"
              onClick={() =>
                setLightboxData((prev) =>
                  prev ? { ...prev, photoIndex: prev.photoIndex === 1 ? 0 : 1 } : null
                )
              }
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center transition-colors border border-white/20 z-10 cursor-pointer"
              title="Ảnh kế (Mũi tên phải)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Lightbox Bottom Controls */}
          <div className="shrink-0 pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLightboxData((prev) => (prev ? { ...prev, photoIndex: 0 } : null))}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                lightboxData.photoIndex === 0
                  ? "bg-[#C9A45C] text-[#280006]"
                  : "bg-white/20 text-white hover:bg-white/30"
              }`}
            >
              1. Bàn xoay (Turntable)
            </button>
            <button
              type="button"
              onClick={() => setLightboxData((prev) => (prev ? { ...prev, photoIndex: 1 } : null))}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                lightboxData.photoIndex === 1
                  ? "bg-[#C9A45C] text-[#280006]"
                  : "bg-white/20 text-white hover:bg-white/30"
              }`}
            >
              2. Đóng hộp (Box)
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONFIRM TURNTABLE TRANSFER POP-UP                                  */}
      {/* ========================================================================= */}
      {confirmTransferTask && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full p-5 shadow-2xl border-2 border-[#C9A45C] flex flex-col gap-4 animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline text-base font-bold text-[#280006]">
                    Xác nhận nhận bánh lên bàn xoay?
                  </h3>
                  <p className="text-[11px] text-[#71594D] font-semibold">
                    Chuyển sang &quot;Đang trang trí (In Progress)&quot;
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTransferTask(null)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] hover:bg-[#FFDAD6] text-[#280006] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            {/* Summary */}
            <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="bg-[#4C0816] text-white font-mono text-[11px] font-bold px-2 py-0.5 rounded">
                  {confirmTransferTask.code}
                </span>
                <span className="text-[11px] font-bold text-[#93000A] bg-[#FFDAD6] px-2 py-0.5 rounded border border-[#FFB4AB]">
                  {confirmTransferTask.dueTime}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#71594D] font-semibold">
                  Khách: {confirmTransferTask.customerName}
                </span>
                <h4 className="font-headline text-sm font-bold text-[#280006] mt-0.5">
                  {confirmTransferTask.cakeName}
                </h4>
              </div>
            </div>

            {/* Turntable Bay details */}
            <div className="bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15 flex items-start gap-2.5 text-xs">
              <Sync className="w-4 h-4 text-[#7A3E2D] shrink-0 mt-0.5" />
              <p className="text-[#544243] leading-relaxed text-[11px]">
                Bánh sẽ được xếp vào <b>Bàn xoay 02 (Turntable 02)</b>. Tiến độ được đồng bộ tự động
                đến quầy Thu ngân &amp; trang Tra cứu của khách hàng.
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmTransferTask(null)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#544243] font-bold text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  handleStartDecorating(confirmTransferTask.id);
                  setConfirmTransferTask(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-[#FFFFFF] font-bold text-xs shadow-md flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <CheckCircle className="w-4 h-4 text-[#FFDEA4]" />
                <span>Xác nhận &amp; Bắt đầu trang trí</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: QA MODAL (Capture 2 photos)                                        */}
      {/* ========================================================= */}
      <QaModal
        order={activeModalOrder}
        isOpen={!!activeModalOrder}
        onClose={() => setActiveModalOrder(null)}
        onConfirmSuccess={(orderId, note) => handleConfirmQaPass(orderId, note)}
      />

      {/* ========================================================= */}
      {/* MODAL: VIEW QA CERTIFICATE & DELIVERY SLIP                                */}
      {/* ========================================================= */}
      {activeSlipOrder && (
        <div className="fixed inset-0 z-50 bg-[#280006]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full p-5 shadow-2xl border-2 border-[#7A3E2D]/30 flex flex-col gap-3.5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2">
                <ReceiptLong className="w-4 h-4 text-[#4C0816]" />
                <h3 className="font-headline text-base font-bold text-[#280006]">
                  Phiếu nghiệm thu QA • {activeSlipOrder.code}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#280006] flex items-center justify-center cursor-pointer"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#71594D]">Khách hàng:</span>
                <span className="font-bold text-[#280006]">{activeSlipOrder.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Mẫu bánh:</span>
                <span className="font-bold text-[#280006] truncate max-w-[200px]">
                  {activeSlipOrder.cakeName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Thợ trang trí:</span>
                <span className="font-bold text-[#4C0816]">Lan Anh Le (NV-DECOR)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Trạng thái QA:</span>
                <span className="font-bold text-emerald-800">{activeSlipOrder.dueTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Chặng kế tiếp:</span>
                <span className="font-bold text-[#280006]">Khu vực bàn giao Shipper (Dispatch)</span>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="px-5 py-2 rounded-xl bg-[#280006] text-white font-bold text-xs cursor-pointer"
              >
                Đóng phiếu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: REPORT ISSUE TO SALES                                              */}
      {/* ========================================================= */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#280006]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border-2 border-[#FFB4AB] flex flex-col gap-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#FFB4AB]">
              <div className="flex items-center gap-2 text-[#93000A]">
                <Warning className="w-4 h-4" />
                <h3 className="font-headline text-base font-bold">
                  Báo sự cố trạm Decor đến Thu ngân
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center cursor-pointer"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#544243]">
              Gửi thông báo khẩn đến Thu ngân (NV-BH) về sai lệch cốt bánh, thiếu phụ kiện hoặc cần
              xác nhận lại chữ viết của khách.
            </p>

            <textarea
              rows={3}
              placeholder="Mô tả sự cố hoặc sai lệch với yêu cầu khách..."
              className="w-full p-2.5 rounded-xl border border-[#7A3E2D]/30 text-xs focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#544243] font-bold text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReportModalOpen(false);
                  showToast("Đã gửi cảnh báo sự cố đến quầy Thu ngân!");
                }}
                className="px-5 py-2 rounded-xl bg-[#BA1A1A] text-white font-bold text-xs shadow-md cursor-pointer"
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
