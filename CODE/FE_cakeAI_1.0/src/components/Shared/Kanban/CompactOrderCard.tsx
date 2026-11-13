"use client";

import React, { useRef } from "react";
import { GripVertical, FileText, Clock, Flame, User } from "lucide-react";
import { normalizeNFC, formatDueTime, removeVietnameseTones, formatEnglishCakeTitle } from "./types";
import DueBadge from "./DueBadge";

export interface CompactOrderCardProps {
  id: string;
  orderCode: string;
  dueTime: string;
  dueTagType?: "overdue" | "urgent" | "normal" | "secondary";
  cakeTitle: string;
  customerName: string;
  specChip: string;
  fullSpecsTooltip?: string;
  customerNote?: string;
  imageUrl?: string;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onClickCard: () => void;
  actionButton?: React.ReactNode;
  ovenCountdown?: {
    remainingSeconds: number;
    formattedTime: string;
    isOverdue: boolean;
    tooltip?: string;
  };
  extraBadges?: React.ReactNode;
}

export default function CompactOrderCard({
  id,
  orderCode,
  dueTime,
  dueTagType = "normal",
  cakeTitle,
  customerName,
  specChip,
  fullSpecsTooltip,
  customerNote,
  imageUrl,
  isDragging = false,
  onDragStart,
  onDragEnd,
  onClickCard,
  actionButton,
  ovenCountdown,
  extraBadges,
}: CompactOrderCardProps) {
  const dragStartPos = useRef<{ x: number; y: number } | null>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    dragStartPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleClick = (e: React.MouseEvent) => {
    if (dragStartPos.current) {
      const dx = Math.abs(e.clientX - dragStartPos.current.x);
      const dy = Math.abs(e.clientY - dragStartPos.current.y);
      // If moved more than 5px, treat as drag and do not trigger click
      if (dx > 5 || dy > 5) {
        return;
      }
    }
    onClickCard();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClickCard();
    }
  };

  const normalizedTitle = formatEnglishCakeTitle(cakeTitle);
  const normalizedCustomer = removeVietnameseTones(customerName);

  return (
    <div
      key={id}
      tabIndex={0}
      role="button"
      aria-label={`Order ticket ${orderCode}: ${normalizedTitle} for ${normalizedCustomer}`}
      draggable={!!onDragStart}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`shrink-0 w-full bg-[#FFFFFF] rounded-xl p-2 sm:p-2.5 shadow-2xs border transition-all cursor-pointer relative select-none flex flex-col justify-between gap-1 group min-h-[74px] h-auto focus:outline-none focus:ring-2 focus:ring-[#4C0816] ${
        isDragging
          ? "opacity-40 scale-95 border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4]"
          : "border-[#7A3E2D]/20 hover:border-[#7A3E2D] hover:shadow-md hover:-translate-y-0.5"
      }`}
    >
      {/* Hàng 1: ID, badge trạng thái/deadline, Bake overdue (cột Oven), Handle ml-auto shrink-0 */}
      <div className="flex items-center flex-wrap gap-1.5 leading-none shrink-0">
        <span className="bg-[#4C0816] text-[#FFDEA4] text-[12px] font-mono font-bold px-2 py-0.5 rounded shadow-2xs shrink-0 whitespace-nowrap">
          {orderCode}
        </span>

        <DueBadge rawDue={dueTime} dueTagType={dueTagType} />

        {extraBadges}

        {/* Oven countdown / Bake overdue chip on Row 1 alongside status badges */}
        {ovenCountdown && (
          <span
            suppressHydrationWarning
            className={`text-[12px] font-mono font-bold px-2 py-0.5 rounded border flex items-center gap-1 shrink-0 whitespace-nowrap ${
              ovenCountdown.isOverdue
                ? "bg-[#BA1A1A] text-white border-[#93000A] shadow-xs animate-pulse font-bold"
                : "bg-amber-50 text-[#B45309] border-amber-200"
            }`}
            title={ovenCountdown.tooltip || (ovenCountdown.isOverdue ? "Bake time overdue" : "Oven time remaining")}
          >
            <Flame className="w-3 h-3 shrink-0" />
            <span suppressHydrationWarning>{ovenCountdown.formattedTime}</span>
          </span>
        )}

        {/* Accessible Drag Handle: ml-auto shrink-0 (chỉ ở cột có handle) */}
        {onDragStart && (
          <div
            className="ml-auto p-1 text-[#C9A45C] group-hover:text-[#4C0816] cursor-grab active:cursor-grabbing shrink-0 transition-colors"
            title="Drag card to transfer across Kanban stages"
            aria-label="Drag handle to reorder ticket"
          >
            <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Hàng 2: Title & optional thumbnail */}
      <div className="flex items-center gap-2 py-0.5 min-w-0">
        {imageUrl && (
          <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-[#7A3E2D]/20 bg-[#F3EDE9]">
            <img
              src={imageUrl}
              alt={normalizedTitle}
              onError={(e) => {
                e.currentTarget.src = "/images/cakes/cake_001_15789855.jpg";
              }}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3
            className="font-headline text-[13px] font-bold text-[#280006] leading-snug min-w-0 line-clamp-2"
            title={normalizedTitle}
          >
            {normalizedTitle}
          </h3>
        </div>
      </div>

      {/* Hàng 3: Trái: customer (icon + tên, muted) + chips + note. Phải: Action button shrink-0 ml-auto */}
      <div className="flex items-center flex-wrap gap-1.5 pt-1 border-t border-[#7A3E2D]/10 shrink-0 text-xs">
        {/* Customer: icon user nhỏ + tên, muted */}
        <span
          className="inline-flex items-center gap-1 text-[12px] text-[#71594D] font-normal leading-none shrink-0"
          title={`Customer: ${normalizedCustomer}`}
        >
          <User className="w-3 h-3 text-[#71594D] shrink-0" aria-hidden="true" />
          <span className="text-[#280006] font-medium">{normalizedCustomer}</span>
        </span>

        {/* Chips + Note icon (cạnh chips): hiển thị đủ nội dung, không truncate, wrap tự nhiên */}
        <div className="inline-flex items-center gap-1 shrink-0">
          <span
            className="inline-block text-[12px] bg-[#FFF8F4] hover:bg-[#FBEFE9] border border-[#7A3E2D]/20 text-[#5C4033] px-2 py-0.5 rounded font-mono font-semibold cursor-default transition-colors whitespace-normal"
            title={fullSpecsTooltip || specChip}
          >
            {specChip}
          </span>

          {/* Customer Note icon (cạnh chips) */}
          {customerNote && (
            <span
              className="text-[#B45309] bg-amber-50 border border-amber-200 p-0.5 rounded cursor-help shrink-0"
              title="Customer note"
              aria-label="Customer note present"
              onClick={(e) => {
                e.stopPropagation();
                onClickCard();
              }}
            >
              <FileText className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
            </span>
          )}
        </div>

        {/* Phải: Action button shrink-0 ml-auto */}
        {actionButton && (
          <div className="shrink-0 ml-auto">
            {actionButton}
          </div>
        )}
      </div>
    </div>
  );
}
