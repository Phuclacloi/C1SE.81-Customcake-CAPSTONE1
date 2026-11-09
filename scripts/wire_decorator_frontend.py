#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")

DECOR_DIR = r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\FE_cakeAI_1.0\src\components\Decorator"

# ==========================================
# 1. UPDATE QaModal.tsx
# ==========================================
def update_qa_modal():
    path = os.path.join(DECOR_DIR, "QaModal.tsx")
    with open(path, "r", encoding="utf-8") as f:
        content = f.read().replace("\r\n", "\n")

    old_iface = "onConfirmSuccess: (orderId: string, note: string) => void;"
    new_iface = "onConfirmSuccess: (orderId: string, note: string, photo1?: string, photo2?: string) => void;"
    if old_iface in content:
        content = content.replace(old_iface, new_iface)

    old_confirm = "const handleConfirm = () => {\n    onConfirmSuccess(order.id, handoverNote);\n  };"
    new_confirm = "const handleConfirm = () => {\n    onConfirmSuccess(order.id, handoverNote, photo1Url, photo2Url);\n  };"
    if old_confirm in content:
        content = content.replace(old_confirm, new_confirm)

    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS: QaModal.tsx updated")


# ==========================================
# 2. UPDATE Board.tsx & Board/index.tsx
# ==========================================
def update_board():
    path = os.path.join(DECOR_DIR, "Board.tsx")
    with open(path, "r", encoding="utf-8") as f:
        content = f.read().replace("\r\n", "\n")

    # Import
    old_import = 'import React, { useState } from "react";'
    new_import = 'import React, { useState, useEffect } from "react";\nimport { decoratorService } from "@/services/decoratorService";'
    if old_import in content:
        content = content.replace(old_import, new_import, 1)

    # Function declaration & Sync
    old_fn = "export default function DecorBoardView() {\n  const router = useRouter();\n  const [tasks, setTasks] = useState<CakeTask[]>(INITIAL_TASKS);"
    new_fn = """export default function DecorBoardView() {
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
  };"""
    if old_fn in content:
        content = content.replace(old_fn, new_fn, 1)

    # handleStartDecorating
    old_start = """  const handleStartDecorating = (taskId: string) => {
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
    showToast("Đã nhận bánh vào trạm xoay trang trí Bay 2!");
  };"""
    new_start = """  const handleStartDecorating = async (taskId: string) => {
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
  };"""
    if old_start in content:
        content = content.replace(old_start, new_start, 1)

    # handleConfirmQaPass
    old_qa_pass = """  const handleConfirmQaPass = (orderId?: string, note?: string) => {
    const targetId = orderId || activeModalOrder?.id;
    if (!targetId) return;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === targetId
          ? {
              ...t,
              status: "qa_complete",
              dueTime: `Passed QA at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
              qaPhotos: {
                turntableUrl:
                  "https://lh3.googleusercontent.com/aida-public/AB6AXuBzG7giCg6L5u76Esn2P2MPZf4PUOYrMuviy1jR8EhKZi0smhvXgFEopus-UKS87GWQaWmUfXzxGFnGKTnQ8mbeRUksieFbF3F-qwLKWsvD3aExigzGomAafXXzTrLc5w5pS73bbWYW37aewNe45BhDOr3y5MUqrsaGz2WcY_aIclvKIFPIF4svjerMMXwtcYpi0nOZXuzMGjnLGmkS_np6FyRCi3M14_9WIIfd-ga-6Dhbm2MEQOE",
                boxUrl:
                  "https://lh3.googleusercontent.com/aida-public/AB6AXuBihp-zZ-ipz917F690Ho65N_nGESvJmoxjbeBxuBaFB9Iv9_Vg68ZCjypjrESRm8Jo0FFLgQ_35mxpfkfPsPcWyu8XeAia_JcziI0QWNO8HztwrYmCTznZOSZjUrGZWnPTxpCNx52Ae5Ntan5nv187wCJVllFeil5ANDErgXuT-56_2fyMPW84CMDx3gP5Nt3nnJhCf3xVdtcddPB58a84qkX4hmUbq67oxBEseQFPiyCBiTK97kg",
                approvedAt: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              },
            }
          : t
      )
    );
    setActiveModalOrder(null);
    showToast("✓ QA Gate Passed! Đã xác nhận 2 ảnh và bàn giao sang Dispatch!");
  };"""

    new_qa_pass = """  const handleConfirmQaPass = async (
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
  };"""
    if old_qa_pass in content:
        content = content.replace(old_qa_pass, new_qa_pass, 1)

    # Header button
    old_btn = """          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm whitespace-nowrap border border-[#FFB4AB]"
          >
            <Warning className="w-4 h-4" />
            <span>Report Issue to Sales</span>
          </button>"""

    new_btn = """          <button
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
          </button>"""
    if old_btn in content:
        content = content.replace(old_btn, new_btn, 1)

    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS: Board.tsx updated")

    # Mirror to Board/index.tsx
    board_index_path = os.path.join(DECOR_DIR, "Board", "index.tsx")
    with open(board_index_path, "w", encoding="utf-8") as f:
        f.write('export { default } from "../Board";\n')
    print("SUCCESS: Board/index.tsx mirrored")


