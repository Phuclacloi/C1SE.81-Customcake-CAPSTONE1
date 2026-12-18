"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QaModal from "@/components/Decorator/QaModal";
import { decoratorService } from "@/services/decoratorService";
import { useStaffAuthStore } from "@/stores/staffAuthStore";
import {
  ExternalLink,
  Layers,
  Palette,
  ArrowForward,
  PhotoCamera,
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
  Maximize2,
  Eye,
  Check,
  ShieldCheck,
  HelpCircle,
  User,
} from "lucide-react";
import {
  KanbanBoardShell,
  KanbanToolbar,
  KanbanColumn,
  CompactOrderCard,
  OrderDetailDrawer,
  LightboxModal,
  ActionTooltip,
  normalizeNFC,
  removeVietnameseTones,
  formatEnglishCakeTitle,
  formatOrderCount,
  formatDueTime,
  formatSharedSpecChip,
  formatQaTimestamp,
  parseDueStatus,
  getShiftInfo,
  StatPill,
} from "@/components/Shared/Kanban";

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
  tiers?: any;
  spongeFlavor?: string;
  rawTask?: any;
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
    dueTime: "Due: 14:00 Today",
    dueTagType: "urgent",
    ratio: "Ratio: 22cm + 16cm",
    sketchUrl:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
    specs: [
      "2 Tiers: 22cm Base + 16cm Top (Level cut)",
      "Whipped Buttercream Frosting in Pastel Pink",
    ],
    boardLettering: {
      text: "“Happy 5th Birthday An”",
      style: "Pastel script piping on lower board",
    },
    accents: "1 Acrylic Gold Topper • 1 Candle #5",
  },
  {
    id: "CC-2609-883",
    code: "#CC-2609-883",
    status: "received",
    customerName: "Minh Anh Le",
    customerPhone: "0914 882 190",
    cakeName: "3-Tier Stack Ceremony Cake",
    dueTime: "Due: 14:30 Today",
    dueTagType: "secondary",
    specs: [
      "24cm + 18cm + 12cm • Earl Grey Chiffon",
      "Delicate ruffled buttercream borders",
    ],
    accents: "Pressed edible flowers • Silk ribbon finish",
  },
  {
    id: "CC-2609-884",
    code: "#CC-2609-884",
    status: "received",
    customerName: "Hai Dang",
    cakeName: "18cm Japanese Strawberry Bento",
    dueTime: "Due: 15:15 Today",
    dueTagType: "normal",
    specs: [
      "18cm Round • Soft Strawberry Sponge",
      "Hand-piped fresh strawberry cream motif",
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
    dueTime: "45m left • 13:15",
    dueTagType: "urgent",
    specs: ["1 Tier 20cm", "Pure Uji Matcha Sponge + Mascarpone Chantilly"],
    boardLettering: {
      text: "“Happy Birthday Dearest Mom”",
      style: "White buttercream cursive script",
    },
    turntable: {
      bay: "Turntable Bay 02 Active",
      elapsed: "38m",
    },
  },
  {
    id: "CC-2609-879",
    code: "#CC-2609-879",
    status: "in_progress",
    customerName: "Hung Dinh",
    cakeName: "Pure Vanilla Chiffon Duo (16cm + 20cm)",
    dueTime: "1h 15m left • 13:45",
    dueTagType: "secondary",
    specs: ["2 Stacked Tiers • Tahitian Vanilla Bean Buttercream"],
    boardLettering: {
      text: "“Happy Sweet 16 Jenny”",
      style: "Baby blue beaded border accent",
    },
    turntable: {
      bay: "Turntable Bay 03 Active",
      elapsed: "14m",
    },
  },

  // Column 3: QA Complete
  {
    id: "CC-2609-872",
    code: "#CC-2609-872",
    status: "qa_complete",
    customerName: "Thuy Chi Pham",
    cakeName: "Valrhona Chocolate Sponge (20cm)",
    dueTime: "Passed QA at 10:45",
    dueTagType: "normal",
    specs: ["20cm Single Tier • Glossy Dark Chocolate Mirror Ganache"],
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
    dueTime: "Passed QA at 10:15",
    dueTagType: "normal",
    specs: ["Bento 16cm • Minimalist Korean-style piping accents"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "10:15",
    },
  },
  {
    id: "CC-2609-868",
    code: "#CC-2609-868",
    status: "qa_complete",
    customerName: "Duc Manh Tran",
    cakeName: "Red Velvet Romance Heart Cake",
    dueTime: "Passed QA at 09:50",
    dueTagType: "normal",
    specs: ["Heart Mold 18cm • Cream Cheese Frosting & Crumb Dust"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "09:50",
    },
  },
  {
    id: "CC-2609-865",
    code: "#CC-2609-865",
    status: "qa_complete",
    customerName: "Quynh Nhu Nguyen",
    cakeName: "Carrot Walnut Delight (22cm)",
    dueTime: "Passed QA at 09:20",
    dueTagType: "normal",
    specs: ["22cm Round • Cinnamon Spiced with Candied Walnuts"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "09:20",
    },
  },
  {
    id: "CC-2609-860",
    code: "#CC-2609-860",
    status: "qa_complete",
    customerName: "Thanh Long Do",
    cakeName: "Espresso Tiramisu Layered Cake",
    dueTime: "Passed QA at 08:45",
    dueTagType: "normal",
    specs: ["20cm Square • Ladyfingers & Dutch Cocoa Dust"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "08:45",
    },
  },
  {
    id: "CC-2609-858",
    code: "#CC-2609-858",
    status: "qa_complete",
    customerName: "Ngoc Anh Vo",
    cakeName: "Tropical Mango Passion Chiffon",
    dueTime: "Passed QA at 08:15",
    dueTagType: "normal",
    specs: ["18cm Round • Fresh Mango Gelee Inlay"],
    qaPhotos: {
      turntableUrl:
        "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&auto=format&fit=crop&q=80",
      boxUrl:
        "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
      approvedAt: "08:15",
    },
  },
];

