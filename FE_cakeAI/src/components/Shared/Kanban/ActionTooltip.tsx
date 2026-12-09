"use client";

import React, { useState, useRef, useEffect } from "react";

export interface ActionTooltipProps {
  label: string;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  align?: "center" | "start" | "end";
  className?: string;
}

export default function ActionTooltip({
  label,
  children,
  side = "top",
  align = "end",
  className = "",
}: ActionTooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Position classes
  let positionClass = "";
  if (side === "top") {
    positionClass = "bottom-full mb-1.5";
  } else if (side === "bottom") {
    positionClass = "top-full mt-1.5";
  } else if (side === "left") {
    positionClass = "right-full mr-1.5 top-1/2 -translate-y-1/2";
  } else if (side === "right") {
    positionClass = "left-full ml-1.5 top-1/2 -translate-y-1/2";
  }

  // Alignment classes for top/bottom
  let alignClass = "";
  if (side === "top" || side === "bottom") {
    if (align === "end") {
      alignClass = "right-0";
    } else if (align === "start") {
      alignClass = "left-0";
    } else {
      alignClass = "left-1/2 -translate-x-1/2";
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center justify-center ${className}`}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onFocus={() => setIsOpen(true)}
      onBlur={() => setIsOpen(false)}
    >
      {children}
      {isOpen && (
        <div
          role="tooltip"
          className={`absolute ${positionClass} ${alignClass} z-50 px-2 py-1 text-[11px] font-medium text-[#FFF8F4] bg-[#280006] rounded-md shadow-lg border border-[#C9A45C]/40 whitespace-nowrap pointer-events-none animate-in fade-in zoom-in-95 duration-150`}
        >
          {label}
        </div>
      )}
    </div>
  );
}
