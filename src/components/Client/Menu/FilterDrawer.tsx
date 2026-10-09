"use client";

import React, { useEffect, useState } from "react";
import Icon from "@/components/Common/Icon";
import { FilterState, MainCategoryType } from "./types";
import { MAIN_CATEGORIES } from "./menuData";

export interface FilterDrawerProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly filterState: FilterState;
  readonly onApply: (newState: FilterState) => void;
  readonly onClearAll: () => void;
}

export default function FilterDrawer({
  isOpen,
  onClose,
  filterState,
  onApply,
  onClearAll,
}: FilterDrawerProps) {
  // Local draft state while drawer is open
  const [draftState, setDraftState] = useState<FilterState>(filterState);

  // Sync draft with current filter state whenever drawer opens
  useEffect(() => {
    if (isOpen) {
      setDraftState(filterState);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, filterState]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const selectCategory = (cat: MainCategoryType) => {
    setDraftState((prev) => ({
      ...prev,
      mainCategory: cat,
    }));
  };

  const handleApply = () => {
    onApply(draftState);
    onClose();
  };

  const handleClear = () => {
    const cleared: FilterState = {
      mainCategory: "All",
      maxPrice: 1000000,
    };
    setDraftState(cleared);
    onClearAll();
    onClose();
  };

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 transition-all duration-300 ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      {/* 1. Backdrop Blur Scrim */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[#280006]/40 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* 2. Slide-out Drawer Surface Panel */}
      <div
        className={`absolute top-0 right-0 bottom-0 w-full max-w-md bg-white shadow-[0_0_40px_rgba(76,8,22,0.2)] flex flex-col transition-transform duration-300 ease-out z-10 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="h-20 px-6 flex items-center justify-between bg-[#F3EDE9] border-b-[1.5px] border-[#7A3E2D]/20 shrink-0">
          <div className="flex items-center gap-2">
            <Icon name="tune" className="text-[#4C0816] text-[24px]" />
            <h3 className="font-headline font-bold text-[#4C0816] text-lg">
              Filter Bakery Menu
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close filters"
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#544243] hover:bg-[#EDCDBE]/50 transition-colors cursor-pointer"
          >
            <Icon name="close" className="text-[22px]" />
          </button>
        </div>

        {/* Scrollable Filter Categories */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section 1: Main Bakery Categories (matching Home dropdown) */}
          <fieldset className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Icon name="category" className="text-[#4C0816] text-[18px]" />
              <legend className="font-headline text-base font-bold text-[#280006]">
                Bakery Categories
              </legend>
            </div>
            <div className="space-y-2">
              {MAIN_CATEGORIES.map((cat) => {
                const isSelected = draftState.mainCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => selectCategory(cat.value)}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer text-xs ${
                      isSelected
                        ? "bg-[#fddccc]/80 border-[#7A3E2D] text-[#4C0816] font-bold shadow-sm"
                        : "bg-[#FFF8F4]/50 border-[#7A3E2D]/15 text-[#544243] hover:border-[#4C0816]/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                          isSelected
                            ? "bg-[#4C0816] text-white"
                            : "bg-[#F3EDE9] text-[#4C0816]"
                        }`}
                      >
                        <Icon name={cat.icon} className="text-[18px]" />
                      </div>
                      <span className="text-sm font-semibold">{cat.label}</span>
                    </div>
                    {isSelected && (
                      <Icon name="check" className="text-[#4C0816] text-[18px]" />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="w-full h-px bg-[#7A3E2D]/15" />

          {/* Section 2: Price Range (Min: 0 VND, Max: 1,000,000 VND) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-headline text-base font-bold text-[#280006]">
                Price Range
              </span>
              <span className="text-sm font-bold text-[#4C0816] tabular-nums">
                Max {draftState.maxPrice.toLocaleString("vi-VN")} VND
              </span>
            </div>
            <div className="pt-2 px-1">
              <input
                type="range"
                min="0"
                max="1000000"
                step="25000"
                value={draftState.maxPrice}
                onChange={(e) =>
                  setDraftState((prev) => ({
                    ...prev,
                    maxPrice: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#4C0816] cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-[#71594D] font-medium">
              <span className="px-2 py-0.5 rounded bg-[#F3EDE9] border border-[#7A3E2D]/15">
                0 VND
              </span>
              <span className="px-2 py-0.5 rounded bg-[#F3EDE9] border border-[#7A3E2D]/15">
                1,000,000 VND
              </span>
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-6 bg-[#F3EDE9] flex items-center gap-3 border-t-[1.5px] border-[#7A3E2D]/20 shrink-0">
          <button
            type="button"
            onClick={handleClear}
            className="flex-1 h-12 rounded-full bg-white text-[#4C0816] font-bold text-sm border border-[#7A3E2D]/30 hover:bg-[#F9F2EE] transition-colors cursor-pointer"
          >
            Clear All
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 h-12 rounded-full bg-[#4C0816] text-white font-bold text-sm shadow-[0_2px_0_#280006] hover:bg-[#280006] transition-all cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
