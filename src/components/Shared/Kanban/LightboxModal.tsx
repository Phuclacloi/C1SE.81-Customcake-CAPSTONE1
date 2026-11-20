"use client";

import React, { useEffect, useState, useCallback } from "react";
import { X, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { normalizeNFC, formatEnglishCakeTitle } from "./types";

export interface LightboxPhotoItem {
  url: string;
  label: string; // e.g. "1. Turntable QA" or "2. Packaged Box QA"
}

export interface LightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderCode: string;
  cakeTitle?: string;
  approvedAt?: string;
  photos: LightboxPhotoItem[];
  initialIndex?: number;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({
  isOpen,
  onClose,
  orderCode,
  cakeTitle,
  approvedAt,
  photos,
  initialIndex = 0,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    setCurrentIndex(initialIndex);
  }, [initialIndex, isOpen]);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  }, [photos.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  }, [photos.length]);

  // Keyboard navigation: Escape, ArrowLeft, ArrowRight
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      } else if (e.key === "ArrowRight") {
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext]);

  if (!isOpen || photos.length === 0) return null;

  const currentPhoto = photos[currentIndex] || photos[0];

  // Format QA timestamp if available: "Passed QA at 22:59" or date if not today
  const formatQATime = (raw?: string) => {
    if (!raw) return null;
    try {
      const date = new Date(raw);
      if (isNaN(date.getTime())) {
        return raw;
      }
      const now = new Date();
      const isToday =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();

      const timeStr = date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });

      if (isToday) {
        return `Passed QA at ${timeStr}`;
      } else {
        const dateStr = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        return `Passed QA at ${timeStr} on ${dateStr}`;
      }
    } catch {
      return raw;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`QA Photo Inspection for ${orderCode}`}
      className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 md:p-6 backdrop-blur-md select-none animate-in fade-in duration-200"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between text-white border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <span className="font-mono font-bold bg-[#FFDEA4] text-[#4C0816] px-2.5 py-1 rounded text-sm shadow">
            {orderCode}
          </span>
          <div>
            <h4 className="font-headline text-base font-semibold text-white">
              {cakeTitle ? formatEnglishCakeTitle(cakeTitle) : "QA Inspection Certificate"}
            </h4>
            <div className="flex items-center gap-2 text-xs text-stone-400">
              <span className="font-medium text-emerald-400">
                {formatQATime(approvedAt) || "Verified by Decorator Station"}
              </span>
              <span>•</span>
              <span>
                Photo {currentIndex + 1} of {photos.length}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview (Escape)"
          className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#FFDEA4]"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
        {/* Navigation Arrow Left */}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous photo (Arrow Left)"
            className="absolute left-2 md:left-6 z-10 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#FFDEA4]"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* The Photo */}
        <div className="max-w-full max-h-full flex flex-col items-center justify-center p-2">
          <img
            src={currentPhoto.url}
            alt={currentPhoto.label}
            onError={(e) => {
              const isBox = currentIndex === 1 || currentPhoto.label.toLowerCase().includes("box");
              const fallback = isBox
                ? "/images/cakes/cake_luxury_gift_packaging_box.jpg"
                : "/images/cakes/cake_001_15789855.jpg";
              const cloudFallback = isBox
                ? "https://images.unsplash.com/photo-1558301211-0d8c8ddee6ec?w=800"
                : "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800";
              const target = e.currentTarget;
              if (target.src !== fallback && !target.src.endsWith(fallback)) {
                target.src = fallback;
              } else if (target.src !== cloudFallback) {
                target.src = cloudFallback;
              }
            }}
            className="max-h-[75vh] max-w-[90vw] object-contain rounded-md shadow-2xl transition-transform duration-200"
          />
          <div className="mt-3 px-3 py-1 bg-black/70 backdrop-blur-sm rounded-full text-xs font-semibold tracking-wide text-[#FFDEA4] border border-[#FFDEA4]/30">
            {currentPhoto.label}
          </div>
        </div>

        {/* Navigation Arrow Right */}
        {photos.length > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next photo (Arrow Right)"
            className="absolute right-2 md:right-6 z-10 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/20 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#FFDEA4]"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {photos.length > 1 && (
        <div className="flex items-center justify-center gap-3 pt-3 border-t border-white/10">
          {photos.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`relative rounded-md overflow-hidden border-2 transition-all w-16 h-16 ${
                idx === currentIndex
                  ? "border-[#FFDEA4] scale-105 ring-2 ring-[#FFDEA4]/50"
                  : "border-transparent opacity-50 hover:opacity-100"
              }`}
            >
              <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
              <div className="absolute bottom-0 inset-x-0 bg-black/70 text-[9px] text-center text-white truncate py-0.5">
                {idx === 0 ? "Turntable" : "Box"}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
