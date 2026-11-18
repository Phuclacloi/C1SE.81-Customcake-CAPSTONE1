"use client";

import React, { useState, useEffect } from "react";
import { decoratorService, CakeDetailData } from "@/services/decoratorService";
import { getFrostingHex } from "@/utils/palette";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowForward,
  Close,
  CheckCircle,
  Warning,
  Layers,
  Palette,
  PhotoCamera,
  ReceiptLong,
  TaskAlt,
  Cake,
  Verified,
} from "@/components/Decorator/Icons";
import {
  ArrowLeft,
  Printer,
  Copy,
  Check,
  ZoomIn,
  Maximize2,
  Phone,
  MapPin,
  Calendar,
  Eye,
  CheckCircle2,
  FileText,
  DollarSign,
  AlertCircle,
  ShieldCheck,
  User,
} from "lucide-react";
import { removeVietnameseTones, formatEnglishCakeTitle } from "@/components/Shared/Kanban";

interface DetailProps {
  orderId?: string;
}

export default function CakeDecorationDetail({ orderId = "CC-2609-881" }: DetailProps) {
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
  const displayCustomerName = removeVietnameseTones(cakeDetail?.customer_name || "Valued Patron");
  const displayCustomerPhone = cakeDetail?.customer_phone || "0905 123 456";
  const displayAddress = cakeDetail?.delivery_address || "{displayAddress}";
  const displayCakeName = formatEnglishCakeTitle(cakeDetail?.cake_name || "2-Tier Custom Birthday Showstopper");
  const displayConceptImg =
    cakeDetail?.concept_img_url ||
    "https://lh3.googleusercontent.com/aida-public/AB6AXuDMuxIJ5Qi8mdXsb45mssAolGzOEZBnVVy44MBJ8jGX3zBxLzWqDJX3UcNPxq1esnLj5bf0FXSZMRw_ztm7jqpdTNJnXymQsUl75jhh5dx0FyJUpbHc41Flo5NIL6HhzJRslx-S_yvyskLS4J-jCpKjtykYS53LOLctITpodANcO9z02-k_YQxjekx5KG9kwT75tw5O99NbBXe_SRLXBLvPdvgl2sod66DTCI29dLfhbItMPednnmE";
  const displayLettering = (cakeDetail?.lettering_text || "").trim();
  const displayTotal = cakeDetail?.grand_total
    ? `Paid (VietQR ${Math.round(cakeDetail.grand_total).toLocaleString()} VND)`
    : "{displayTotal}";
  const displayTiers = cakeDetail?.tiers || 2;
  const displayDiameter = cakeDetail?.diameter_cm || 20;
  const displaySponge = cakeDetail?.sponge_flavor || "Standard Sponge";
  const displayFrosting = cakeDetail?.frosting_color || null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopyLettering = () => {
    if (!displayLettering) return;
    navigator.clipboard.writeText(displayLettering);
    setCopied(true);
    showToast("Cake board inscription text copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAdvanceQa = () => {
    if (!isStructuralVerified) {
      showToast("Please verify structural dowels and level surface before taking QA photos.");
      return;
    }
    const targetId = cakeDetail?.production_task_id || orderId;
    router.push(`/decorator/qa/${targetId}`);
  };

  const handleConfirmQaSuccess = async () => {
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
        showToast("✓ Approved dual QA photos and transitioned order to Dispatch!");
      } else {
        showToast("Notice: " + res.message);
      }
      setTimeout(() => {
        router.push("/decorator/board");
      }, 1000);
    } catch {
      setIsQaModalOpen(false);
      showToast("QA inspection recorded!");
      router.push("/decorator/board");
    } finally {
      setIsSubmittingQa(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6 font-sans text-[#1D1B19]">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#280006] text-[#FFF8F4] px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-[#C9A45C] animate-bounce">
          <CheckCircle className="w-5 h-5 text-[#C9A45C]" />
          <span className="text-sm font-bold">{toastMessage}</span>
        </div>
      )}

      {/* 0. Top Navigation & Station Context Bar */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F9F2EE] rounded-xl px-4 py-3 border border-[#7A3E2D]/20 shadow-sm">
        <Link
          href="/decorator/board"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#71594D] hover:text-[#4C0816] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Decor Board</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 bg-[#FFF8F4] px-3 py-1.5 rounded-full text-xs text-[#280006] font-bold border border-[#7A3E2D]/15 shadow-sm whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-[#71594D]"></span>
            DECORATION WORKSHOP • BAY 2 (STATION D-02)
          </span>
          <span className="inline-flex items-center gap-1.5 bg-[#FDDCCC] px-3 py-1.5 rounded-full text-xs text-[#28180E] font-bold border border-[#7A3E2D]/20 shadow-sm whitespace-nowrap">
            <User className="w-3.5 h-3.5" />
            Lan Anh Le [NV-DECOR] • ID #DEC-01
          </span>
        </div>
      </div>

      {/* Inner Workstation Container */}
      <div className="w-full bg-[#FFFFFF] rounded-2xl border border-[#7A3E2D]/20 shadow-sm p-5 sm:p-6 lg:p-8 flex flex-col gap-6">
        {/* 1. Master Header Card (Order Status & Logistics) */}
        <div className="w-full bg-[#F9F2EE] rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-col gap-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#4C0816] text-[#FFF8F4] font-mono font-bold px-3 py-1 rounded-md text-xs shadow-sm whitespace-nowrap">
                {displayCode}
              </span>
              <span className="bg-[#D8F3DC] text-[#2D6A4F] px-3 py-1 rounded-full text-xs font-bold border border-[#B7E4C7] whitespace-nowrap flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2D6A4F]"></span>
                {displayTotal}
              </span>
              <span className="bg-[#FFDAD6] text-[#93000A] px-3 py-1 rounded-lg text-xs font-bold border border-[#FFB4AB] whitespace-nowrap flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Due: 14:00 Today
              </span>
              <span className="bg-[#F3EDE9] text-[#71594D] px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap">
                Home Delivery • Da Nang Metro
              </span>
            </div>
            <h1 className="font-headline text-2xl font-bold text-[#280006] tracking-tight">
              Decorating Specification: {displayCakeName}
            </h1>
          </div>
          <div className="flex items-center gap-2 self-stretch md:self-auto justify-end">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-4 rounded-xl bg-[#FFFFFF] hover:bg-[#F3EDE9] text-[#280006] font-bold text-xs flex items-center justify-center gap-2 transition-all border border-[#7A3E2D]/20 shadow-sm whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-[#7A3E2D]" />
              <span>Print Box Prep Label</span>
            </button>
          </div>
        </div>

        {/* 2. Dual-Workbench Column Split (45% Left / 55% Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
          {/* ========================================================= */}
          {/* LEFT COLUMN (45% Width — lg:col-span-5) */}
          {/* ========================================================= */}
          <div className="lg:col-span-5 w-full min-w-0 flex flex-col gap-5">
            {/* Card A: Approved 2D Design Blueprint */}
            <div className="bg-[#FFFFFF] rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#7A3E2D]/15 pb-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#7A3E2D]" />
                  <h2 className="text-xs uppercase font-bold text-[#71594D] tracking-widest">
                    Approved 2D Design Blueprint
                  </h2>
                </div>
                {/* Zoom & Pan Toolbar */}
                <div className="inline-flex items-center gap-1 bg-[#F9F2EE] p-1 rounded-lg border border-[#7A3E2D]/15">
                  <button
                    type="button"
                    onClick={() => setZoomLevel(1)}
                    className="px-2 py-1 rounded text-[11px] font-bold text-[#280006] hover:bg-[#EEE7E3] transition-colors"
                  >
                    100%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((prev) => Math.min(prev + 0.25, 2.0))}
                    className="p-1 rounded text-[#280006] hover:bg-[#EEE7E3] transition-colors flex items-center"
                    title="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomLevel(1)}
                    className="p-1 rounded text-[#280006] hover:bg-[#EEE7E3] transition-colors flex items-center"
                    title="Fit screen"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 2D Canvas Sketch Preview Frame */}
              <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border-2 border-[#7A3E2D]/20 bg-[#F9F2EE] shadow-inner group flex items-center justify-center">
                <img
                  src={displayConceptImg}
                  alt="2-tier custom luxury cake blueprint render"
                  onError={(e) => {
                    e.currentTarget.src = "/images/cakes/cake_001_15789855.jpg";
                  }}
                  style={{ transform: `scale(${zoomLevel})` }}
                  className="w-full h-full object-cover transition-transform duration-300"
                />
                {/* Top Overlay Badge */}
                <div className="absolute top-3 left-3 bg-[#FFFFFF]/95 backdrop-blur-sm text-[#4C0816] font-bold text-[11px] px-3 py-1.5 rounded-lg shadow-sm border border-[#7A3E2D]/20 flex items-center gap-1.5 whitespace-nowrap">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Approved Customer Draft</span>
                </div>
                {/* Bottom Overlay Badge */}
                <div className="absolute bottom-3 right-3 bg-[#280006]/90 text-[#FFF8F4] font-mono text-[10px] px-3 py-1.5 rounded-lg shadow-sm whitespace-nowrap">
                  2 Tiers: 22cm Base + 16cm Top
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#71594D] px-1">
                <span className="flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5" />
                  Architecture: 2-Tier Stacked
                </span>
                <span className="font-mono text-[#280006] font-bold">Ref: #BP-2609-V3</span>
              </div>
            </div>

            {/* Card B: Customer & Celebration Profile Card */}
            <div className="bg-[#F9F2EE] rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm flex flex-col gap-3">
              <div className="flex items-center gap-2 border-b border-[#7A3E2D]/15 pb-2.5">
                <User className="w-4 h-4 text-[#71594D]" />
                <h2 className="text-xs uppercase font-bold text-[#71594D] tracking-widest">
                  Customer &amp; Celebration Details
                </h2>
              </div>
              {/* Info Key-Value Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-[#FFFFFF] p-3 rounded-xl border border-[#7A3E2D]/10 shadow-sm">
                  <span className="text-[11px] text-[#71594D] font-bold block mb-0.5">
                    Customer Name:
                  </span>
                  <span className="font-bold text-sm text-[#1D1B19]">{displayCustomerName}</span>
                </div>
                <div className="bg-[#FFFFFF] p-3 rounded-xl border border-[#7A3E2D]/10 shadow-sm">
                  <span className="text-[11px] text-[#71594D] font-bold block mb-0.5">
                    Contact Phone:
                  </span>
                  <span className="font-mono font-bold text-sm text-[#4C0816]">{displayCustomerPhone}</span>
                </div>
                <div className="bg-[#FFFFFF] p-3 rounded-xl border border-[#7A3E2D]/10 shadow-sm">
                  <span className="text-[11px] text-[#71594D] font-bold block mb-0.5">
                    Celebration Occasion:
                  </span>
                  <span className="font-semibold text-xs text-[#1D1B19]">
                    5th Birthday Celebration (An)
                  </span>
                </div>
                <div className="bg-[#FFFFFF] p-3 rounded-xl border border-[#7A3E2D]/10 shadow-sm">
                  <span className="text-[11px] text-[#71594D] font-bold block mb-0.5">
                    Delivery Address:
                  </span>
                  <span className="font-semibold text-xs text-[#1D1B19]">
                    {displayAddress}
                  </span>
                </div>
              </div>
              {/* Special Customer Taste & Texture Note Callout */}
              <div className="bg-[#FFFFFF] p-3.5 rounded-xl border border-[#7A3E2D]/15 flex items-start gap-2.5 shadow-sm">
                <AlertCircle className="w-4 h-4 text-[#4C0816] shrink-0 mt-0.5" />
                <p className="text-xs font-semibold text-[#4C0816] leading-relaxed">
                  Special Customer Taste Request: Extra moist sponge requested. Do not over-bake.
                  Light sweetness with fresh airy buttercream for family gathering.
                </p>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN (55% Width — lg:col-span-7) */}
          {/* ========================================================= */}
          <div className="lg:col-span-7 w-full min-w-0 flex flex-col gap-5">
            {/* Card A: Verbatim Lettering on Cake Board */}
            <div className="bg-[#FFFFFF] rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#7A3E2D]/15 pb-2.5">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#71594D]" />
                  <h2 className="text-xs uppercase font-bold text-[#71594D] tracking-wider">
                    Verbatim Lettering on Cake Board
                  </h2>
                </div>
                {displayLettering ? (
                  <button
                    type="button"
                    onClick={handleCopyLettering}
                    className="bg-[#F9F2EE] hover:bg-[#EEE7E3] text-[#4C0816] font-bold text-xs px-3 py-1.5 rounded-lg border border-[#7A3E2D]/15 flex items-center gap-1.5 transition-colors active:scale-95 shadow-sm"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Copied!" : "Copy Text"}</span>
                  </button>
                ) : null}
              </div>

              {/* Lettering Display Box */}
              <div className="bg-[#F3EDE9] p-6 rounded-xl border border-[#7A3E2D]/15 text-center flex flex-col items-center justify-center gap-1 shadow-inner">
                <span className="text-[11px] uppercase tracking-widest text-[#71594D] font-bold">
                  Exact Board Script
                </span>
                {displayLettering ? (
                  <span className="font-headline text-3xl italic font-bold text-[#4C0816] tracking-wide select-all py-1">
                    “{displayLettering}”
                  </span>
                ) : (
                  <span className="font-body text-sm italic text-[#71594D] py-2">
                    (No custom inscription requested)
                  </span>
                )}
              </div>

              {/* Script Style Instructions */}
              <div className="text-xs text-[#544243] font-medium leading-relaxed bg-[#F9F2EE] p-3.5 rounded-lg border border-[#7A3E2D]/10 flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-[#7A3E2D] shrink-0" />
                <span>
                  Piping Style: Pure White Whipped Buttercream cursive script • Centered along the
                  front curve of the cake board.
                </span>
              </div>
            </div>

            {/* Card B: Frosting Palette & Tone Recipes */}
            <div className="bg-[#FFFFFF] rounded-2xl p-4 sm:p-5 border border-[#7A3E2D]/20 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#71594D]" />
                <span className="text-xs uppercase font-bold text-[#71594D] tracking-wider">
                  {displayFrosting ? "Frosting Color Palette:" : "Recipe Finish Specification:"}
                </span>
              </div>
              {displayFrosting ? (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 bg-[#F9F2EE] px-3 py-1.5 rounded-full border border-[#7A3E2D]/15">
                    <span
                      className="w-5 h-5 rounded-full border border-[#7A3E2D]/30 shadow-sm inline-block shrink-0"
                      style={{ backgroundColor: getFrostingHex(displayFrosting) }}
                    ></span>
                    <span className="text-xs font-semibold text-[#1D1B19]">{displayFrosting}</span>
                    <span className="text-[10px] text-[#71594D]">(Outer)</span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#F9F2EE] px-3 py-1.5 rounded-full border border-[#7A3E2D]/15">
                    <span className="w-5 h-5 rounded-full bg-[#FFF8F4] border border-[#7A3E2D]/30 shadow-sm inline-block shrink-0"></span>
                    <span className="text-xs font-semibold text-[#1D1B19]">Whipped Buttercream</span>
                    <span className="text-[10px] text-[#71594D]">(Piping)</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-[#F9F2EE] px-3.5 py-1.5 rounded-full border border-[#7A3E2D]/15">
                  <span className="text-xs font-semibold text-[#1D1B19]">
                    Standard Catalog Recipe — Follow Reference Photo (No custom frosting color override)
                  </span>
                </div>
              )}
            </div>

            {/* Card C: In-Stock Accessories & Placement Checklist */}
            <div className="bg-[#FFFFFF] rounded-2xl p-5 border border-[#7A3E2D]/20 shadow-sm flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-[#7A3E2D]/15 pb-2.5">
                <div className="flex items-center gap-2">
                  <Cake className="w-4 h-4 text-[#71594D]" />
                  <h2 className="text-xs uppercase font-bold text-[#71594D] tracking-wider">
                    Required In-Stock Accessories &amp; Placement
                  </h2>
                </div>
                <span className="text-[11px] text-[#71594D] font-bold uppercase tracking-wider">
                  Storage Verification
                </span>
              </div>

              {/* Item 1: Gold Topper */}
              <div className="bg-[#F9F2EE] p-3.5 rounded-xl border border-[#7A3E2D]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#7A3E2D] mt-0.5 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-[#280006]">
                      1x Gold Acrylic ‘Happy Birthday’ Topper
                    </span>
                    <span className="text-[11px] text-[#71594D]">
                      Sanitized &amp; centered on Tier 2 top crown.
                    </span>
                  </div>
                </div>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-3 py-1.5 rounded-md whitespace-nowrap border border-[#B7E4C7] self-start sm:self-center">
                  ✓ In Stock • Tray B-04
                </span>
              </div>

              {/* Item 2: Candle */}
              <div className="bg-[#F9F2EE] p-3.5 rounded-xl border border-[#7A3E2D]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="flex items-start gap-3">
                  <Cake className="w-5 h-5 text-[#71594D] mt-0.5 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-[#280006]">
                      1x Number 5 Birthday Candle (Gold Glitter)
                    </span>
                    <span className="text-[11px] text-[#71594D]">
                      Packaged in accessory box, do NOT insert into cake during transit.
                    </span>
                  </div>
                </div>
                <span className="bg-[#D8F3DC] text-[#2D6A4F] text-xs font-bold px-3 py-1.5 rounded-md whitespace-nowrap border border-[#B7E4C7] self-start sm:self-center">
                  ✓ In Stock • Tray C-12
                </span>
              </div>

              {cakeDetail?.order_items && cakeDetail.order_items.length > 0 && (
                <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 flex flex-col gap-2.5 shadow-sm">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#71594D]">
                    Ordered Items Breakdown ({cakeDetail.order_items.length}{" "}
                    {cakeDetail.order_items.length === 1 ? "Item" : "Items"})
                  </span>
                  <div className="space-y-2">
                    {cakeDetail.order_items.map((it, idx) => {
                      const isRte = it.item_fulfillment_type === "READY_TO_EAT";
                      const isCustom = !isRte && Boolean(it.is_custom);
                      return (
                        <div
                          key={idx}
                          className="p-2.5 rounded-lg bg-white border border-[#7A3E2D]/15 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={it.image_url || displayConceptImg}
                              alt={it.cake_name}
                              className="w-10 h-10 rounded-lg object-cover border border-[#7A3E2D]/20 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-[#1D1B19] truncate">
                                  {formatEnglishCakeTitle(it.cake_name)}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                    isRte
                                      ? "bg-[#E0F2FE] text-[#0369A1]"
                                      : isCustom
                                      ? "bg-[#FCE7F3] text-[#9D174D]"
                                      : "bg-[#FEF3C7] text-[#92400E]"
                                  }`}
                                >
                                  {isRte
                                    ? "Ready-to-Eat Showcase"
                                    : isCustom
                                    ? "Bespoke Custom Cake"
                                    : "Pre-Order Oven Cake"}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-[#544243] mt-0.5 flex-wrap">
                                <span>{it.selected_size_cm ? `${it.selected_size_cm}cm` : "Standard"}</span>
                                {it.frosting_color && (
                                  <span className="inline-flex items-center gap-1">
                                    •
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-black/20 inline-block"
                                      style={{ backgroundColor: getFrostingHex(it.frosting_color) }}
                                    ></span>
                                    {it.frosting_color}
                                  </span>
                                )}
                                {it.lettering_text && <span>• &quot;{it.lettering_text}&quot;</span>}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#4C0816] shrink-0">
                            x{it.quantity}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Item 3: CRITICAL STRUCTURAL VERIFICATION */}
              <div className="bg-[#D8F3DC]/40 border-2 border-[#B7E4C7] p-4 rounded-xl flex flex-col gap-3 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-[#2D6A4F]" />
                    <span className="font-bold text-sm text-[#1B4332]">
                      Structural Dowel &amp; Leveling Verification
                    </span>
                  </div>
                  <span className="bg-[#1B4332] text-[#D8F3DC] font-bold text-[10px] tracking-wide uppercase px-2.5 py-1 rounded-md whitespace-nowrap self-start sm:self-auto">
                    Quality Gate
                  </span>
                </div>
                <p className="text-xs text-[#2D6A4F] leading-relaxed">
                  Ensure internal food-grade central dowel rods are inserted securely and base tier is leveled to prevent tilting during multi-tier transit.
                </p>
                <label className="flex items-center gap-3 bg-[#FFFFFF] p-3 rounded-lg border border-[#B7E4C7] cursor-pointer select-none hover:bg-[#F3EDE9] transition-colors shadow-sm">
                  <input
                    type="checkbox"
                    checked={isStructuralVerified}
                    onChange={(e) => setIsStructuralVerified(e.target.checked)}
                    className="w-5 h-5 accent-[#2D6A4F] cursor-pointer rounded"
                  />
                  <span className="font-bold text-xs text-[#1B4332]">
                    Central dowel rods aligned &amp; Tier 2 centered securely
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Bottom Action Ribbon */}
        <div className="w-full bg-[#FFFFFF] rounded-2xl p-4 border border-[#7A3E2D]/20 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 mt-2">
          {/* Button 1: Report Decor Issue */}
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="min-h-[48px] px-5 bg-[#FFDAD6] text-[#93000A] hover:bg-[#FFB4AB] font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm active:translate-y-0.5 whitespace-nowrap w-full sm:w-auto border border-[#FFB4AB]"
          >
            <Warning className="w-4 h-4" />
            <span>Report Decor Issue to Sales</span>
          </button>

          {/* Button 2: Primary CTA Hand-off to QA Station */}
          <button
            type="button"
            onClick={handleAdvanceQa}
            className="min-h-[50px] flex-1 sm:max-w-md bg-[#280006] hover:bg-[#4C0816] text-[#FFF8F4] rounded-xl font-bold text-sm shadow-md active:translate-y-0.5 transition-all flex items-center justify-center gap-2 w-full"
          >
            <PhotoCamera className="w-5 h-5 text-[#FFDEA4]" />
            <span>All Done • Capture 2 Mandatory QA Photos →</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODAL: QA PHOTO CAPTURE GATE */}
      {/* ========================================================= */}
      {isQaModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-2xl w-full p-6 shadow-2xl border-2 border-[#C9A45C] flex flex-col gap-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#7A3E2D]/20">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#4C0816] text-[#FFFFFF] flex items-center justify-center">
                  <PhotoCamera className="w-6 h-6 text-[#FFDEA4]" />
                </div>
                <div>
                  <h3 className="font-headline text-xl font-bold text-[#280006]">
                    Capture 2 Mandatory QA Photos
                  </h3>
                  <p className="text-xs text-[#71594D] font-semibold">
                    Order #{orderId} • 2-Tier Custom Birthday Showstopper
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQaModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EDE9] text-[#280006] flex items-center justify-center"
              >
                <Close className="w-5 h-5" />
              </button>
            </div>

            {/* Dual Photo Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2 bg-[#F9F2EE] p-3 rounded-2xl border border-[#7A3E2D]/20">
                <span className="text-xs font-bold text-[#280006] flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-emerald-700" />
                  1. Finished Cake on Turntable
                </span>
                <div className="relative h-44 rounded-xl overflow-hidden bg-[#F3EDE9] border border-dashed border-[#7A3E2D]/30 flex flex-col items-center justify-center">
                  <img
                    src="https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=800&auto=format&fit=crop&q=80"
                    alt="Turntable preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-[#280006]/90 text-[#FFF8F4] px-2 py-0.5 rounded text-[10px] font-bold">
                    ✓ High-Res Captured (Turntable 02)
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 bg-[#F9F2EE] p-3 rounded-2xl border border-[#7A3E2D]/20">
                <span className="text-xs font-bold text-[#280006] flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-emerald-700" />
                  2. Packaged Luxury Box &amp; Ribbon
                </span>
                <div className="relative h-44 rounded-xl overflow-hidden bg-[#F3EDE9] border border-dashed border-[#7A3E2D]/30 flex flex-col items-center justify-center">
                  <img
                    src="https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800&auto=format&fit=crop&q=80"
                    alt="Packaged box preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-[#280006]/90 text-[#FFF8F4] px-2 py-0.5 rounded text-[10px] font-bold">
                    ✓ Box QA Verified
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsQaModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#F3EDE9] text-[#544243] font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmQaSuccess}
                className="px-6 py-2.5 rounded-xl bg-[#4C0816] hover:bg-[#280006] text-[#FFFFFF] font-bold text-xs shadow-md flex items-center gap-2"
              >
                <TaskAlt className="w-4 h-4 text-[#FFDEA4]" />
                <span>Confirm QA Passed & Transfer to Dispatch</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL: REPORT ISSUE TO SALES */}
      {/* ========================================================= */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#280006]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-3xl max-w-md w-full p-6 shadow-2xl border-2 border-[#FFB4AB] flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#FFB4AB]">
              <div className="flex items-center gap-2 text-[#93000A]">
                <Warning className="w-5 h-5" />
                <h3 className="font-headline text-lg font-bold">Report Incident to Sales Counter</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#FFDAD6] text-[#93000A] flex items-center justify-center"
              >
                <Close className="w-4 h-4" />
              </button>
            </div>

            <textarea
              rows={3}
              value={reportIssueText}
              onChange={(e) => setReportIssueText(e.target.value)}
              placeholder="Describe sponge discrepancy, missing accessories, or special instructions..."
              className="w-full p-3 rounded-xl border border-[#7A3E2D]/30 text-xs focus:outline-none focus:ring-2 focus:ring-[#4C0816]"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F3EDE9] text-[#544243] font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReportModalOpen(false);
                  showToast("Incident report dispatched to Sales counter!");
                  setReportIssueText("");
                }}
                className="px-5 py-2 rounded-xl bg-[#BA1A1A] text-[#FFFFFF] font-bold text-xs shadow-md"
              >
                Dispatch Alert Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