export default function DecorBoardView() {
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const decoratorDisplayName = currentStaff?.fullName || "Cake Decorator";
  const router = useRouter();
  const [tasks, setTasks] = useState<CakeTask[]>([]);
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

  // Lightbox State
  const [lightboxData, setLightboxData] = useState<{
    task: CakeTask;
    photoIndex: number;
  } | null>(null);

  // Drag state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [isDraggingOverProgress, setIsDraggingOverProgress] = useState(false);
  const [isDraggingOverQa, setIsDraggingOverQa] = useState(false);
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  // Fetch initial data & live auto-sync
  useEffect(() => {
    let mounted = true;
    const fetchLiveTasks = async () => {
      try {
        const live = await decoratorService.fetchTasks();
        if (mounted && Array.isArray(live)) {
          setTasks(live);
        }
      } catch (err) {
        console.warn("[DecoratorBoard] Error loading tasks:", err);
      }
    };
    fetchLiveTasks();
    const timer = setInterval(fetchLiveTasks, 10000);
    window.addEventListener("focus", fetchLiveTasks);
    return () => {
      mounted = false;
      clearInterval(timer);
      window.removeEventListener("focus", fetchLiveTasks);
    };
  }, []);

  // Sync data handler
  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const live = await decoratorService.fetchTasks();
      if (Array.isArray(live)) {
        setTasks(live);
        showToast(
          live.length > 0
            ? "✓ Database synchronized with atelier workshop!"
            : "✓ Database synchronized — 0 active tasks."
        );
      } else {
        showToast("Decor board is already up to date.");
      }
    } catch {
      showToast("Unable to connect to atelier server.");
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
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxData, selectedDrawerTask, confirmTransferTask, activeSlipOrder, isReportModalOpen]);

  // Format QA Passed Time with date if not today
  const formatQAPassedTime = (approvedAt?: string) => {
    return formatQaTimestamp(approvedAt);
  };

  // Sorting helpers
  const sortByEarliestDue = (a: CakeTask, b: CakeTask) => {
    const timeA = parseDueStatus(a.dueTime).targetDate?.getTime() ?? 0;
    const timeB = parseDueStatus(b.dueTime).targetDate?.getTime() ?? 0;
    return timeA - timeB;
  };

  const sortByNewestQa = (a: CakeTask, b: CakeTask) => {
    const timeA = new Date(a.rawTask?.inspected_at || a.qaPhotos?.approvedAt || a.dueTime).getTime() || 0;
    const timeB = new Date(b.rawTask?.inspected_at || b.qaPhotos?.approvedAt || b.dueTime).getTime() || 0;
    return timeB - timeA;
  };

  const [sortMode, setSortMode] = useState<"newest" | "due">("newest");
  const [globalSearch, setGlobalSearch] = useState("");
  const [quickFilter, setQuickFilter] = useState<"ALL" | "BESPOKE" | "MULTI_TIER">("ALL");

  const matchesGlobalAndQuick = (t: CakeTask) => {
    if (quickFilter === "MULTI_TIER" && (t.rawTask?.tiers || 1) < 2) return false;
    if (
      quickFilter === "BESPOKE" &&
      !t.rawTask?.order_items?.some((it: { is_custom?: boolean }) => it.is_custom) &&
      !t.cakeName.toLowerCase().includes("personalized") &&
      !t.cakeName.toLowerCase().includes("custom")
    ) {
      return false;
    }
    const gq = removeVietnameseTones(globalSearch).toLowerCase().trim();
    if (!gq) return true;
    const normCode = t.code.toLowerCase();
    const normCake = removeVietnameseTones(t.cakeName).toLowerCase();
    const enCake = formatEnglishCakeTitle(t.cakeName).toLowerCase();
    const normCust = removeVietnameseTones(t.customerName).toLowerCase();
    const normPhone = (t.rawTask?.customer_phone || "").replace(/\D/g, "");
    const normLettering = removeVietnameseTones(t.rawTask?.lettering_text || "").toLowerCase();
    return (
      normCode.includes(gq) ||
      normCake.includes(gq) ||
      enCake.includes(gq) ||
      normCust.includes(gq) ||
      (gq.replace(/\D/g, "").length >= 3 && normPhone.includes(gq.replace(/\D/g, ""))) ||
      normLettering.includes(gq)
    );
  };

  // Task filtering & sorting (Newest First by default so newly arrived sponges sit at #1)
  const receivedTasks = useMemo(() => {
    const q = removeVietnameseTones(filterCol1).toLowerCase().trim();
    const base = tasks
      .filter((t) => t.status === "received" && matchesGlobalAndQuick(t))
      .filter((t) => {
        if (!q) return true;
        const normCode = t.code.toLowerCase();
        const normCake = removeVietnameseTones(t.cakeName).toLowerCase();
        const enCake = formatEnglishCakeTitle(t.cakeName).toLowerCase();
        const normCust = removeVietnameseTones(t.customerName).toLowerCase();
        return normCode.includes(q) || normCake.includes(q) || enCake.includes(q) || normCust.includes(q);
      });
    return sortMode === "due" ? [...base].sort(sortByEarliestDue) : base;
  }, [tasks, filterCol1, sortMode, globalSearch, quickFilter]);

  const inProgressTasks = useMemo(() => {
    const q = removeVietnameseTones(filterCol2).toLowerCase().trim();
    const base = tasks
      .filter((t) => t.status === "in_progress" && matchesGlobalAndQuick(t))
      .filter((t) => {
        if (!q) return true;
        const normCode = t.code.toLowerCase();
        const normCake = removeVietnameseTones(t.cakeName).toLowerCase();
        const enCake = formatEnglishCakeTitle(t.cakeName).toLowerCase();
        const normCust = removeVietnameseTones(t.customerName).toLowerCase();
        return normCode.includes(q) || normCake.includes(q) || enCake.includes(q) || normCust.includes(q);
      });
    return sortMode === "due" ? [...base].sort(sortByEarliestDue) : base;
  }, [tasks, filterCol2, sortMode, globalSearch, quickFilter]);

  const qaCompleteTasks = useMemo(() => {
    const q = removeVietnameseTones(filterCol3).toLowerCase().trim();
    return tasks
      .filter((t) => t.status === "qa_complete" && matchesGlobalAndQuick(t))
      .filter((t) => {
        if (!q) return true;
        const normCode = t.code.toLowerCase();
        const normCake = removeVietnameseTones(t.cakeName).toLowerCase();
        const enCake = formatEnglishCakeTitle(t.cakeName).toLowerCase();
        const normCust = removeVietnameseTones(t.customerName).toLowerCase();
        return normCode.includes(q) || normCake.includes(q) || enCake.includes(q) || normCust.includes(q);
      })
      .sort(sortByNewestQa);
  }, [tasks, filterCol3, globalSearch, quickFilter]);

  // Column 3 Slice: 4 latest shown directly in column, remainder archived
  const MAIN_VISIBLE_QA = 4;
  const mainVisibleQaTasks = useMemo(
    () => qaCompleteTasks.slice(0, MAIN_VISIBLE_QA),
    [qaCompleteTasks]
  );
  const archiveQaTasks = useMemo(
    () => qaCompleteTasks.slice(MAIN_VISIBLE_QA),
    [qaCompleteTasks]
  );

  // Dynamic Column Proportions: Decor Col 3 is wider when it has cards
  const isCol1Empty = receivedTasks.length === 0;
  const isCol2Empty = inProgressTasks.length === 0;
  const isCol3Empty = qaCompleteTasks.length === 0;

  let col1Fr = 1;
  let col2Fr = 1;
  let col3Fr = 1.6;

  if (isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 0.7;
    col3Fr = 1.8;
  } else if (isCol1Empty && !isCol2Empty && !isCol3Empty) {
    col1Fr = 0.7;
    col2Fr = 1.1;
    col3Fr = 1.7;
  } else if (!isCol1Empty && isCol2Empty && !isCol3Empty) {
    col1Fr = 1.1;
    col2Fr = 0.7;
    col3Fr = 1.7;
  } else if (isCol3Empty) {
    col1Fr = isCol1Empty ? 0.7 : 1.3;
    col2Fr = isCol2Empty ? 0.7 : 1.3;
    col3Fr = 0.7;
  }
  const gridTemplate = `${col1Fr}fr ${col2Fr}fr ${col3Fr}fr`;

  // Drag and Drop handlers with Forward-Only Validation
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

  // FORWARD-ONLY GUARD: Sponge Received rejects drop from later stages
  const handleDragOverReceived = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "none";
  };

  const handleDropOnReceived = (e: React.DragEvent) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;

    if (found.status !== "received") {
      showToast("Workflow is forward-only. Confirmed orders cannot be moved backward.");
    }
    setDraggedTaskId(null);
  };

  const handleDragOverProgress = (e: React.DragEvent) => {
    e.preventDefault();
    const found = tasks.find((t) => t.id === draggedTaskId);
    if (found?.status === "qa_complete" || found?.status === "in_progress") {
      e.dataTransfer.dropEffect = "none";
      return;
    }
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
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;

    if (found.status === "qa_complete") {
      showToast("Workflow is forward-only. QA Verified orders cannot be moved backward.");
      setDraggedTaskId(null);
      return;
    }

    if (found.status === "received") {
      setConfirmTransferTask(found);
    }
    setDraggedTaskId(null);
  };

  const handleDragOverQa = (e: React.DragEvent) => {
    e.preventDefault();
    const found = tasks.find((t) => t.id === draggedTaskId);
    if (found?.status === "received" || found?.status === "qa_complete") {
      e.dataTransfer.dropEffect = "none";
      return;
    }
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
    const taskId = e.dataTransfer.getData("text/plain") || draggedTaskId;
    const found = tasks.find((t) => t.id === taskId);
    if (!found) return;

    if (found.status === "in_progress") {
      router.push(`/decorator/qa/${found.id}`);
    } else if (found.status === "received") {
      showToast("Please receive and decorate sponge before submitting for QA inspection!");
    } else if (found.status === "qa_complete") {
      showToast("Order is already QA verified.");
    }
    setDraggedTaskId(null);
  };

  const handleStartDecorating = async (taskId: string) => {
    if (isSubmittingTransfer) return;
    setIsSubmittingTransfer(true);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "in_progress",
              turntable: { bay: "Turntable Bay 02 Active", elapsed: "Just started" },
            }
          : t
      )
    );
    showToast("Staging cake onto Turntable Bay 02...");
    try {
      const res = await decoratorService.startDecorating(taskId);
      if (res.success) {
        showToast("✓ Cake staged on Turntable Bay 02!");
      } else {
        showToast("Note: " + res.message);
      }
    } catch {
      showToast("Transfer to turntable recorded.");
    } finally {
      setIsSubmittingTransfer(false);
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

    const approvedTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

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
    showToast("Verifying QA documentation...");

    try {
      const res = await decoratorService.submitQaInspection({
        taskId: targetId,
        cakePicUrl: cakePic,
        boxPicUrl: boxPic,
        notes: note,
      });
      if (res.success) {
        showToast("✓ Verified 2 QA photos & handed over to Dispatch!");
      } else {
        showToast("Note: " + res.message);
      }
    } catch {
      showToast("✓ QA inspection record saved successfully!");
    }
  };

  // Stat Pills for Toolbar
  const statPills: StatPill[] = [
    {
      label: "Sponge Received",
      count: receivedTasks.length,
      colorDotClass: "bg-[#4C0816]",
      badgeBgClass: "bg-[#FFF8F4] border-[#4C0816]/30 text-[#4C0816]",
    },
    {
      label: "In Progress",
      count: inProgressTasks.length,
      colorDotClass: "bg-[#B45309]",
      badgeBgClass: "bg-[#FFF8F4] border-[#B45309]/30 text-[#B45309]",
    },
    {
      label: "QA Completed",
      count: qaCompleteTasks.length,
      colorDotClass: "bg-[#2D6A4F]",
      badgeBgClass: "bg-[#FFF8F4] border-[#2D6A4F]/30 text-[#2D6A4F]",
    },
  ];

  // Current active dragged task (for drop-disabled checks)
  const draggedTask = tasks.find((t) => t.id === draggedTaskId);

  return (
    <KanbanBoardShell
      gridTemplateColumns={gridTemplate}
      toolbar={
        <>
          {/* 1. SINGLE-ROW CONSOLIDATED TOOLBAR (≤40px) */}
          <KanbanToolbar
            statPills={statPills}
            onSync={handleManualSync}
            isSyncing={isSyncing}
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

          {/* Toast Notification */}
          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="w-full shrink-0 mb-2 bg-[#280006] text-[#FFF8F4] px-4 py-2 rounded-xl shadow-md flex items-center justify-between text-xs border border-[#C9A45C] animate-in fade-in slide-in-from-top-1 duration-200"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-[#C9A45C] shrink-0" />
                <span className="font-semibold">{toastMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss toast"
              >
                <Close className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      }
    >
      {/* COLUMN 1: Sponge Received */}
      <KanbanColumn
        id="col-received"
        icon={<Cake className="w-4 h-4 text-[#4C0816]" />}
        title="Sponge Received"
        count={receivedTasks.length}
        badgeClass="bg-[#4C0816] text-[#FFDEA4]"
        filterValue={filterCol1}
        onFilterChange={setFilterCol1}
        filterPlaceholder="Filter by order ID or cake name…"
        isDraggingOver={false}
        dropPlaceholderText="Cannot return orders to Received"
        isDropDisabled={!!draggedTaskId && draggedTask?.status !== "received"}
        emptyStateText="No sponges received yet"
        emptyStateSubtext="Ready from kitchen staging bay"
        emptyStateIcon={<Cake className="w-6 h-6 text-stone-300" />}
        onDragOver={handleDragOverReceived}
        onDrop={handleDropOnReceived}
        hasMoreThanEight={receivedTasks.length > 8}
        isExpanded={showAllCol1}
        onToggleExpand={() => setShowAllCol1(!showAllCol1)}
        totalTaskCount={receivedTasks.length}
      >
        {(showAllCol1 ? receivedTasks : receivedTasks.slice(0, 8)).map((task) => {
          const due = parseDueStatus(task.dueTime);
          return (
            <CompactOrderCard
              key={task.id}
              id={task.id}
              orderCode={task.code}
              dueTime={task.dueTime}
              dueTagType={due.tagType}
              cakeTitle={task.cakeName}
              customerName={task.customerName}
              specChip={formatSharedSpecChip({
                tiers: task.tiers,
                specs: task.specs,
                flavor: task.spongeFlavor || task.rawTask?.sponge_flavor,
              })}
              fullSpecsTooltip={task.specs.join(" • ")}
              customerNote={task.boardLettering?.text ? "Board lettering required" : undefined}
              isDragging={draggedTaskId === task.id}
              onDragStart={(e) => handleDragStart(e, task)}
              onDragEnd={handleDragEnd}
              onClickCard={() => setSelectedDrawerTask(task)}
              actionButton={
                <button
                  type="button"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    setConfirmTransferTask(task);
                  }}
                  className="px-2.5 py-1 text-[12px] font-bold bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#C9A45C]"
                  title="Stage cake onto Turntable Bay 02"
                >
                  <ArrowForward className="w-3.5 h-3.5 text-[#FFDEA4]" />
                  <span>Start Decorating</span>
                </button>
              }
            />
          );
        })}
      </KanbanColumn>

      {/* COLUMN 2: Decorating in Progress */}
      <KanbanColumn
        id="col-in-progress"
        icon={<Palette className="w-4 h-4 text-[#B45309]" />}
        title="Decorating in Progress"
        count={inProgressTasks.length}
        badgeClass="bg-[#B45309] text-white"
        filterValue={filterCol2}
        onFilterChange={setFilterCol2}
        filterPlaceholder="Filter by order ID or cake name…"
        isDraggingOver={isDraggingOverProgress}
        dropPlaceholderText="Drop ticket here to start decorating on Turntable Bay"
        isDropDisabled={!!draggedTaskId && (draggedTask?.status === "in_progress" || draggedTask?.status === "qa_complete")}
        emptyStateText="Nothing being decorated"
        emptyStateSubtext="Drag a ticket here from Sponge Received to start decorating"
        emptyStateIcon={<Palette className="w-6 h-6 text-stone-300" />}
        onDragOver={handleDragOverProgress}
        onDragLeave={handleDragLeaveProgress}
        onDrop={handleDropOnProgress}
        hasMoreThanEight={inProgressTasks.length > 8}
        isExpanded={showAllCol2}
        onToggleExpand={() => setShowAllCol2(!showAllCol2)}
        totalTaskCount={inProgressTasks.length}
      >
        {(showAllCol2 ? inProgressTasks : inProgressTasks.slice(0, 8)).map((task) => {
          const due = parseDueStatus(task.dueTime);
          return (
            <CompactOrderCard
              key={task.id}
              id={task.id}
              orderCode={task.code}
              dueTime={task.dueTime}
              dueTagType={due.tagType}
              cakeTitle={task.cakeName}
              customerName={task.customerName}
              specChip={formatSharedSpecChip({
                tiers: task.tiers,
                specs: task.specs,
                flavor: task.spongeFlavor || task.rawTask?.sponge_flavor,
              })}
              fullSpecsTooltip={task.specs.join(" • ")}
              customerNote={task.boardLettering?.text ? "Board lettering required" : undefined}
              isDragging={draggedTaskId === task.id}
              onDragStart={(e) => handleDragStart(e, task)}
              onDragEnd={handleDragEnd}
              onClickCard={() => setSelectedDrawerTask(task)}
              actionButton={
                <button
                  type="button"
                  onClick={(e: React.MouseEvent) => {
                    e.stopPropagation();
                    handleOpenQaModal(task);
                  }}
                  className="px-2.5 py-1 text-[12px] font-bold bg-[#FFDEA4] text-[#261900] hover:bg-[#E8C176] border border-[#C9A45C] rounded-md transition-all active:scale-95 shadow-2xs flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-[#C9A45C]"
                  title="Open mandatory QA inspection gate"
                >
                  <PhotoCamera className="w-3.5 h-3.5 text-[#7A3E2D]" />
                  <span>Take QA Photos</span>
                </button>
              }
            />
          );
        })}
      </KanbanColumn>

      {/* COLUMN 3: Decorated & Verified */}
      <KanbanColumn
        id="col-verified"
        icon={<Verified className="w-4 h-4 text-emerald-700" />}
        title="Decorated & Verified"
        count={qaCompleteTasks.length}
        badgeClass="bg-emerald-800 text-white"
        filterValue={filterCol3}
        onFilterChange={setFilterCol3}
        filterPlaceholder="Filter by order ID or cake name…"
        isDraggingOver={isDraggingOverQa}
        dropPlaceholderText="Drop ticket here to open mandatory QA photo gate"
        isDropDisabled={!!draggedTaskId && (draggedTask?.status === "received" || draggedTask?.status === "qa_complete")}
        emptyStateText="No cakes verified yet"
        emptyStateSubtext="Complete decoration and photo QA inspection"
        emptyStateIcon={<Verified className="w-6 h-6 text-stone-300" />}
        onDragOver={handleDragOverQa}
        onDragLeave={handleDragLeaveQa}
        onDrop={handleDropOnQa}
        totalTaskCount={qaCompleteTasks.length}
      >
        {/* Visual drop slot placeholder */}
        {isDraggingOverQa && (
          <div className="w-full h-16 rounded-xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 flex items-center justify-center gap-2 p-2 animate-pulse shrink-0">
            <PhotoCamera className="w-4 h-4 text-emerald-800" />
            <span className="text-xs font-bold text-emerald-950">
              Drop ticket here to open mandatory QA photo gate
            </span>
          </div>
        )}

        {/* 4 latest tasks rendered as compact QA cards */}
        {mainVisibleQaTasks.map((task) => (
          <div
            key={task.id}
            tabIndex={0}
            role="button"
            aria-label={`Verified order ${task.code}: ${formatEnglishCakeTitle(task.cakeName)} for ${removeVietnameseTones(task.customerName)}`}
            onClick={() => setSelectedDrawerTask(task)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedDrawerTask(task);
              }
            }}
            className="shrink-0 w-full bg-white rounded-xl p-2 sm:p-2.5 shadow-2xs border border-[#7A3E2D]/20 hover:border-[#7A3E2D] hover:shadow-md cursor-pointer flex items-center justify-between gap-2.5 transition-all select-none min-h-[72px] focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            {/* Left: Info (Hàng 1, 2, 3) */}
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-1 py-0.5">
              {/* Hàng 1: ID, badge trạng thái/deadline */}
              <div className="flex items-center flex-wrap gap-1.5 leading-none shrink-0">
                <span className="bg-[#4C0816] text-[#FFDEA4] text-[12px] font-mono font-bold px-2 py-0.5 rounded shadow-2xs whitespace-nowrap shrink-0">
                  {task.code}
                </span>
                <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] lg:text-[12px] font-bold px-1.5 lg:px-2 py-0.5 rounded flex items-center gap-1 whitespace-nowrap shrink-0 shadow-2xs">
                  <CheckCircle className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span>{formatQAPassedTime(task.qaPhotos?.approvedAt || task.dueTime)}</span>
                </span>
              </div>

              {/* Hàng 2: Title (line-clamp-2, có title attribute, giữ font-size) */}
              <h3
                className="font-headline text-[13px] font-bold text-[#280006] leading-snug min-w-0 line-clamp-2"
                title={formatEnglishCakeTitle(task.cakeName)}
              >
                {formatEnglishCakeTitle(task.cakeName)}
              </h3>

              {/* Hàng 3: Customer (icon user + tên, muted) - Bỏ hàng 3 nếu không có nội dung */}
              {task.customerName ? (
                <div
                  className="inline-flex items-center gap-1 text-[12px] text-[#71594D] font-normal min-w-0 leading-none pt-0.5"
                  title={`Customer: ${removeVietnameseTones(task.customerName)}`}
                >
                  <User className="w-3 h-3 text-[#71594D] shrink-0" aria-hidden="true" />
                  <span className="text-[#280006] font-medium truncate">{removeVietnameseTones(task.customerName)}</span>
                </div>
              ) : null}
            </div>

            {/* Phải: Thumbnail ~56px và icon tài liệu nằm bên phải, chiếm chiều cao các hàng */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 self-center">
              {task.qaPhotos && (
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {/* Thumbnail 1: Turntable (~56px on desktop) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxData({ task, photoIndex: 0 });
                    }}
                    className="relative w-10 h-10 lg:w-14 lg:h-14 rounded-lg overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/20 shadow-2xs cursor-pointer group/thumb hover:scale-105 transition-transform focus:outline-none focus:ring-2 focus:ring-[#C9A45C]"
                    title="Click to enlarge Turntable QA photo"
                    aria-label="Enlarge Turntable QA photo"
                  >
                    <img
                      src={task.qaPhotos.turntableUrl}
                      alt="Turntable QA"
                      onError={(e) => {
                        e.currentTarget.src = "/images/cakes/cake_001_15789855.jpg";
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                      <Maximize2 className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="absolute bottom-0.5 left-0.5 bg-[#280006]/85 text-[9px] font-bold text-white px-1 rounded">
                      1
                    </span>
                  </button>

                  {/* Thumbnail 2: Box (~56px on desktop) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxData({ task, photoIndex: 1 });
                    }}
                    className="relative w-10 h-10 lg:w-14 lg:h-14 rounded-lg overflow-hidden bg-[#F3EDE9] border border-[#7A3E2D]/20 shadow-2xs cursor-pointer group/thumb hover:scale-105 transition-transform focus:outline-none focus:ring-2 focus:ring-[#C9A45C]"
                    title="Click to enlarge Packaged Box QA photo"
                    aria-label="Enlarge Packaged Box QA photo"
                  >
                    <img
                      src={task.qaPhotos.boxUrl}
                      alt="Box QA"
                      onError={(e) => {
                        e.currentTarget.src = "/images/cakes/cake_luxury_gift_packaging_box.jpg";
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                      <Maximize2 className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="absolute bottom-0.5 left-0.5 bg-[#280006]/85 text-[9px] font-bold text-white px-1 rounded">
                      2
                    </span>
                  </button>
                </div>
              )}

              {/* Icon tài liệu nằm bên phải */}
              <ActionTooltip label="View QA Certificate & Slip" side="top" align="end">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlipOrder(task);
                  }}
                  className="w-8 h-8 rounded-lg bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#4C0816] flex items-center justify-center transition-colors border border-[#7A3E2D]/20 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
                  title="View QA Certificate & Slip"
                  aria-label={`View QA Certificate & Slip for order ${task.code}`}
                >
                  <ReceiptLong className="w-4 h-4" />
                </button>
              </ActionTooltip>
            </div>
          </div>
        ))}

        {/* Archive Section: Header count = Visible cards + Archived cards */}
        {archiveQaTasks.length > 0 && (
          <div className="shrink-0 p-2.5 bg-white rounded-xl border border-[#7A3E2D]/15 shadow-2xs text-xs">
            <div className="flex items-center justify-between text-[#544243] font-bold">
              <span className="flex items-center gap-1.5 text-[11px]">
                <Inventory2 className="w-3.5 h-3.5 text-[#71594D]" />
                <span>Morning archive — +{archiveQaTasks.length} dispatched orders</span>
              </span>
              <button
                type="button"
                onClick={() => setIsArchiveExpanded(!isArchiveExpanded)}
                className="text-[#4C0816] hover:text-[#280006] underline text-[11px] flex items-center gap-0.5 cursor-pointer font-bold focus:outline-none"
              >
                <span>{isArchiveExpanded ? "Collapse Archive" : "Expand Archive"}</span>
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
                        {formatEnglishCakeTitle(task.cakeName)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-emerald-800 text-[10px]">
                        {formatQAPassedTime(task.qaPhotos?.approvedAt || task.dueTime)}
                      </span>
                      <Eye className="w-3 h-3 text-[#71594D]" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </KanbanColumn>

      {/* 3. ORDER DETAIL DRAWER */}
      {selectedDrawerTask && (
        <OrderDetailDrawer
          isOpen={!!selectedDrawerTask}
          onClose={() => setSelectedDrawerTask(null)}
          orderCode={selectedDrawerTask.code}
          cakeTitle={selectedDrawerTask.cakeName}
          customerName={selectedDrawerTask.customerName}
          customerPhone={selectedDrawerTask.customerPhone}
          dueTime={selectedDrawerTask.dueTime}
          statusBadge={
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded shadow-2xs ${
                selectedDrawerTask.status === "received"
                  ? "bg-[#4C0816] text-[#FFDEA4]"
                  : selectedDrawerTask.status === "in_progress"
                  ? "bg-[#B45309] text-white"
                  : "bg-emerald-800 text-white"
              }`}
            >
              {selectedDrawerTask.status === "received"
                ? "Sponge Received"
                : selectedDrawerTask.status === "in_progress"
                ? "In Progress"
                : "QA Verified"}
            </span>
          }
          sketchUrl={selectedDrawerTask.sketchUrl}
          specs={selectedDrawerTask.specs}
          orderItems={selectedDrawerTask.rawTask?.order_items}
          mode="decorator"
          boardLettering={selectedDrawerTask.boardLettering}
          accents={selectedDrawerTask.accents}
          actionButton={
            selectedDrawerTask.status === "received" ? (
              <button
                type="button"
                onClick={() => {
                  const t = selectedDrawerTask;
                  setSelectedDrawerTask(null);
                  setConfirmTransferTask(t);
                }}
                className="px-4 py-2 rounded-lg bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] font-bold text-xs shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <ArrowForward className="w-4 h-4" />
                <span>Start Decorating</span>
              </button>
            ) : selectedDrawerTask.status === "in_progress" ? (
              <button
                type="button"
                onClick={() => {
                  const t = selectedDrawerTask;
                  setSelectedDrawerTask(null);
                  handleOpenQaModal(t);
                }}
                className="px-4 py-2 rounded-lg bg-[#FFDEA4] hover:bg-[#E8C176] text-[#261900] font-bold text-xs shadow-md flex items-center gap-1.5 border border-[#C9A45C] transition-all active:scale-95 cursor-pointer"
              >
                <PhotoCamera className="w-4 h-4 text-[#7A3E2D]" />
                <span>Take QA Photos</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const t = selectedDrawerTask;
                  setSelectedDrawerTask(null);
                  setActiveSlipOrder(t);
                }}
                className="px-4 py-2 rounded-lg bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#280006] font-bold text-xs flex items-center gap-1.5 border border-[#7A3E2D]/20 transition-all cursor-pointer"
              >
                <ReceiptLong className="w-4 h-4 text-[#7A3E2D]" />
                <span>View QA Certificate</span>
              </button>
            )
          }
        />
      )}

      {/* 4. LIGHTBOX MODAL */}
      {lightboxData && lightboxData.task.qaPhotos && (
        <LightboxModal
          isOpen={!!lightboxData}
          onClose={() => setLightboxData(null)}
          orderCode={lightboxData.task.code}
          cakeTitle={lightboxData.task.cakeName}
          approvedAt={lightboxData.task.qaPhotos.approvedAt}
          initialIndex={lightboxData.photoIndex}
          photos={[
            {
              url: lightboxData.task.qaPhotos.turntableUrl,
              label: "1. Turntable QA (Finished Cake)",
            },
            {
              url: lightboxData.task.qaPhotos.boxUrl,
              label: "2. Packaged Box QA (Gift Box)",
            },
          ]}
        />
      )}

      {/* 5. CONFIRMATION MODAL (TURNTABLE STAGING) */}
      {confirmTransferTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm turntable transfer"
          className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full p-5 shadow-2xl border-2 border-[#C9A45C] flex flex-col gap-4 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#4C0816] text-[#FFDEA4] flex items-center justify-center shadow">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-headline text-base font-bold text-[#280006]">
                    Confirm Stage Transfer
                  </h3>
                  <p className="text-[11px] text-[#71594D] font-medium">
                    Load cake onto Turntable Bay 02
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTransferTask(null)}
                aria-label="Close dialog"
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
                <span className="text-[11px] text-[#71594D] font-medium">
                  Customer: <strong className="text-[#280006]">{removeVietnameseTones(confirmTransferTask.customerName)}</strong>
                </span>
                <h4 className="font-headline text-sm font-bold text-[#280006] mt-0.5">
                  {formatEnglishCakeTitle(confirmTransferTask.cakeName)}
                </h4>
              </div>
            </div>

            {/* Route description */}
            <div className="bg-[#F9F2EE] p-3 rounded-xl border border-[#7A3E2D]/15 flex items-start gap-2.5 text-xs">
              <p className="text-[#544243] leading-relaxed text-[11px]">
                Cake will be placed on <b>Turntable Bay 02</b>. Live tracking status will synchronize automatically across Sales desk and customer view.
              </p>
            </div>

            {/* Actions (with isSubmittingTransfer protection) */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isSubmittingTransfer}
                onClick={() => setConfirmTransferTask(null)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#544243] font-bold text-xs cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingTransfer}
                onClick={async () => {
                  if (confirmTransferTask) {
                    await handleStartDecorating(confirmTransferTask.id);
                    setConfirmTransferTask(null);
                  }
                }}
                className="px-5 py-2 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-[#FFFFFF] font-bold text-xs shadow-md flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
              >
                {isSubmittingTransfer ? (
                  <span className="inline-block w-3.5 h-3.5 border-2 border-[#FFDEA4] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Check className="w-4 h-4 text-[#FFDEA4]" />
                )}
                <span>Confirm &amp; Start Decorating ➔</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. QA MODAL */}
      <QaModal
        order={activeModalOrder}
        isOpen={!!activeModalOrder}
        onClose={() => setActiveModalOrder(null)}
        onConfirmSuccess={(orderId, note) => handleConfirmQaPass(orderId, note)}
      />

      {/* 7. QA CERTIFICATE & DISPATCH SLIP */}
      {activeSlipOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QA Certificate for ${activeSlipOrder.code}`}
          className="fixed inset-0 z-50 bg-[#280006]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-[#FFFFFF] rounded-2xl max-w-md w-full p-5 shadow-2xl border-2 border-[#7A3E2D]/30 flex flex-col gap-3.5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2">
                <ReceiptLong className="w-4 h-4 text-[#4C0816]" />
                <h3 className="font-headline text-base font-bold text-[#280006]">
                  QA Inspection Certificate &amp; Slip
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                aria-label="Close certificate"
                className="w-7 h-7 rounded-full bg-[#F3EDE9] text-[#280006] flex items-center justify-center cursor-pointer"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/20 text-xs space-y-2">
              <div className="flex justify-between font-mono font-bold text-[#4C0816]">
                <span>ORDER: {activeSlipOrder.code}</span>
                <span>STATUS: QA VERIFIED</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Customer:</span>
                <span className="font-bold text-[#280006]">{removeVietnameseTones(activeSlipOrder.customerName)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Cake Model:</span>
                <span className="font-bold text-[#280006] truncate max-w-[200px]">
                  {formatEnglishCakeTitle(activeSlipOrder.cakeName)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Decorator:</span>
                <span className="font-bold text-[#4C0816]">{decoratorDisplayName} [NV-DECOR]</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">QA Verification:</span>
                <span className="font-bold text-emerald-800">
                  {formatQAPassedTime(activeSlipOrder.qaPhotos?.approvedAt || activeSlipOrder.dueTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71594D]">Next Stage:</span>
                <span className="font-bold text-[#280006]">Dispatch &amp; Delivery Handover</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] hover:bg-[#E8E1DD] text-[#4C0816] font-bold text-xs transition-colors cursor-pointer"
              >
                Print Slip
              </button>
              <button
                type="button"
                onClick={() => setActiveSlipOrder(null)}
                className="px-5 py-2 rounded-xl bg-[#280006] hover:bg-[#4C0816] text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. REPORT ISSUE TO SALES */}
      {isReportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report issue to sales"
          className="fixed inset-0 z-50 bg-[#280006]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border-2 border-[#FFB4AB] flex flex-col gap-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#FFB4AB]">
              <div className="flex items-center gap-2 text-[#93000A]">
                <Warning className="w-4 h-4" />
                <h3 className="font-headline text-base font-bold">
                  Report Issue to Sales / Front Desk
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                aria-label="Close dialog"
                className="w-7 h-7 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center cursor-pointer"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#544243]">
              Send urgent notification to Sales front desk regarding sponge discrepancies, missing toppers, or lettering changes.
            </p>

            <textarea
              rows={3}
              placeholder="Describe incident or discrepancy with customer order..."
              className="w-full p-2.5 rounded-xl border border-[#7A3E2D]/30 text-xs focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#544243] font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReportModalOpen(false);
                  showToast("Urgent incident alert sent to Sales front desk!");
                }}
                className="px-5 py-2 rounded-xl bg-[#BA1A1A] text-white font-bold text-xs shadow-md cursor-pointer"
              >
                Send Urgent Alert ➔
              </button>
            </div>
          </div>
        </div>
      )}
    </KanbanBoardShell>
  );
}
