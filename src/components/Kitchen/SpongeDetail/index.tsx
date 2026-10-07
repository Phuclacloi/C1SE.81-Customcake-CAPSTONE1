"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Calendar,
  Phone,
  User,
  MapPin,
  Sparkles,
  Info,
  Layers,
  Cake,
} from "lucide-react";
import { KitchenTask } from "../types";
import { initialKitchenTasks } from "../mockKitchenTasks";

export default function SpongeDetailView({ orderCode }: { orderCode?: string }) {
  const normalizedCode = orderCode
    ? orderCode.startsWith("#")
      ? orderCode
      : `#${orderCode}`
    : "#CC-2609-881";

  const task: KitchenTask =
    initialKitchenTasks.find(
      (t) =>
        t.orderCode.toLowerCase() === normalizedCode.toLowerCase() ||
        t.orderCode.replace("#", "").toLowerCase() ===
          normalizedCode.replace("#", "").toLowerCase()
    ) || initialKitchenTasks[0];

  const [status, setStatus] = useState<"WAITING" | "IN_OVEN" | "READY">(
    task.status === "IN_OVEN"
      ? "IN_OVEN"
      : task.status === "READY_FOR_DECOR"
      ? "READY"
      : "WAITING"
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleStartOven = () => {
    setStatus("IN_OVEN");
    setFeedback(
      `Đã xếp đơn ${task.orderCode} vào khoang lò nướng Deck 1. Bộ đếm nhiệt 35 phút bắt đầu!`
    );
  };

  const handleFinishOven = () => {
    setStatus("READY");
    setFeedback(
      `Cốt bánh đơn ${task.orderCode} đã nướng chín hoàn hảo. Đã đồng bộ sang Decor Board (GD-35)!`
    );
  };

  const handleReportIssue = () => {
    const reason = prompt(
      `Gửi cảnh báo sự cố khẩn cấp cho đơn ${task.orderCode} đến Quầy NV-BH:`
    );
    if (reason) {
      alert(`Đã gửi cảnh báo: "${reason}" đến Quầy thu ngân!`);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6 py-2">
      {/* 0. Top Navigation & Station Context Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#7A3E2D]/20">
        <Link
          href="/kitchen/board"
          className="inline-flex items-center gap-2 text-[#71594D] hover:text-[#4C0816] font-bold text-xs uppercase tracking-wider transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại Kitchen Task Board (GD-33)</span>
        </Link>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FFF8F4] text-[#71594D] text-xs border border-[#7A3E2D]/20">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F] animate-pulse"></span>
          <span className="font-bold text-[#1D1B19]">KDS STATION K-01 • PASTRI BAY 1</span>
          <span className="text-gray-300">•</span>
          <span>
            Thợ Bếp: <strong className="text-[#4C0816]">Tạ Quốc Thông [NV-BEP]</strong>
          </span>
        </div>
      </div>

      {/* 1. Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#7A3E2D]/20 shadow-xs">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-serif text-xl sm:text-2xl text-[#280006] font-bold">
              Đặc Tả Kỹ Thuật Bạt Bánh: Đơn {task.orderCode}
            </h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="bg-[#FFDEA4] text-[#280006] px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#4C0816]"></span>
              Đã Duyệt Nướng
            </span>
            <span className="bg-[#FFF8F4] text-[#4C0816] border border-[#7A3E2D]/20 px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Hạn hoàn thành: {task.targetHandover}
            </span>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5">
              Giao Tận Nơi • Đà Nẵng Metro
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[46px] px-4 rounded-xl bg-[#FFF8F4] hover:bg-[#F3EDE9] text-[#4C0816] font-bold text-xs flex items-center justify-center gap-2 border border-[#7A3E2D]/25 shadow-xs transition-all self-start lg:self-center"
        >
          <Printer className="w-4 h-4" />
          <span>In Pan Collar Slip (Mẫu đai khuôn)</span>
        </button>
      </div>

      {feedback && (
        <div className="bg-emerald-100 text-emerald-900 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 2. Two-Column Kitchen Reference Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMN 1: Visual Blueprint & Celebration Profile (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* A. 2D Visual Blueprint Card */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider flex items-center gap-1.5">
                <Cake className="w-4 h-4 text-[#4C0816]" />
                Bản Phác Thảo Khái Niệm 2D
              </span>
              <span className="text-[11px] text-[#71594D] font-bold">Concept Scale 1:1</span>
            </div>

            <div className="w-full aspect-[4/3] rounded-xl overflow-hidden relative bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center">
              {task.blueprintImageUrl ? (
                <img
                  src={task.blueprintImageUrl}
                  alt={task.cakeTitle}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-gray-400 text-xs">Ảnh concept mẫu</div>
              )}
              <div className="absolute top-3 left-3 bg-[#4C0816]/90 backdrop-blur-xs text-[#FFDEA4] px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                AI 2D Concept • NV-BH Đã Duyệt
              </div>
              <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs text-[#280006] px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm">
                {task.tiers.map((t) => `${t.panDiameterCm}cm`).join(" + ")}
              </div>
            </div>

            <div className="text-xs text-[#71594D] bg-[#FFF8F4] p-3.5 rounded-xl border border-[#7A3E2D]/15 leading-relaxed flex items-start gap-2">
              <Info className="w-4 h-4 text-[#4C0816] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#1D1B19]">Chỉ dẫn tạo hình cho Thợ Bếp:</strong>{" "}
                Cần cán thật phẳng mặt bạt Tầng 1 sau khi nướng để chịu lực đỡ vững chắc cho Tầng 2 và ruột rút tiền bên trong.
              </p>
            </div>
          </div>

          {/* B. Customer & Event Profile Card */}
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
            <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#4C0816]" />
              Chi Tiết Đơn Hàng & Khách Hàng
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Khách hàng:</span>
                <span className="font-bold text-sm text-[#1D1B19]">{task.customerName}</span>
              </div>
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Số điện thoại:</span>
                <span className="font-bold text-sm text-[#4C0816] font-mono">
                  {task.customerPhone}
                </span>
              </div>
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Dịp kỷ niệm:</span>
                <span className="font-semibold text-xs text-[#1D1B19]">
                  Sinh Nhật 5 Tuổi (Bé An)
                </span>
              </div>
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Địa chỉ giao:</span>
                <span className="font-semibold text-xs text-[#1D1B19]">
                  123 Trần Phú, Hải Châu, Đà Nẵng
                </span>
              </div>
            </div>

            {/* Board Lettering Box */}
            <div className="bg-[#FFF8F4] p-3.5 rounded-xl border border-[#7A3E2D]/15 flex flex-col gap-1">
              <span className="text-[10px] font-bold text-[#71594D] uppercase tracking-wider">
                Nội dung viết chữ trên đế bánh (Board Lettering):
              </span>
              <span className="font-serif italic font-bold text-base text-[#4C0816]">
                "Happy 5th Birthday An"
              </span>
            </div>

            {/* Special Customer Taste Request Box */}
            <div className="bg-[#FFDEA4]/40 p-3.5 rounded-xl border border-[#C9A45C]/40 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold text-[#B45309] uppercase text-[10px] block">
                  Yêu Cầu Vị Bánh Của Khách:
                </span>
                <p className="text-[#280006] font-semibold mt-0.5">
                  {task.customerNote ||
                    "Cốt bánh cần ẩm xốp, tuyệt đối không nướng quá lửa. Đảm bảo ruột mềm thơm cho tiệc gia đình."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* COLUMN 2: Structural Sponge Specs & Workflow (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* A. Tiered Sponge Dimensions & Architecture */}
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
              <h2 className="font-serif text-lg font-bold text-[#280006]">
                1. Thông Số Khuôn & Công Thức Cốt Bánh
              </h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#FFF8F4] text-[#4C0816] border border-[#7A3E2D]/20">
                Cấu trúc {task.tiers.length} Tầng
              </span>
            </div>

            {/* Render Tiers */}
            <div className="space-y-4">
              {task.tiers.map((tier) => (
                <div
                  key={tier.tierNumber}
                  className="bg-[#FFF8F4] rounded-xl p-4.5 border border-[#7A3E2D]/20 space-y-3"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-[#4C0816]"></span>
                      <span className="font-serif font-bold text-sm text-[#4C0816]">
                        TẦNG {tier.tierNumber}: KHUÔN {tier.panDiameterCm}CM (ROUND PAN)
                      </span>
                    </div>
                    <span className="bg-[#4C0816] text-[#FFDEA4] text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                      {tier.tierNumber === 1 ? "Đế Chịu Lực" : "Tầng Đỉnh"} •{" "}
                      {tier.layersCount} Lớp Bạt
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="bg-white p-2.5 rounded-lg border border-[#7A3E2D]/10">
                      <span className="text-[#71594D] block text-[10px]">Quy Cách Khuôn</span>
                      <span className="font-bold text-sm text-[#1D1B19]">
                        {tier.panDiameterCm}cm Tròn
                      </span>
                      <span className="text-[10px] text-gray-500 block">
                        {tier.panGeometry}
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-[#7A3E2D]/10 sm:col-span-2">
                      <span className="text-[#71594D] block text-[10px]">
                        Công Thức Bạt Bánh
                      </span>
                      <span className="font-bold text-sm text-[#4C0816]">
                        {tier.flavor}
                      </span>
                      <span className="text-[10px] text-[#71594D] block">
                        {tier.formulaNote}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-white px-3.5 py-2 rounded-lg text-xs">
                    <span className="font-bold text-[#71594D] uppercase text-[10px]">
                      Chiều Cao Mục Tiêu Sau Khi Cắt:
                    </span>
                    <span className="font-bold text-[#4C0816] font-mono">
                      ~{tier.targetHeightCm}cm (Gồm {tier.layersCount} lát cắt đều nhau)
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Dowel & Cash vault callout */}
            {task.hasCashGiftVault && (
              <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 text-xs text-[#71594D] flex items-start gap-3">
                <Layers className="w-5 h-5 text-[#4C0816] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1D1B19]">Cấu trúc ruột rút tiền:</strong> Đơn này có kèm hộp rút tiền acrylic passthrough. Thợ bếp vui lòng giữ lỗ thông tâm bạt bánh để thợ Decor luồn hộp tiền dễ dàng.
                </p>
              </div>
            )}
          </div>

          {/* B. Baking Workflow Progression */}
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
            <h2 className="font-serif text-lg font-bold text-[#280006]">
              2. Tiến Độ Bếp Nướng Cốt Bánh
            </h2>

            <div className="bg-[#FFF8F4] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#7A3E2D]/15">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F3EDE9] flex items-center justify-center text-[#4C0816]">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#71594D] uppercase tracking-wider block">
                    Trạng Thái Trạm Hiện Tại:
                  </span>
                  <span className="font-bold text-sm text-[#1D1B19]">
                    {status === "WAITING" && "Chờ Nướng (Cột 1 trên GD-33)"}
                    {status === "IN_OVEN" && "Đang Nướng Trong Lò (Cột 2 trên GD-33)"}
                    {status === "READY" && "Đã Nướng Xong & Bàn Giao Decor (Cột 3 trên GD-33)"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#71594D]">Trạm tiếp theo:</span>
                <span className="bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full border border-emerald-300">
                  Decor Board (GD-35)
                </span>
              </div>
            </div>

            {/* Workflow steps */}
            <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#4C0816] h-full transition-all duration-500 rounded-full"
                style={{
                  width:
                    status === "WAITING"
                      ? "33%"
                      : status === "IN_OVEN"
                      ? "66%"
                      : "100%",
                }}
              ></div>
            </div>
            <div className="flex justify-between text-[11px] font-bold text-[#71594D]">
              <span className={status === "WAITING" ? "text-[#4C0816]" : ""}>
                Bước 1: Chuẩn bị khuôn
              </span>
              <span className={status === "IN_OVEN" ? "text-[#4C0816]" : ""}>
                Bước 2: Nướng trong lò
              </span>
              <span className={status === "READY" ? "text-[#2D6A4F]" : ""}>
                Bước 3: Hạ nhiệt & Giao Decor
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Touch Controls (Tactile Touch min-height 58px) */}
      <div className="pt-4 border-t border-[#7A3E2D]/20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={handleStartOven}
            className="min-h-[58px] bg-[#4C0816] hover:bg-[#280006] text-white rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 px-4"
          >
            <Flame className="w-5 h-5 text-[#FFDEA4]" />
            <span>Đưa Vào Lò Nướng (Bắt Đầu Nướng) ➔</span>
          </button>

          <button
            type="button"
            onClick={handleFinishOven}
            className="min-h-[58px] bg-[#FFDEA4] hover:bg-[#ffd180] text-[#280006] rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 px-4 border border-amber-300"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-800" />
            <span>Nướng Xong → Bàn Giao Trạm Decor ➔</span>
          </button>

          <button
            type="button"
            onClick={handleReportIssue}
            className="min-h-[58px] bg-red-50 hover:bg-red-100 text-[#BA1A1A] border border-red-200 rounded-xl font-bold text-xs shadow-xs active:translate-y-0.5 transition-all flex items-center justify-center gap-2 px-4 md:col-span-2 lg:col-span-1"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Báo Sự Cố Đến Quầy NV-BH</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between text-[#71594D] text-[11px] mt-4 px-2 gap-2 text-center sm:text-left">
          <span>
            * Thao tác 1 sẽ chuyển thẻ đơn hàng sang cột 'Đang Trong Lò' trên GD-33 & cập nhật khách hàng thời gian thực.
          </span>
          <span>
            * Thao tác 2 sẽ hoàn tất nướng cốt bánh và điều phối sang Trạm Trang Trí (GD-35).
          </span>
        </div>
      </div>
    </div>
  );
}