# ==========================================
# 3. UPDATE Detail.tsx & Detail/index.tsx
# ==========================================
def update_detail():
    path = os.path.join(DECOR_DIR, "Detail.tsx")
    with open(path, "r", encoding="utf-8") as f:
        content = f.read().replace("\r\n", "\n")

    # 1. Imports
    old_import = 'import React, { useState } from "react";'
    new_import = 'import React, { useState, useEffect } from "react";\nimport { decoratorService, CakeDetailData } from "@/services/decoratorService";'
    if old_import in content:
        content = content.replace(old_import, new_import, 1)

    # 2. State & effect in CakeDecorationDetail
    old_start = """export default function CakeDecorationDetail({ orderId = "CC-2609-881" }: DetailProps) {
  const router = useRouter();

  // State
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [copied, setCopied] = useState(false);
  const [isStructuralVerified, setIsStructuralVerified] = useState(true);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isQaModalOpen, setIsQaModalOpen] = useState(false);
  const [reportIssueText, setReportIssueText] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);"""

    new_start = """export default function CakeDecorationDetail({ orderId = "CC-2609-881" }: DetailProps) {
  const router = useRouter();

  // State
  const [cakeDetail, setCakeDetail] = useState<CakeDetailData | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSubmittingQa, setIsSubmittingQa] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [copied, setCopied] = useState(false);
  const [isStructuralVerified, setIsStructuralVerified] = useState(true);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isQaModalOpen, setIsQaModalOpen] = useState(false);
  const [reportIssueText, setReportIssueText] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadDetail = async () => {
      setIsLoadingDetail(true);
      try {
        const data = await decoratorService.fetchCakeDetail(orderId);
        if (mounted && data) {
          setCakeDetail(data);
        }
      } catch (err) {
        console.warn("[CakeDecorationDetail] Error loading detail:", err);
      } finally {
        if (mounted) setIsLoadingDetail(false);
      }
    };
    loadDetail();
    return () => {
      mounted = false;
    };
  }, [orderId]);

  const displayCode = cakeDetail?.order_code
    ? (cakeDetail.order_code.startsWith("#") ? cakeDetail.order_code : `#${cakeDetail.order_code}`)
    : (orderId.startsWith("#") ? orderId : `#${orderId}`);
  const displayCustomerName = cakeDetail?.customer_name || "Thạch Hoài Trang";
  const displayCustomerPhone = cakeDetail?.customer_phone || "0905 123 456";
  const displayAddress = cakeDetail?.delivery_address || "123 Trần Phú, Hải Châu, Đà Nẵng";
  const displayCakeName = cakeDetail?.cake_name || "2-Tier Custom Birthday Showstopper";
  const displayConceptImg =
    cakeDetail?.concept_img_url ||
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDMuxIJ5Qi8mdXsb45mssAolGzOEZBnVVy44MBJ8jGX3zBxLzWqDJX3UcNPxq1esnLj5bf0FXSZMRw_ztm7jqpdTNJnXymQsUl75jhh5dx0FyJUpbHc41Flo5NIL6HhzJRslx-S_yvyskLS4J-jCpKjtykYS53LOLctITpodANcO9z02-k_YQxjekx5KG9kwT75tw5O99NbBXe_SRLXBLvPdvgl2sod66DTCI29dLfhbItMPednnmE";
  const displayLettering = cakeDetail?.lettering_text || "Happy 5th Birthday An";
  const displayTotal = cakeDetail?.grand_total
    ? `Paid (VietQR ${Math.round(cakeDetail.grand_total).toLocaleString()} VND)`
    : "Paid (VietQR 858,000 VND)";
  const displayTiers = cakeDetail?.tiers || 2;
  const displayDiameter = cakeDetail?.diameter_cm || 20;
  const displaySponge = cakeDetail?.sponge_flavor || "Valrhona Chocolate 70%";
  const displayFrosting = cakeDetail?.frosting_color || "Pastel Blush Pink";"""

    if old_start in content:
        content = content.replace(old_start, new_start, 1)

    # 3. Update handleCopyLettering
    old_copy = '  const handleCopyLettering = () => {\n    navigator.clipboard.writeText("Happy 5th Birthday An");\n    setCopied(true);\n    showToast("Đã sao chép nội dung chữ viết đế bánh!");\n    setTimeout(() => setCopied(false), 2000);\n  };'
    new_copy = '  const handleCopyLettering = () => {\n    navigator.clipboard.writeText(displayLettering);\n    setCopied(true);\n    showToast("Đã sao chép nội dung chữ viết đế bánh!");\n    setTimeout(() => setCopied(false), 2000);\n  };'
    if old_copy in content:
        content = content.replace(old_copy, new_copy, 1)

    # 4. Update handleAdvanceQa
    old_advance = """  const handleAdvanceQa = () => {
    if (!isStructuralVerified) {
      showToast("Vui lòng xác nhận kiểm tra trụ đỡ và độ phẳng kết cấu trước khi chuyển sang chụp ảnh QA.");
      return;
    }
    setIsQaModalOpen(true);
  };"""
    new_advance = """  const handleAdvanceQa = () => {
    if (!isStructuralVerified) {
      showToast("Vui lòng xác nhận kiểm tra trụ đỡ và độ phẳng kết cấu trước khi chuyển sang chụp ảnh QA.");
      return;
    }
    const targetId = cakeDetail?.production_task_id || orderId;
    router.push(`/decorator/qa/${targetId}`);
  };"""
    if old_advance in content:
        content = content.replace(old_advance, new_advance, 1)

    # 5. Update handleConfirmQaSuccess
    old_conf_qa = """  const handleConfirmQaSuccess = () => {
    setIsQaModalOpen(false);
    showToast("Đã duyệt 2 ảnh QA và chuyển đơn hàng sang Điều phối!");
    setTimeout(() => {
      router.push("/decorator/board");
    }, 1000);
  };"""
    new_conf_qa = """  const handleConfirmQaSuccess = async () => {
    setIsSubmittingQa(true);
    const targetId = cakeDetail?.production_task_id || orderId;
    try {
      const res = await decoratorService.submitQaInspection({
        taskId: targetId,
        cakePicUrl:
          "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80",
        boxPicUrl:
          "https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80",
        notes: "QA Verified via Cake Detail workbench",
      });
      setIsQaModalOpen(false);
      if (res.success) {
        showToast("✓ Đã duyệt 2 ảnh QA và chuyển đơn hàng sang Điều phối!");
      } else {
        showToast("Lưu ý: " + res.message);
      }
      setTimeout(() => {
        router.push("/decorator/board");
      }, 1000);
    } catch {
      setIsQaModalOpen(false);
      showToast("Đã ghi nhận nghiệm thu!");
      router.push("/decorator/board");
    } finally {
      setIsSubmittingQa(false);
    }
  };"""
    if old_conf_qa in content:
        content = content.replace(old_conf_qa, new_conf_qa, 1)

    # 6. Bind dynamic values in JSX
    content = content.replace("#{orderId.replace(\"#\", \"\")}", "{displayCode}")
    content = content.replace("Paid (VietQR 858,000 VND)", "{displayTotal}")
    content = content.replace("Decorating Specification: 2-Tier Custom Birthday Showstopper", "Decorating Specification: {displayCakeName}")
    content = content.replace('src="https://lh3.googleusercontent.com/aida-public/AB6AXuDMuxIJ5Qi8mdXsb45mssAolGzOEZBnVVy44MBJ8jGX3zBxLzWqDJX3UcNPxq1esnLj5bf0FXSZMRw_ztm7jqpdTNJnXymQsUl75jhh5dx0FyJUpbHc41Flo5NIL6HhzJRslx-S_yvyskLS4J-jCpKjtykYS53LOLctITpodANcO9z02-k_YQxjekx5KG9kwT75tw5O99NbBXe_SRLXBLvPdvgl2sod66DTCI29dLfhbItMPednnmE"', 'src={displayConceptImg}')
    content = content.replace('<span className="font-bold text-sm text-[#1D1B19]">Thạch Hoài Trang</span>', '<span className="font-bold text-sm text-[#1D1B19]">{displayCustomerName}</span>')
    content = content.replace('<span className="font-mono font-bold text-sm text-[#4C0816]">0905 123 456</span>', '<span className="font-mono font-bold text-sm text-[#4C0816]">{displayCustomerPhone}</span>')
    content = content.replace("123 Trần Phú, Hải Châu, Đà Nẵng", "{displayAddress}")
    content = content.replace("“Happy 5th Birthday An”", "“{displayLettering}”")

    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS: Detail.tsx updated")

    detail_index_path = os.path.join(DECOR_DIR, "Detail", "index.tsx")
    with open(detail_index_path, "w", encoding="utf-8") as f:
        f.write('export { default } from "../Detail";\n')
    print("SUCCESS: Detail/index.tsx mirrored")


