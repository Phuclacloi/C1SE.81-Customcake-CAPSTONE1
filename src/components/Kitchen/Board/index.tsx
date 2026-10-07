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

  // Real-time clock in header
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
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
    if (sec <= 0) return "00:00 ✓ Hoàn tất";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Step 1: Start Baking (Move to In Oven)
  const handleStartBaking = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const nowStr = new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          });
          showToast(
            `Đơn ${t.orderCode} đã vào lò nướng Deck 1. Khách hàng theo dõi realtime (GD-20) cập nhật → Đang nướng.`
          );
          return {
            ...t,
            status: "IN_OVEN",
            ovenStartTime: `${nowStr} Hôm nay`,
            ovenChamber: "Deck 1 — Khoang nhiệt 165°C",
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
          const nowStr = new Date().toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
          });
          showToast(
            `Đơn ${t.orderCode} nướng chín hoàn hảo! Đã đồng bộ sang Decor Board (GD-35).`
          );
          return {
            ...t,
            status: "READY_FOR_DECOR",
            cooledTime: `${nowStr} Nguội`,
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
    showToast(`Đã gửi cảnh báo sự cố đến Quầy thu ngân & NV-BH: "${issueDescription}"`);
    setIssueDescription("");
    setIsReportModalOpen(false);
  };

  // Filter columns
  const waitingTasks = tasks.filter((t) => t.status === "WAITING");
  const inOvenTasks = tasks.filter((t) => t.status === "IN_OVEN");
  const readyTasks = tasks.filter((t) => t.status === "READY_FOR_DECOR");

  return (
    <div className="w-full flex-1 flex flex-col gap-6">
      {/* 0. Top Atelier Station Context Banner (Featuring Tạ Quốc Thông) */}
      <div className="w-full bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-[#7A3E2D]/20 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        {/* Left: Station branding */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-widest text-[#71594D] uppercase">
              XƯỞNG BÁNH TRUNG TÂM • QUY TRÌNH NƯỚNG CỐT (NV-BEP)
            </span>
          </div>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#280006]">
            Đà Nẵng Atelier Central — Trạm Bếp Nướng Bay 1
          </h1>
          <div className="inline-flex items-center gap-2 mt-0.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs text-[#71594D] font-semibold">
              Station K-01 • Hệ thống 4 Khoang Lò Nướng Chuyên Dụng • 439 Phan Châu Trinh
            </span>
          </div>
        </div>

        {/* Center: Live metrics pills */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#FFF8F4] px-4 py-2 rounded-xl flex items-center gap-2 border border-[#7A3E2D]/20 shadow-xs">
            <span className="h-2 w-2 rounded-full bg-[#4C0816] animate-pulse"></span>
            <span className="text-xs font-bold text-[#1D1B19]">
              Ca Làm Việc: 07:00 – 15:00
            </span>
          </div>
          <div className="bg-[#FFF8F4] px-4 py-2 rounded-xl flex items-center gap-2.5 text-xs font-semibold border border-[#7A3E2D]/20 shadow-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#4C0816]">
              <span className="h-2 w-2 rounded-full bg-[#4C0816]"></span>
              {waitingTasks.length} Chờ Nướng
            </span>
            <span className="text-gray-300">•</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#B45309]">
              <span className="h-2 w-2 rounded-full bg-[#B45309]"></span>
              {inOvenTasks.length} Đang Trong Lò
            </span>
            <span className="text-gray-300">•</span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#2D6A4F]">
              <span className="h-2 w-2 rounded-full bg-[#2D6A4F]"></span>
              {readyTasks.length} Chờ Decor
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
              <span className="text-sm font-bold text-[#1D1B19]">Tạ Quốc Thông</span>
              <span className="text-[11px] font-semibold text-[#71594D]">
                Thợ Bếp Trưởng [NV-BEP] • ID #BEP-01
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-[#BA1A1A] font-bold text-xs flex items-center gap-1.5 border border-red-200 transition-all active:scale-95"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Báo Sự Cố</span>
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
        {/* CỘT 1: CHỜ NƯỚNG (TO BAKE / QUEUED)                       */}
        {/* ========================================================= */}
        <section className="bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-xs border-2 border-[#7A3E2D]/20 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 bg-[#F3EDE9] rounded-xl p-3 border border-[#7A3E2D]/15">
            <div className="flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#4C0816]" />
              <h2 className="font-serif font-bold text-base text-[#4C0816]">
                1. Chờ Nướng
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#71594D] font-semibold">Tổng:</span>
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
                    title="Nhấn để xem đặc tả chi tiết GD-34"
                  >
                    <span>{task.orderCode}</span>
                    <Eye className="w-3.5 h-3.5 opacity-80" />
                  </button>
                  <div className="bg-red-50 text-[#BA1A1A] border border-red-200 px-2.5 py-1 rounded-lg text-right">
                    <span className="block text-[10px] font-bold uppercase tracking-wider leading-none">
                      HẸN GIAO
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
                    THÔNG SỐ BẠT & KHUÔN NƯỚNG:
                  </p>
                  {task.tiers.map((tier) => (
                    <div key={tier.tierNumber} className="leading-snug">
                      • Tầng {tier.tierNumber}:{" "}
                      <strong>{tier.panDiameterCm}cm</strong> — {tier.flavor} (
                      {tier.layersCount} lớp bạt)
                    </div>
                  ))}
                  {task.customerNote && (
                    <div className="bg-white p-2 rounded-lg border border-[#7A3E2D]/15 text-[11px] text-[#4C0816] font-semibold mt-2 flex items-start gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#C9A45C] shrink-0 mt-0.5" />
                      <span>Ghi chú: {task.customerNote}</span>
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
                    <span>Đưa Vào Lò Nướng ➔</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInspect(task)}
                    className="min-h-[54px] px-3 bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] rounded-xl font-bold text-xs flex items-center justify-center gap-1 border border-[#7A3E2D]/20"
                    title="Xem GD-34"
                  >
                    <Eye className="w-4 h-4" />
                    <span className="hidden sm:inline">GD-34</span>
                  </button>
                </div>
              </article>
            ))}

            {waitingTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-[#7A3E2D]/30">
                Không có đơn chờ nướng. Toàn bộ bánh đã được đưa vào lò!
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* CỘT 2: ĐANG TRONG LÒ (IN THE OVEN / BAKING DECK)          */}
        {/* ========================================================= */}
        <section className="bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-sm border-2 border-amber-300 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 bg-amber-50 rounded-xl p-3 border border-amber-200">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-amber-700 animate-pulse" />
              <h2 className="font-serif font-bold text-base text-amber-900">
                2. Đang Trong Lò
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#71594D] font-semibold">Đang nướng:</span>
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
                      Nhiệt độ ổn định • Live
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif text-base font-bold text-[#280006]">
                      {task.cakeTitle}
                    </h3>
                    <p className="text-xs font-semibold text-[#71594D] mt-0.5">
                      {task.tiers.map((t) => `${t.panDiameterCm}cm`).join(" + ")} •{" "}
                      {task.ovenChamber || "Deck 1 — Khoang nhiệt 165°C"}
                    </p>
                  </div>

                  {/* Real-time countdown box */}
                  <div className="bg-[#FFF8F4] rounded-xl p-3.5 border border-[#7A3E2D]/20 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#71594D]">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-700" />
                        <span>
                          Vào lò:{" "}
                          <strong className="text-[#1D1B19]">
                            {task.ovenStartTime || "10:15 Hôm nay"}
                          </strong>
                        </span>
                      </div>
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                        Khoang Đang Chạy
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#71594D]">
                        Thời gian còn lại:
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
                    <span>Nướng Xong → Hạ Nhiệt & Bàn Giao Decor ➔</span>
                  </button>
                </article>
              );
            })}

            {inOvenTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-amber-300">
                Các khoang lò nướng đang trống. Chọn đơn từ cột 1 để nướng!
              </div>
            )}
          </div>

          <div className="bg-white/80 rounded-xl p-3 border border-[#7A3E2D]/15 flex items-center gap-2 text-xs text-[#71594D]">
            <Info className="w-4 h-4 text-[#C9A45C] shrink-0" />
            <span>
              Nhấn <strong>'Nướng Xong'</strong> sẽ đánh dấu hoàn thành và đồng bộ tức thì sang Decor Board (GD-35).
            </span>
          </div>
        </section>

        {/* ========================================================= */}
        {/* CỘT 3: CỐT BÁNH ĐÃ CHÍN (SPONGE READY FOR DECOR)           */}
        {/* ========================================================= */}
        <section className="bg-[#FFF8F4] rounded-2xl p-4 sm:p-5 shadow-xs border-2 border-emerald-200 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 bg-emerald-50 rounded-xl p-3 border border-emerald-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <h2 className="font-serif font-bold text-base text-emerald-950">
                3. Chờ Trạm Decor
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-[#71594D] font-semibold">Đã xong:</span>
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
                    {task.cooledTime || "10:15 Nguội"}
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
                  <span>✓ Đã bàn giao sang Decor Board (GD-35) • Sẵn sàng lên kem</span>
                </div>

                {/* Action button: View handoff slip */}
                <button
                  type="button"
                  onClick={() => handleViewSlip(task)}
                  className="min-h-[44px] w-full bg-[#F3EDE9] hover:bg-[#ebdcd4] text-[#4C0816] rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 border border-[#7A3E2D]/20 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>Xem Phiếu Bàn Giao Decor</span>
                </button>
              </article>
            ))}

            {readyTasks.length === 0 && (
              <div className="p-8 text-center text-xs text-[#71594D] font-medium bg-white rounded-xl border border-dashed border-emerald-200">
                Chưa có cốt bánh hoàn thành mẻ nướng.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ========================================================= */}
      {/* MODAL: GD-34 (CƠ CHẾ XEM CHI TIẾT THÔNG SỐ BẠT BÁNH)      */}
      {/* ========================================================= */}
      {isGd34ModalOpen && selectedTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-[#7A3E2D]/30 flex flex-col gap-5 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 bg-[#F3EDE9] rounded-xl p-3.5 border border-[#7A3E2D]/20">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#71594D]">
                  MÀN HÌNH KIỂM TRA THÔNG SỐ BẠT BÁNH • GD-34
                </span>
                <h3 className="font-serif text-lg font-bold text-[#280006]">
                  Đặc Tả Đơn Hàng: {selectedTask.orderCode}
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
                Thông Tin Khách Hàng & Hẹn Giao:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#71594D]">Khách hàng:</span>
                  <div className="font-bold text-sm text-[#1D1B19]">
                    {selectedTask.customerName}
                  </div>
                </div>
                <div>
                  <span className="text-[#71594D]">Điện thoại:</span>
                  <div className="font-bold text-sm text-[#4C0816] font-mono">
                    {selectedTask.customerPhone}
                  </div>
                </div>
                <div>
                  <span className="text-[#71594D]">Thời gian hẹn giao:</span>
                  <div className="font-bold text-xs text-[#4C0816]">
                    {selectedTask.targetHandover}
                  </div>
                </div>
                <div>
                  <span className="text-[#71594D]">Trạng thái thanh toán:</span>
                  <div className="font-bold text-xs text-[#2D6A4F]">
                    Đã thanh toán VietQR (100% hợp lệ)
                  </div>
                </div>
              </div>
            </div>

            {/* Sponge formula breakdown */}
            <div className="bg-[#F3EDE9] rounded-xl p-4 border border-[#7A3E2D]/20 space-y-3">
              <span className="text-xs font-bold text-[#4C0816] uppercase tracking-wider block">
                Kết Cấu & Công Thức Từng Tầng:
              </span>
              <div className="space-y-2.5">
                {selectedTask.tiers.map((t) => (
                  <div
                    key={t.tierNumber}
                    className="bg-white p-3 rounded-lg border border-[#7A3E2D]/15 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-[#4C0816]">
                      <span>
                        TẦNG {t.tierNumber}: KHUÔN {t.panDiameterCm}CM ({t.panGeometry})
                      </span>
                      <span>{t.layersCount} lớp bạt</span>
                    </div>
                    <div className="text-[#1D1B19]">
                      Hương vị: <strong>{t.flavor}</strong>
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
                    Chỉ thị từ Quầy Bán Hàng (NV-BH) gửi Thợ Bếp:
                  </span>
                  <p className="text-[#1D1B19] mt-0.5">{selectedTask.frontDeskNote}</p>
                </div>
              </div>
            )}

            {/* Direct Link to full GD-34 screen */}
            <div className="bg-white p-3 rounded-xl border border-[#7A3E2D]/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#71594D]">
                Mở giao diện đặc tả GD-34 đầy đủ để in Pan Collar Slip:
              </span>
              <Link
                href={`/kitchen/sponge/${selectedTask.orderCode.replace("#", "")}`}
                className="px-4 py-2 bg-[#4C0816] hover:bg-[#280006] text-[#FFDEA4] text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
              >
                <span>Xem Trang GD-34</span>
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
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: BÁO SỰ CỐ ĐẾN NV-BH                                  */}
      {/* ========================================================= */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-200 flex flex-col gap-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 text-[#BA1A1A]">
              <MessageSquareWarning className="w-6 h-6 shrink-0" />
              <h3 className="font-serif text-lg font-bold text-[#BA1A1A]">
                Báo Sự Cố Khu Vực Bếp
              </h3>
            </div>
            <p className="text-xs text-[#71594D]">
              Thông báo này sẽ được phát loa âm thanh và hiển thị popup đỏ tại quầy thu ngân NV-BH (GD-24) để phối hợp xử lý ngay.
            </p>

            <div className="flex flex-wrap gap-2 text-xs">
              {[
                "Lò nướng Deck 1 lỗi nhiệt",
                "Hết bột Chiffon Dark Chocolate",
                "Cốt nướng bị nứt bề mặt",
                "Cần gia hạn thêm 15 phút",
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
              placeholder="Nhập nội dung chi tiết sự cố..."
              className="w-full p-3 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            ></textarea>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-xs font-bold rounded-xl"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSubmitIssue}
                className="px-5 py-2 bg-[#BA1A1A] hover:bg-red-800 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Phát Cảnh Báo ➔
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: XEM PHIẾU BÀN GIAO DECOR                           */}
      {/* ========================================================= */}
      {isSlipModalOpen && slipTask && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#7A3E2D]/30 flex flex-col gap-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2D6A4F]" />
                <h3 className="font-serif text-base font-bold text-[#280006]">
                  Phiếu Bàn Giao Cốt Bánh (GD-35 Decor Handoff)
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
                <span>MÃ ĐƠN: {slipTask.orderCode}</span>
                <span>GIỜ NGUỘI: {slipTask.cooledTime}</span>
              </div>
              <div>Bánh: <strong>{slipTask.cakeTitle}</strong></div>
              <div>Khách hàng: {slipTask.customerName} ({slipTask.customerPhone})</div>
              <div className="border-t border-dashed border-[#7A3E2D]/20 pt-2">
                Thông số bàn giao:
                {slipTask.tiers.map((t) => (
                  <div key={t.tierNumber}>
                    • Tầng {t.tierNumber}: {t.panDiameterCm}cm — {t.flavor} ({t.layersCount} lớp)
                  </div>
                ))}
              </div>
              <div className="bg-emerald-50 text-emerald-800 p-2 rounded border border-emerald-200 font-semibold mt-2">
                Trạng thái: Thợ Decor Station Bay 2 đã ký nhận thành công.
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
                <span>In Phiếu</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(false)}
                className="px-4 py-2 bg-[#4C0816] hover:bg-[#280006] text-white font-bold text-xs rounded-xl"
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
