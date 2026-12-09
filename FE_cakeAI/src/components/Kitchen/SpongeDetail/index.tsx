"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Calendar,
  User,
  FileText,
  Info,
  Layers,
  Cake,
} from "lucide-react";
import { KitchenTask } from "../types";
import { kitchenService } from "@/services/kitchenService";
import { useStaffAuthStore } from "@/stores/staffAuthStore";
import { removeVietnameseTones, formatEnglishCakeTitle } from "@/components/Shared/Kanban";

function formatCleanDue(iso?: string | null): string {
  if (!iso) return "Scheduled Slot";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function SpongeDetailView({ orderCode }: { orderCode?: string }) {
  const currentStaff = useStaffAuthStore((s) => s.currentStaff);
  const [task, setTask] = useState<KitchenTask | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<"WAITING" | "IN_OVEN" | "READY">("WAITING");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadTask = async () => {
      setLoading(true);
      try {
        const tasks = await kitchenService.fetchTasks();
        if (!mounted) return;
        const target = (orderCode || "").replace(/^#/, "").trim().toLowerCase();
        const found =
          tasks.find((t: KitchenTask) => {
            const codeClean = t.orderCode.replace(/^#/, "").trim().toLowerCase();
            const idClean = (t.id || "").trim().toLowerCase();
            return codeClean === target || idClean === target;
          }) || null;
        setTask(found);
        if (found) {
          setStatus(
            found.status === "IN_OVEN"
              ? "IN_OVEN"
              : found.status === "READY_FOR_DECOR"
              ? "READY"
              : "WAITING"
          );
        }
      } catch {
        if (mounted) setTask(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadTask();
    return () => {
      mounted = false;
    };
  }, [orderCode]);

  const activeBakerName = currentStaff?.fullName || "Le Van Hung";
  const activeBakerBadge = currentStaff?.roleCode || "NV-BEP";

  const handleStartOven = async () => {
    if (!task) return;
    setStatus("IN_OVEN");
    const res = await kitchenService.startBaking(task.id);
    setFeedback(
      res.message ||
        `Order ${task.orderCode} loaded into Oven Deck 1. Real-time 35-minute baking timer activated!`
    );
  };

  const handleFinishOven = async () => {
    if (!task) return;
    setStatus("READY");
    const res = await kitchenService.completeSponge(task.id);
    setFeedback(
      res.message ||
        `Sponge for order ${task.orderCode} baked to perfection. Dispatched to Decor Board!`
    );
  };

  const handleReportIssue = () => {
    if (!task) return;
    const reason = prompt(
      `Dispatch urgent alert for order ${task.orderCode} to Sales Front Desk:`
    );
    if (reason) {
      alert(`Alert dispatched to Front Desk: "${reason}"`);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto py-12 flex flex-col items-center justify-center gap-3 text-[#4C0816]">
        <span className="text-sm font-bold">Loading Sponge Baking Specification...</span>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="w-full max-w-4xl mx-auto py-10 flex flex-col items-center justify-center gap-4 bg-white rounded-2xl border border-[#7A3E2D]/20 p-8 text-center">
        <h1 className="font-serif text-xl font-bold text-[#280006]">
          Kitchen Baking Task Not Found
        </h1>
        <p className="text-xs text-[#71594D]">
          No active sponge baking task matched identifier{" "}
          <span className="font-mono font-bold text-[#4C0816]">{orderCode || "N/A"}</span>.
        </p>
        <Link
          href="/kitchen/board"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#4C0816] text-white font-bold text-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Kitchen Task Board</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-6 py-2 overflow-y-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#7A3E2D]/20">
        <Link
          href="/kitchen/board"
          className="inline-flex items-center gap-2 text-[#71594D] hover:text-[#4C0816] font-bold text-xs uppercase tracking-wider transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Kitchen Task Board</span>
        </Link>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FFF8F4] text-[#71594D] text-xs border border-[#7A3E2D]/20">
          <span className="w-2.5 h-2.5 rounded-full bg-[#2D6A4F] animate-pulse"></span>
          <span className="font-bold text-[#1D1B19]">STATION BEP-01 • PASTRY BAY 1</span>
          <span className="text-gray-300">•</span>
          <span>
            Active Baker:{" "}
            <strong className="text-[#4C0816]">
              {activeBakerName} [{activeBakerBadge}]
            </strong>
          </span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#7A3E2D]/20 shadow-xs">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-serif text-xl sm:text-2xl text-[#280006] font-bold">
              Sponge Baking Specification: Order {task.orderCode}
            </h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="bg-[#FFDEA4] text-[#280006] px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#4C0816]"></span>
              Approved for Baking
            </span>
            <span className="bg-[#FFF8F4] text-[#4C0816] border border-[#7A3E2D]/20 px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Due: {formatCleanDue(task.targetHandover || task.dueTime)}
            </span>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-bold inline-flex items-center gap-1.5">
              {formatEnglishCakeTitle(task.cakeTitle)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[46px] px-4 rounded-xl bg-[#FFF8F4] hover:bg-[#F3EDE9] text-[#4C0816] font-bold text-xs flex items-center justify-center gap-2 border border-[#7A3E2D]/25 shadow-xs transition-all self-start lg:self-center"
        >
          <Printer className="w-4 h-4" />
          <span>Print Pan Collar Slip</span>
        </button>
      </div>

      {feedback && (
        <div className="bg-emerald-100 text-emerald-900 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 border border-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider flex items-center gap-1.5">
                <Cake className="w-4 h-4 text-[#4C0816]" />
                Cake 2D Visual Blueprint
              </span>
              <span className="text-[11px] text-[#71594D] font-bold">Concept Scale 1:1</span>
            </div>

            <div className="w-full aspect-[4/3] rounded-xl overflow-hidden relative bg-[#FFF8F4] border border-[#7A3E2D]/20 flex items-center justify-center">
              {task.blueprintImageUrl ? (
                <img
                  src={task.blueprintImageUrl}
                  alt={formatEnglishCakeTitle(task.cakeTitle)}
                  onError={(e) => {
                    e.currentTarget.src = "/images/cakes/cake_001_15789855.jpg";
                  }}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-gray-400 text-xs">Concept Reference Image</div>
              )}
              <div className="absolute top-3 left-3 bg-[#4C0816]/90 backdrop-blur-xs text-[#FFDEA4] px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                Sales Approved • {task.orderCode}
              </div>
              <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs text-[#280006] px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm">
                {task.tiers.map((t) => `${t.panDiameterCm}cm`).join(" + ")}
              </div>
            </div>

            <div className="text-xs text-[#71594D] bg-[#FFF8F4] p-3.5 rounded-xl border border-[#7A3E2D]/15 leading-relaxed flex items-start gap-2">
              <Info className="w-4 h-4 text-[#4C0816] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#1D1B19]">Baker Visual Reference:</strong>{" "}
                Maintain flat leveling on Tier 1 after baking to support tier stacking weight and internal dowel column.
              </p>
            </div>

            {task.orderItems && task.orderItems.length > 0 && (
              <div className="pt-3 border-t border-[#7A3E2D]/15 flex flex-col gap-2">
                <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider">
                  Ordered Items Breakdown ({task.orderItems.length}{" "}
                  {task.orderItems.length === 1 ? "Item" : "Items"})
                </span>
                <div className="space-y-2">
                  {task.orderItems.map((it, idx) => {
                    const isRte = it.item_fulfillment_type === "READY_TO_EAT";
                    const isCustom = !isRte && Boolean(it.is_custom);
                    return (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-[#FFF8F4] border border-[#7A3E2D]/15 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={
                              it.image_url ||
                              task.blueprintImageUrl ||
                              "/images/cakes/cake_001_15789855.jpg"
                            }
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
                            <p className="text-[11px] text-[#544243] mt-0.5">
                              {it.selected_size_cm ? `${it.selected_size_cm}cm` : "Standard"}
                              {it.frosting_color ? ` • ${it.frosting_color}` : ""}
                              {it.lettering_text ? ` • "${it.lettering_text}"` : ""}
                            </p>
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
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
            <span className="text-xs font-bold text-[#71594D] uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#4C0816]" />
              Customer &amp; Order Details
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Customer Name:</span>
                <span className="font-bold text-sm text-[#1D1B19]">
                  {removeVietnameseTones(task.customerName)}
                </span>
              </div>
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Contact Phone:</span>
                <span className="font-bold text-sm text-[#4C0816] font-mono">
                  {task.customerPhone}
                </span>
              </div>
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Cake Model:</span>
                <span className="font-semibold text-xs text-[#1D1B19]">
                  {formatEnglishCakeTitle(task.cakeTitle)}
                </span>
              </div>
              <div className="bg-[#FFF8F4] p-3 rounded-xl border border-[#7A3E2D]/15">
                <span className="text-[#71594D] block mb-0.5">Target Handover:</span>
                <span className="font-semibold text-xs text-[#1D1B19]">
                  {formatCleanDue(task.targetHandover || task.dueTime)}
                </span>
              </div>
            </div>

            {task.letteringText ? (
              <div className="bg-[#FFF8F4] p-3.5 rounded-xl border border-[#7A3E2D]/15 flex flex-col gap-1">
                <span className="text-[10px] font-bold text-[#71594D] uppercase tracking-wider">
                  Lettering on Cake Board:
                </span>
                <span className="font-serif italic font-bold text-base text-[#4C0816]">
                  &ldquo;{task.letteringText}&rdquo;
                </span>
              </div>
            ) : null}

            <div className="bg-[#FFDEA4]/40 p-3.5 rounded-xl border border-[#C9A45C]/40 flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="text-xs">
                <span className="font-bold text-[#B45309] uppercase text-[10px] block">
                  Production &amp; Sponge Notes:
                </span>
                <p className="text-[#280006] font-semibold mt-0.5">
                  {task.customerNote || "Standard artisanal sponge recipe and baking profile."}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-5">
            <div className="flex items-center justify-between pb-2 border-b border-[#7A3E2D]/15">
              <h2 className="font-serif text-lg font-bold text-[#280006]">
                1. Sponge Dimensions &amp; Pan Specifications
              </h2>
              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#FFF8F4] text-[#4C0816] border border-[#7A3E2D]/20">
                {task.tiers.length}-Tier Stack
              </span>
            </div>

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
                        TIER {tier.tierNumber}: {tier.panDiameterCm}CM ROUND PAN
                      </span>
                    </div>
                    <span className="bg-[#4C0816] text-[#FFDEA4] text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                      {tier.tierNumber === 1 ? "Base Tier" : "Top Tier"} • {tier.layersCount} Layers
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="bg-white p-2.5 rounded-lg border border-[#7A3E2D]/10">
                      <span className="text-[#71594D] block text-[10px]">Pan Geometry</span>
                      <span className="font-bold text-sm text-[#1D1B19]">
                        {tier.panDiameterCm}cm Round
                      </span>
                      <span className="text-[10px] text-gray-500 block">{tier.panGeometry}</span>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-[#7A3E2D]/10 sm:col-span-2">
                      <span className="text-[#71594D] block text-[10px]">Sponge Formula</span>
                      <span className="font-bold text-sm text-[#4C0816]">{tier.flavor}</span>
                      <span className="text-[10px] text-[#71594D] block">{tier.formulaNote}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-white px-3.5 py-2 rounded-lg text-xs">
                    <span className="font-bold text-[#71594D] uppercase text-[10px]">
                      Finished Target Height:
                    </span>
                    <span className="font-bold text-[#4C0816] font-mono">
                      ~{tier.targetHeightCm}cm ({tier.layersCount} uniform sliced layers)
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {task.hasTierSupportStructure && (
              <div className="bg-[#FFF8F4] p-4 rounded-xl border border-[#7A3E2D]/20 text-xs text-[#71594D] flex items-start gap-3">
                <Layers className="w-5 h-5 text-[#4C0816] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#1D1B19]">Structural Requirement:</strong> Ensure center core is level for food-grade central dowel alignment and tier support during Decor phase.
                </p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-xs border border-[#7A3E2D]/20 flex flex-col gap-4">
            <h2 className="font-serif text-lg font-bold text-[#280006]">
              2. Kitchen Workflow Progression
            </h2>

            <div className="bg-[#FFF8F4] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#7A3E2D]/15">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F3EDE9] flex items-center justify-center text-[#4C0816]">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#71594D] uppercase tracking-wider block">
                    Station Status:
                  </span>
                  <span className="font-bold text-sm text-[#1D1B19]">
                    {status === "WAITING" && "Waiting for Oven (Column 1)"}
                    {status === "IN_OVEN" && "Baking in Oven (Column 2)"}
                    {status === "READY" && "Sponge Ready & Handed to Decor (Column 3)"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#71594D]">Next Station:</span>
                <span className="bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full border border-emerald-300">
                  Decor Board
                </span>
              </div>
            </div>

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
                Step 1: Pan Prep
              </span>
              <span className={status === "IN_OVEN" ? "text-[#4C0816]" : ""}>
                Step 2: Oven Baking
              </span>
              <span className={status === "READY" ? "text-[#2D6A4F]" : ""}>
                Step 3: Staging &amp; Decor
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-[#7A3E2D]/20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={handleStartOven}
            className="min-h-[58px] bg-[#4C0816] hover:bg-[#280006] text-white rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 px-4"
          >
            <Flame className="w-5 h-5 text-[#FFDEA4]" />
            <span>Start Baking (Put in Oven) ➔</span>
          </button>

          <button
            type="button"
            onClick={handleFinishOven}
            className="min-h-[58px] bg-[#FFDEA4] hover:bg-[#ffd180] text-[#280006] rounded-xl font-bold text-xs shadow-sm active:translate-y-0.5 transition-all flex items-center justify-center gap-2 px-4 border border-amber-300"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-800" />
            <span>Baking Done → To Decor ➔</span>
          </button>

          <button
            type="button"
            onClick={handleReportIssue}
            className="min-h-[58px] bg-red-50 hover:bg-red-100 text-[#BA1A1A] border border-red-200 rounded-xl font-bold text-xs shadow-xs active:translate-y-0.5 transition-all flex items-center justify-center gap-2 px-4 md:col-span-2 lg:col-span-1"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Report Issue to Sales Desk</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between text-[#71594D] text-[11px] mt-4 px-2 gap-2 text-center sm:text-left">
          <span>
            * Action 1 moves ticket to &apos;In The Oven&apos; &amp; updates customer live tracking to &apos;Baking in Oven&apos;.
          </span>
          <span>
            * Action 2 archives sponge prep &amp; stages cake to Decorator Bay 2.
          </span>
        </div>
      </div>
    </div>
  );
}
