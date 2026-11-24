"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Phone, User, Clock, AlertTriangle, Eye, Layers, FileText, Mail } from "lucide-react";
import { normalizeNFC, removeVietnameseTones, formatEnglishCakeTitle } from "./types";

export interface DrawerTierSpec {
  tierNumber: number;
  panDiameterCm: number;
  flavor: string;
  layersCount: number;
}

export interface OrderDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  orderCode: string;
  cakeTitle: string;
  customerName: string;
  customerPhone?: string;
  dueTime: string;
  statusBadge?: React.ReactNode;
  sketchUrl?: string;
  tiers?: DrawerTierSpec[];
  specs?: string[];
  boardLettering?: {
    text: string;
    style?: string;
  };
  accents?: string;
  customerNote?: string;
  internalNote?: string;
  actionButton?: React.ReactNode;
}

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({
  isOpen,
  onClose,
  orderCode,
  cakeTitle,
  customerName,
  customerPhone,
  dueTime,
  statusBadge,
  sketchUrl,
  tiers,
  specs,
  boardLettering,
  accents,
  customerNote,
  internalNote,
  actionButton,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const [sendingApology, setSendingApology] = useState(false);
  const [apologyFeedback, setApologyFeedback] = useState<string | null>(null);

  useEffect(() => {
    setApologyFeedback(null);
  }, [orderCode, isOpen]);

  const handleSendDelayApology = async () => {
    setSendingApology(true);
    setApologyFeedback(null);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:8000/api/v1";
      const cleanCode = encodeURIComponent(orderCode.replace("#", "").trim());
      const res = await fetch(`${apiBase}/sales/orders/${cleanCode}/send-delay-apology`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actor_role: "PRODUCTION" }),
      });
      const json = await res.json();
      if (res.ok && json?.status === 1) {
        setApologyFeedback(`Sent apology email to ${json.data?.recipient_email || "customer"}!`);
      } else {
        setApologyFeedback(json?.detail || json?.message || "Could not send apology email.");
      }
    } catch {
      setApologyFeedback("Network error while sending delay apology email.");
    } finally {
      setSendingApology(false);
    }
  };

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in drawer */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Order details for ${orderCode}`}
        className="fixed top-0 right-0 h-full w-[420px] max-w-[90vw] bg-[#FFF8F4] text-[#280006] shadow-2xl z-50 flex flex-col border-l border-[#EAD8CE] animate-in slide-in-from-right duration-200"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAD8CE] bg-white">
          <div className="flex items-center gap-2.5">
            <span className="font-mono font-bold text-sm bg-[#4C0816] text-[#FFDEA4] px-2.5 py-0.5 rounded shadow-sm">
              {orderCode}
            </span>
            {statusBadge}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="p-1.5 rounded-lg text-[#7A3E2D] hover:bg-[#FBEAE1] hover:text-[#4C0816] transition-colors focus:outline-none focus:ring-2 focus:ring-[#843A24]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 divide-y divide-[#EAD8CE]/60">
          {/* Cake Title & Due Time */}
          <div className="space-y-1.5 pb-2">
            <h3 className="font-headline text-lg font-bold text-[#4C0816] leading-snug">
              {formatEnglishCakeTitle(cakeTitle)}
            </h3>
            <div className="flex items-center gap-2 text-xs text-[#7A3E2D]">
              <Clock className="w-3.5 h-3.5 text-[#B45309]" />
              <span className="font-medium text-[#280006]">Due: {normalizeNFC(dueTime)}</span>
            </div>
          </div>

          {/* Customer Details */}
          <div className="pt-3 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D]">
              Customer Information
            </h4>
            <div className="bg-white rounded-lg p-3 border border-[#EAD8CE] space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-[#7A3E2D]" />
                <span className="font-semibold text-[#280006]">{removeVietnameseTones(customerName)}</span>
              </div>
              {customerPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#7A3E2D]" />
                  <a
                    href={`tel:${customerPhone.replace(/\s+/g, "")}`}
                    className="text-[#843A24] font-mono hover:underline hover:text-[#4C0816]"
                    title="Call customer directly"
                  >
                    {customerPhone}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Concept Sketch (if available) */}
          {sketchUrl && (
            <div className="pt-3 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D] flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[#7A3E2D]" />
                Concept Sketch & Reference
              </h4>
              <div className="relative rounded-lg overflow-hidden border border-[#EAD8CE] bg-[#FBEAE1] aspect-[4/3] flex items-center justify-center">
                <img
                  src={sketchUrl}
                  alt={`Design sketch for ${orderCode}`}
                  onError={(e) => {
                    e.currentTarget.src = "/images/cakes/cake_001_15789855.jpg";
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Tier Specifications */}
          {tiers && tiers.length > 0 && (
            <div className="pt-3 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#7A3E2D]" />
                Tier Specifications ({tiers.length} {tiers.length === 1 ? "Tier" : "Tiers"})
              </h4>
              <div className="space-y-2">
                {tiers.map((t) => (
                  <div
                    key={t.tierNumber}
                    className="bg-white rounded-lg p-2.5 border border-[#EAD8CE] text-xs flex justify-between items-center"
                  >
                    <div>
                      <span className="font-bold text-[#4C0816]">Tier {t.tierNumber}</span>:{" "}
                      <span className="font-semibold">{t.panDiameterCm}cm pan</span>
                      <p className="text-[11px] text-[#7A3E2D]">{normalizeNFC(t.flavor)}</p>
                    </div>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#FBEAE1] font-mono font-medium text-[#4C0816]">
                      {t.layersCount} layers
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Plain Specs List (Decorator) */}
          {specs && specs.length > 0 && (
            <div className="pt-3 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#7A3E2D]" />
                Technical Specifications
              </h4>
              <ul className="bg-white rounded-lg p-3 border border-[#EAD8CE] space-y-1.5 text-xs text-[#280006]">
                {specs.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#843A24] font-bold">•</span>
                    <span>{normalizeNFC(s)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Board Lettering (Decorator) */}
          {boardLettering && boardLettering.text && (
            <div className="pt-3 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D]">
                Board Lettering
              </h4>
              <div className="bg-white rounded-lg p-3 border border-[#EAD8CE] text-xs space-y-1">
                <p className="font-bold text-[#4C0816] italic text-sm">
                  {normalizeNFC(boardLettering.text)}
                </p>
                {boardLettering.style && (
                  <p className="text-[11px] text-[#7A3E2D]">
                    Style: {normalizeNFC(boardLettering.style)}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Accents / Add-ons */}
          {accents && (
            <div className="pt-3 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D]">
                Accents & Toppers
              </h4>
              <p className="bg-white rounded-lg p-2.5 border border-[#EAD8CE] text-xs text-[#280006]">
                {normalizeNFC(accents)}
              </p>
            </div>
          )}

          {/* Customer Note */}
          {customerNote && (
            <div className="pt-3 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#B45309] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" />
                Customer Special Request
              </h4>
              <div className="bg-amber-50/80 rounded-lg p-3 border border-amber-200 text-xs text-amber-950 font-medium">
                {normalizeNFC(customerNote)}
              </div>
            </div>
          )}

          {/* Internal Front Desk Note */}
          {internalNote && (
            <div className="pt-3 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#7A3E2D] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#7A3E2D]" />
                Front Desk Note
              </h4>
              <div className="bg-white rounded-lg p-3 border border-[#EAD8CE] text-xs text-[#555]">
                {normalizeNFC(internalNote)}
              </div>
            </div>
          )}
          {/* Delay Care Apology Email Trigger */}
          <div className="pt-3 space-y-2">
            <div className="rounded-xl border border-pink-200 bg-[#FFF0F6] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#9D174D] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#9D174D]" />
                  Running Late? Notify Customer
                </span>
                <button
                  type="button"
                  disabled={sendingApology}
                  onClick={handleSendDelayApology}
                  className="px-3 py-1 rounded-full bg-[#9D174D] hover:bg-[#831843] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {sendingApology ? "Sending..." : "Send Delay Apology"}
                </button>
              </div>
              {apologyFeedback && (
                <p className="text-[11px] font-semibold text-[#2D6A4F]">{apologyFeedback}</p>
              )}
            </div>
          </div>
        </div>

        {/* Drawer Bottom Actions */}
        <div className="p-4 border-t border-[#EAD8CE] bg-white flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#EAD8CE] text-[#7A3E2D] hover:bg-[#FBEAE1] transition-colors"
          >
            Close
          </button>
          {actionButton}
        </div>
      </div>
    </>
  );
};