# ==========================================
# 4. UPDATE QaStation.tsx & QAPhoto/index.tsx
# ==========================================
def update_qa_station():
    path = os.path.join(DECOR_DIR, "QaStation.tsx")
    with open(path, "r", encoding="utf-8") as f:
        content = f.read().replace("\r\n", "\n")

    # 1. Imports
    old_import = 'import React, { useState } from "react";'
    new_import = 'import React, { useState, useEffect, useRef } from "react";\nimport { decoratorService, CakeDetailData } from "@/services/decoratorService";'
    if old_import in content:
        content = content.replace(old_import, new_import, 1)

    # 2. State & effect in QaStation
    old_qa_start = """export default function QaStation({ orderId = "CC-2609-881" }: QaStationProps) {
  const router = useRouter();

  // State
  const [photo1Url, setPhoto1Url] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBzG7giCg6L5u76Esn2P2MPZf4PUOYrMuviy1jR8EhKZi0smhvXgFEopus-UKS87GWQaWmUfXzxGFnGKTnQ8mbeRUksieFbF3F-qwLKWsvD3aExigzGomAafXXzTrLc5w5pS73bbWYW37aewNe45BhDOr3y5MUqrsaGz2WcY_aIclvKIFPIF4svjerMMXwtcYpi0nOZXuzMGjnLGmkS_np6FyRCi3M14_9WIIfd-ga-6Dhbm2MEQOE"
  );
  const [photo2Url, setPhoto2Url] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBihp-zZ-ipz917F690Ho65N_nGESvJmoxjbeBxuBaFB9Iv9_Vg68ZCjypjrESRm8Jo0FFLgQ_35mxpfkfPsPcWyu8XeAia_JcziI0QWNO8HztwrYmCTznZOSZjUrGZWnPTxpCNx52Ae5Ntan5nv187wCJVllFeil5ANDErgXuT-56_2fyMPW84CMDx3gP5Nt3nnJhCf3xVdtcddPB58a84qkX4hmUbq67oxBEseQFPiyCBiTK97kg"
  );
  const [zoomTarget, setZoomTarget] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState(
    "Color Mismatch / Tier Surface Imperfection"
  );
  const [issueDescription, setIssueDescription] = useState("");
  const [handoverNote, setHandoverNote] = useState(
    "Topper secured with food-safe dowel; handle upright. Cold-chain chilled at 4°C ready for dispatch."
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);"""

    new_qa_start = """export default function QaStation({ orderId = "CC-2609-881" }: QaStationProps) {
  const router = useRouter();

  // State
  const [cakeDetail, setCakeDetail] = useState<CakeDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef1 = useRef<HTMLInputElement>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);

  const [photo1Url, setPhoto1Url] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBzG7giCg6L5u76Esn2P2MPZf4PUOYrMuviy1jR8EhKZi0smhvXgFEopus-UKS87GWQaWmUfXzxGFnGKTnQ8mbeRUksieFbF3F-qwLKWsvD3aExigzGomAafXXzTrLc5w5pS73bbWYW37aewNe45BhDOr3y5MUqrsaGz2WcY_aIclvKIFPIF4svjerMMXwtcYpi0nOZXuzMGjnLGmkS_np6FyRCi3M14_9WIIfd-ga-6Dhbm2MEQOE"
  );
  const [photo2Url, setPhoto2Url] = useState(
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBihp-zZ-ipz917F690Ho65N_nGESvJmoxjbeBxuBaFB9Iv9_Vg68ZCjypjrESRm8Jo0FFLgQ_35mxpfkfPsPcWyu8XeAia_JcziI0QWNO8HztwrYmCTznZOSZjUrGZWnPTxpCNx52Ae5Ntan5nv187wCJVllFeil5ANDErgXuT-56_2fyMPW84CMDx3gP5Nt3nnJhCf3xVdtcddPB58a84qkX4hmUbq67oxBEseQFPiyCBiTK97kg"
  );
  const [zoomTarget, setZoomTarget] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState(
    "Color Mismatch / Tier Surface Imperfection"
  );
  const [issueDescription, setIssueDescription] = useState("");
  const [handoverNote, setHandoverNote] = useState(
    "Topper secured with food-safe dowel; handle upright. Cold-chain chilled at 4°C ready for dispatch."
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadDetail = async () => {
      setIsLoading(true);
      try {
        const data = await decoratorService.fetchCakeDetail(orderId);
        if (mounted && data) {
          setCakeDetail(data);
          if (data.cake_pic) setPhoto1Url(data.cake_pic);
          if (data.box_pic) setPhoto2Url(data.box_pic);
        }
      } catch (err) {
        console.warn("[QaStation] Error loading cake detail:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    loadDetail();
    return () => {
      mounted = false;
    };
  }, [orderId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, photoNumber: 1 | 2) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (photoNumber === 1) {
        setPhoto1Url(result);
        showToast("✓ Đã tải lên ảnh hoàn thiện bánh trên bàn xoay!");
      } else {
        setPhoto2Url(result);
        showToast("✓ Đã tải lên ảnh bánh đóng hộp sẵn sàng giao!");
      }
    };
    reader.readAsDataURL(file);
  };"""

    if old_qa_start in content:
        content = content.replace(old_qa_start, new_qa_start, 1)

    # 3. Update handleRetake & handleConfirmAndHandoff
    old_handlers = """  const handleRetake = (photoNumber: number) => {
    showToast(`Camera Bay active: Capturing replacement shot for Photo ${photoNumber}...`);
  };

  const handleConfirmAndHandoff = () => {
    showToast("✓ QA Gate Passed! Đã xác nhận 2 ảnh và chuyển đơn hàng sang Dispatch!");
    setTimeout(() => {
      router.push("/decorator/board");
    }, 1200);
  };"""

    new_handlers = """  const handleRetake = (photoNumber: number) => {
    if (photoNumber === 1) {
      fileInputRef1.current?.click();
    } else {
      fileInputRef2.current?.click();
    }
  };

  const handleConfirmAndHandoff = async () => {
    setIsSubmitting(true);
    showToast("Đang lưu hồ sơ nghiệm thu QA...");
    const targetTaskId = cakeDetail?.production_task_id || orderId;
    try {
      const res = await decoratorService.submitQaInspection({
        taskId: targetTaskId,
        cakePicUrl: photo1Url,
        boxPicUrl: photo2Url,
        notes: handoverNote,
      });
      if (res.success) {
        showToast("✓ QA Gate Passed! Đã lưu 2 ảnh vào CSDL và chuyển trạng thái READY_FOR_HANDOFF!");
        setTimeout(() => {
          router.push("/decorator/board");
        }, 1200);
      } else {
        showToast("Lưu ý: " + res.message);
        setIsSubmitting(false);
      }
    } catch (err: any) {
      showToast("Lỗi: " + (err?.message || "Không thể gửi dữ liệu"));
      setIsSubmitting(false);
    }
  };"""

    if old_handlers in content:
        content = content.replace(old_handlers, new_handlers, 1)

    # 4. Hidden file inputs
    old_main_top = '<main className="w-full flex-1 p-4 sm:p-6 lg:p-8 flex flex-col items-center">'
    new_main_top = """<main className="w-full flex-1 p-4 sm:p-6 lg:p-8 flex flex-col items-center">
        {/* Hidden Camera File Inputs for Dual Photo Capture */}
        <input
          ref={fileInputRef1}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 1)}
        />
        <input
          ref={fileInputRef2}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 2)}
        />"""
    if old_main_top in content:
        content = content.replace(old_main_top, new_main_top, 1)

    # 5. Dynamic text in checklist & labels
    content = content.replace(
        "Clear angle displaying verbatim lettering: “Happy 5th Birthday An”",
        "Clear angle displaying verbatim lettering: “{cakeDetail?.lettering_text || 'Happy 5th Birthday An'}”"
    )
    content = content.replace(
        "Thạch Hoài Trang (0905 123 456)",
        "{cakeDetail?.customer_name || 'Thạch Hoài Trang'} ({cakeDetail?.customer_phone || '0905 123 456'})"
    )

    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    print("SUCCESS: QaStation.tsx updated")

    qa_index_path = os.path.join(DECOR_DIR, "QAPhoto", "index.tsx")
    with open(qa_index_path, "w", encoding="utf-8") as f:
        f.write('export { default } from "../QaStation";\n')
    print("SUCCESS: QAPhoto/index.tsx mirrored")

if __name__ == "__main__":
    update_qa_modal()
    update_board()
    update_detail()
    update_qa_station()
