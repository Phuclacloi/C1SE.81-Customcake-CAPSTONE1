"use client";

import React from "react";

export interface CapacityAlertBannerProps {
  readonly isVisible: boolean;
  readonly onDismiss: () => void;
  readonly className?: string;
}

export default function CapacityAlertBanner({
  isVisible,
  onDismiss,
  className = "",
}: CapacityAlertBannerProps) {
  if (!isVisible) return null;

  return (
    <div
      id="capacityBanner"
      className={`w-full bg-[#fddccc] text-[#785f53] px-4 md:px-8 py-2.5 transition-all duration-300 border-b border-[#dac1c1]/40 ${className}`}
    >
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3 text-center md:text-left">
        <div className="flex items-center gap-2 mx-auto md:mx-0">
          <span
            className="material-symbols-outlined text-[18px] text-[#280006]"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            info
          </span>
          <p className="text-[13px] md:text-sm font-medium text-[#544243]">
            Our ovens are at full capacity for today. Please select tomorrow or later for cake delivery!
          </p>
        </div>
        <button
          type="button"
          aria-label="Dismiss alert"
          onClick={onDismiss}
          className="text-[#785f53] hover:text-[#280006] p-1 flex items-center justify-center transition-colors rounded hover:bg-black/5"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>
    </div>
  );
}
