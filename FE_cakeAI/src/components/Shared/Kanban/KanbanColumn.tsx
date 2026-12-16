"use client";

import React from "react";
import { Search, X, ChevronDown, ChevronUp } from "lucide-react";
import { formatOrderCount } from "./types";

interface KanbanColumnProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  count: number;
  badgeClass?: string;
  filterValue: string;
  onFilterChange: (val: string) => void;
  filterPlaceholder?: string;
  isDraggingOver: boolean;
  dropPlaceholderText?: string;
  emptyStateText: string;
  emptyStateSubtext?: string;
  emptyStateIcon?: React.ReactNode;
  onDragEnter?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  hasMoreThanEight?: boolean;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  totalTaskCount?: number;
  isDropDisabled?: boolean;
  children: React.ReactNode;
}

export default function KanbanColumn({
  id,
  icon,
  title,
  subtitle,
  count,
  badgeClass = "bg-[#4C0816] text-[#FFDEA4]",
  filterValue,
  onFilterChange,
  filterPlaceholder = "Filter by order ID or cake name…",
  isDraggingOver,
  dropPlaceholderText = "Drop card here to update stage",
  emptyStateText,
  emptyStateSubtext,
  emptyStateIcon,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  hasMoreThanEight = false,
  isExpanded = false,
  onToggleExpand,
  totalTaskCount = 0,
  isDropDisabled = false,
  children,
}: KanbanColumnProps) {
  // If title has parentheses and no subtitle is passed, split gracefully to prevent truncation
  let mainTitle = title;
  let parsedSubtitle = subtitle;
  if (!subtitle && title.includes("(") && title.includes(")")) {
    const match = title.match(/^(.*?)\s*(\(.*?\))$/);
    if (match) {
      mainTitle = match[1];
      parsedSubtitle = match[2];
    }
  }

  return (
    <section
      id={id}
      onDragEnter={isDropDisabled ? undefined : onDragEnter}
      onDragOver={isDropDisabled ? (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "none"; } : onDragOver}
      onDragLeave={isDropDisabled ? undefined : onDragLeave}
      onDrop={onDrop}
      className={`w-full h-full min-h-0 bg-[#FFF8F4] rounded-2xl p-2.5 sm:p-3 shadow-2xs border flex flex-col overflow-hidden transition-all ${
        isDropDisabled
          ? "opacity-60 border border-[#7A3E2D]/20 cursor-not-allowed select-none"
          : isDraggingOver
          ? "border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] ring-4 ring-[#FFDEA4]/50 scale-[1.005]"
          : "border border-[#7A3E2D]/20"
      }`}
    >
      {/* Sticky Column Header with Title, Count Badge and Filter */}
      <div className="shrink-0 pb-2 mb-2 border-b border-[#7A3E2D]/15 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-1.5 min-w-0">
            <div className="mt-0.5 shrink-0 text-[#4C0816]">{icon}</div>
            <div className="min-w-0">
              <h2 className="font-headline font-bold text-sm text-[#4C0816] leading-tight">
                {mainTitle}
              </h2>
              {parsedSubtitle && (
                <span className="text-[11px] text-[#71594D] font-medium block leading-none mt-0.5">
                  {parsedSubtitle}
                </span>
              )}
            </div>
          </div>

          <span
            className={`px-2 py-0.5 rounded-full font-bold text-[11px] shadow-2xs tabular-nums shrink-0 whitespace-nowrap ${badgeClass}`}
            aria-label={`${count} orders in this column`}
          >
            {formatOrderCount(count)}
          </span>
        </div>

        {/* Quick Search Input */}
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#71594D]/60 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={filterValue}
            onChange={(e) => onFilterChange(e.target.value)}
            placeholder={filterPlaceholder}
            aria-label={filterPlaceholder}
            className="w-full pl-8 pr-6 py-1 text-[11px] rounded-lg bg-white border border-[#7A3E2D]/20 focus:outline-none focus:ring-1 focus:ring-[#4C0816] text-[#1D1B19] placeholder:text-[#71594D]/60"
          />
          {filterValue && (
            <button
              type="button"
              onClick={() => onFilterChange("")}
              aria-label="Clear filter"
              className="absolute right-1.5 top-1.5 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Kanban Ghost Drop Placeholder when dragging over */}
      {isDraggingOver && (
        <div className="shrink-0 mb-2 p-3 rounded-xl border-2 border-dashed border-[#C9A45C] bg-[#FFF8F4] flex items-center justify-center gap-2 animate-pulse text-xs text-[#4C0816] font-bold">
          <span>{dropPlaceholderText}</span>
        </div>
      )}

      {/* Scrollable Tasks List with Custom Thin Scrollbar & Fixed Gap */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 flex flex-col gap-2.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#7A3E2D]/40">
        {count === 0 && !isDraggingOver ? (
          <div className="p-4 text-center text-xs text-[#71594D] bg-white/70 rounded-xl border border-dashed border-[#7A3E2D]/20 flex flex-col items-center justify-center gap-1 my-auto">
            {emptyStateIcon}
            <span className="font-semibold text-[#4C0816]">{emptyStateText}</span>
            {emptyStateSubtext && (
              <span
                className="text-[11px] text-[#71594D] max-w-[240px] text-center [text-wrap:balance]"
                style={{ textWrap: "balance" }}
              >
                {emptyStateSubtext}
              </span>
            )}
          </div>
        ) : (
          children
        )}

        {/* Load More Button when > 8 tasks */}
        {hasMoreThanEight && onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            className="w-full py-1.5 px-2 mt-1 rounded-lg bg-white border border-[#7A3E2D]/20 text-[11px] font-bold text-[#4C0816] hover:bg-[#F3EDE9] flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 focus:outline-none focus:ring-1 focus:ring-[#4C0816]"
          >
            {isExpanded ? (
              <>
                <span>Collapse (Show 8 orders)</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Show {totalTaskCount - 8} more orders</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
