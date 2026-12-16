"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Layer, Line, Rect, Stage } from "react-konva";
import type Konva from "konva";
import Icon from "@/components/Common/Icon";
import {
  buildCakeMoldLayout,
  CakeShape,
  CanvasViewMode,
  shadeHex,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from "./moldGeometry";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  panBy,
  screenToWorld,
  useViewport,
  zoomAt,
} from "./useViewport";
import {
  DrawToolKind,
  exportSketchSnapshotPng,
  shouldAppendPoint,
  VectorStroke,
} from "./strokeStore";
import { analyzeSketchQuality, SketchQualityVerdict } from "./sketchQuality";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface PaletteColorOption {
  name: string;
  hex: string;
  dotColor?: string;
  border?: string;
}

export interface SpongeOption {
  id: string;
  name: string;
  surcharge: number;
}

export interface SketchTierOption {
  id?: string;
  tiers: 1 | 2;
  label: string;
  surchargePrice: number;
}

export interface SketchSizeOption {
  cm: number;
  label?: string;
  basePrice?: number;
}

export interface SketchGeneratePayload {
  shape: CakeShape;
  tiers: 1 | 2;
  bottomDiameterCm: number;
  topDiameterCm?: number;
  frostingColor: string;
  spongeFlavor: string;
  letteringText: string;
  viewMode: CanvasViewMode;
  sketchImageB64: string;
}

export interface SketchCanvasProps {
  shape: CakeShape;
  onShapeChange: (shape: CakeShape) => void;
  tiers: 1 | 2;
  onTiersChange: (tiers: 1 | 2) => void;
  tierOptions?: SketchTierOption[];
  sizeOptions?: SketchSizeOption[];
  bottomDiameterCm: number;
  onBottomDiameterChange: (cm: number) => void;
  topDiameterCm: number;
  onTopDiameterChange: (cm: number) => void;
  frostingColor: PaletteColorOption;
  onFrostingColorChange: (swatch: PaletteColorOption) => void;
  frostingPalette: PaletteColorOption[];
  frostingPriceMap?: Record<string, number>;
  spongeFlavors: SpongeOption[];
  selectedSponge: SpongeOption;
  onSpongeChange: (sponge: SpongeOption) => void;
  letteringText: string;
  onLetteringTextChange: (val: string) => void;
  isGenerating?: boolean;
  onGenerateSketch: (payload: SketchGeneratePayload) => Promise<void> | void;
  onCancelToStudio?: () => void;
}

const INK_COLORS: Array<{ name: string; nameVi: string; hex: string; border?: string }> = [
  { name: "Dark Chocolate", nameVi: "Sô-cô-la đen", hex: "#3E1B14" },
  { name: "Pine Green", nameVi: "Xanh lá thông", hex: "#1E7B42" },
  { name: "Crimson Red", nameVi: "Đỏ tươi", hex: "#D32F2F" },
  { name: "Snow White", nameVi: "Trắng tuyết", hex: "#FFFFFF", border: "#CFC3BA" },
  { name: "Sky Blue", nameVi: "Xanh da trời", hex: "#1E88E5" },
  { name: "Butter Gold", nameVi: "Vàng bơ", hex: "#D99B26" },
  { name: "Pastel Pink", nameVi: "Hồng pastel", hex: "#EC407A" },
  { name: "Mint Mint", nameVi: "Xanh bạc hà", hex: "#66BB6A" },
  { name: "Charcoal", nameVi: "Đen than", hex: "#1E1E1E" },
];

const BRUSH_SIZES = [
  { label: "S", size: 3.5 },
  { label: "M", size: 6.5 },
  { label: "L", size: 12 },
  { label: "XL", size: 20 },
];

export default function SketchCanvas({
  shape,
  onShapeChange,
  tiers,
  onTiersChange,
  tierOptions,
  sizeOptions,
  bottomDiameterCm,
  onBottomDiameterChange,
  topDiameterCm,
  onTopDiameterChange,
  frostingColor,
  onFrostingColorChange,
  frostingPalette,
  frostingPriceMap,
  spongeFlavors,
  selectedSponge,
  onSpongeChange,
  letteringText,
  onLetteringTextChange,
  isGenerating = false,
  onGenerateSketch,
  onCancelToStudio,
}: SketchCanvasProps) {
  const { locale } = useClientTranslation();
  const viewMode: CanvasViewMode = "oblique";
  const [toolMode, setToolMode] = useState<DrawToolKind>("brush");
  const [brushColor, setBrushColor] = useState<string>("#3E1B14");
  const [brushSize, setBrushSize] = useState<number>(6.5);
  const [strokes, setStrokes] = useState<VectorStroke[]>([]);
  const [redoStack, setRedoStack] = useState<VectorStroke[]>([]);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [qualityNotice, setQualityNotice] = useState<SketchQualityVerdict | null>(null);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 720,
    height: 520,
  });

  // Track active pointer gesture
  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);
  const pinchMidRef = useRef<{ x: number; y: number } | null>(null);

  const moldLayout = useMemo(
    () =>
      buildCakeMoldLayout({
        shape,
        tiers,
        bottomDiameterCm,
        topDiameterCm: tiers === 2 ? topDiameterCm : undefined,
        viewMode,
      }),
    [shape, tiers, bottomDiameterCm, topDiameterCm, viewMode]
  );

  const {
    camera,
    setCamera,
    isSpacePressed,
    fitCake,
    centerCakeOnly,
    zoomByFactor,
    panCamera,
  } = useViewport(viewportSize, moldLayout.cakeBounds);

  // Measure canvas wrapper dynamically cleanly across normal <-> expanded mode
  const prevViewportRef = useRef(viewportSize);
  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.max(320, Math.floor(rect.width));
      const nextH = Math.max(340, Math.floor(rect.height));
      setViewportSize((prev) => {
        if (prev.width === nextW && prev.height === nextH) return prev;
        return { width: nextW, height: nextH };
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isExpanded]);

  // Preserve visual focus center seamlessly whenever viewport dimensions change (e.g. Expand toggle)
  useEffect(() => {
    const prev = prevViewportRef.current;
    if (prev.width !== viewportSize.width || prev.height !== viewportSize.height) {
      const dx = (viewportSize.width - prev.width) / 2;
      const dy = (viewportSize.height - prev.height) / 2;
      setCamera((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
      prevViewportRef.current = viewportSize;
    }
  }, [viewportSize, setCamera]);

  // Escape exits fullscreen canvas cleanly
  useEffect(() => {
    if (!isExpanded) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [isExpanded]);

  // Undo / Redo hotkeys
  const handleUndo = useCallback(() => {
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const popped = prev[prev.length - 1];
      setRedoStack((r) => [...r, popped]);
      return prev.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const restored = prev[prev.length - 1];
      setStrokes((s) => [...s, restored]);
      return prev.slice(0, -1);
    });
  }, []);

  const handleClearCanvas = useCallback(() => {
    setStrokes([]);
    setRedoStack([]);
    setQualityNotice(null);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleUndo, handleRedo]);

  // Physics check for 2 tiers
  const tierDeltaCm = tiers === 2 ? bottomDiameterCm - topDiameterCm : 99;
  const isPhysicsValid = tiers === 1 || tierDeltaCm >= 4;

  // Background grid lines rendered inside world bounds
  const gridLines = useMemo(() => {
    const lines: Array<{ pts: number[]; major: boolean }> = [];
    const step = 120;
    for (let x = 0; x <= WORLD_WIDTH; x += step) {
      lines.push({ pts: [x, 0, x, WORLD_HEIGHT], major: x % 480 === 0 });
    }
    for (let y = 0; y <= WORLD_HEIGHT; y += step) {
      lines.push({ pts: [0, y, WORLD_WIDTH, y], major: y % 480 === 0 });
    }
    return lines;
  }, []);

  // Mouse wheel: cursor-centered zoom (or two-finger scroll pan if deltaX != 0 and !ctrlKey)
  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      // Trackpad two-finger slide produces deltaX or small deltas with no ctrlKey when horizontal pan is intended?
      // Users explicitly asked mouse scroll zooms at cursor, AND pan works via Hand / Space+drag / touchpad horizontal slide.
      const hasHorizontal = Math.abs(e.evt.deltaX) > 2;
      if (hasHorizontal && !e.evt.ctrlKey && !e.evt.metaKey) {
        setCamera((prev) => panBy(prev, -e.evt.deltaX, -e.evt.deltaY, viewportSize));
        return;
      }

      const direction = e.evt.deltaY > 0 ? -1 : 1;
      const stepFactor = e.evt.ctrlKey ? 1.07 : 1.14;
      setCamera((prev) =>
        zoomAt(
          prev,
          pointer,
          direction > 0 ? prev.scale * stepFactor : prev.scale / stepFactor,
          viewportSize
        )
      );
    },
    [setCamera, viewportSize]
  );

  const shouldPanNow = useCallback(
    (button: number) => toolMode === "pan" || isSpacePressed || button === 1 || button === 2,
    [toolMode, isSpacePressed]
  );

  const handleMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      if (shouldPanNow(e.evt.button)) {
        isPanningRef.current = true;
        isDrawingRef.current = false;
        lastPointerRef.current = pointer;
        return;
      }

      if (e.evt.button !== 0) return;

      const worldPt = screenToWorld(pointer, camera);
      const activeTool: "brush" | "eraser" = toolMode === "eraser" ? "eraser" : "brush";
      const newStroke: VectorStroke = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        tool: activeTool,
        color: brushColor,
        size: activeTool === "eraser" ? Math.max(brushSize * 2.2, 16) : brushSize,
        points: [worldPt.x, worldPt.y],
      };

      isDrawingRef.current = true;
      setQualityNotice(null);
      setRedoStack([]);
      setStrokes((prev) => [...prev, newStroke]);
    },
    [camera, brushColor, brushSize, shouldPanNow, toolMode]
  );

  const handleMouseMove = useCallback(
    () => {
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      if (isPanningRef.current && lastPointerRef.current) {
        const dx = pointer.x - lastPointerRef.current.x;
        const dy = pointer.y - lastPointerRef.current.y;
        lastPointerRef.current = pointer;
        setCamera((prev) => panBy(prev, dx, dy, viewportSize));
        return;
      }

      if (!isDrawingRef.current) return;
      const worldPt = screenToWorld(pointer, camera);
      setStrokes((prev) => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        if (!shouldAppendPoint(last.points, worldPt.x, worldPt.y, 1.5)) return prev;
        const updated: VectorStroke = {
          ...last,
          points: [...last.points, worldPt.x, worldPt.y],
        };
        return [...prev.slice(0, -1), updated];
      });
    },
    [camera, setCamera, viewportSize]
  );

  const handleMouseUp = useCallback(() => {
    isDrawingRef.current = false;
    isPanningRef.current = false;
    lastPointerRef.current = null;
  }, []);

  // Touch support: 1 finger draws (or pans in Pan mode), 2 fingers pinch-zoom + pan!
  const handleTouchStart = useCallback(
    (e: Konva.KonvaEventObject<TouchEvent>) => {
      const touches = e.evt.touches;
      if (touches.length === 2) {
        e.evt.preventDefault();
        isDrawingRef.current = false;
        const t1 = touches[0];
        const t2 = touches[1];
        pinchDistRef.current = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = stageWrapRef.current?.getBoundingClientRect();
        if (rect) {
          pinchMidRef.current = {
            x: (t1.clientX + t2.clientX) / 2 - rect.left,
            y: (t1.clientY + t2.clientY) / 2 - rect.top,
          };
        }
        return;
      }

      if (touches.length === 1) {
        const stage = stageRef.current;
        const pointer = stage?.getPointerPosition();
        if (!pointer) return;
        if (toolMode === "pan") {
          isPanningRef.current = true;
          lastPointerRef.current = pointer;
        } else {
          const worldPt = screenToWorld(pointer, camera);
          const activeTool: "brush" | "eraser" = toolMode === "eraser" ? "eraser" : "brush";
          isDrawingRef.current = true;
          setQualityNotice(null);
          setRedoStack([]);
          setStrokes((prev) => [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              tool: activeTool,
              color: brushColor,
              size: activeTool === "eraser" ? Math.max(brushSize * 2.2, 16) : brushSize,
              points: [worldPt.x, worldPt.y],
            },
          ]);
        }
      }
    },
    [brushColor, brushSize, camera, toolMode]
  );

  const handleTouchMove = useCallback(
    (e: Konva.KonvaEventObject<TouchEvent>) => {
      const touches = e.evt.touches;
      if (touches.length === 2 && pinchDistRef.current && pinchMidRef.current) {
        e.evt.preventDefault();
        const t1 = touches[0];
        const t2 = touches[1];
        const nextDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = stageWrapRef.current?.getBoundingClientRect();
        if (!rect) return;
        const nextMid = {
          x: (t1.clientX + t2.clientX) / 2 - rect.left,
          y: (t1.clientY + t2.clientY) / 2 - rect.top,
        };
        const ratio = nextDist / Math.max(10, pinchDistRef.current);
        const panDx = nextMid.x - pinchMidRef.current.x;
        const panDy = nextMid.y - pinchMidRef.current.y;

        setCamera((prev) => {
          const panned = panBy(prev, panDx, panDy, viewportSize);
          return zoomAt(panned, nextMid, prev.scale * ratio, viewportSize);
        });
        pinchDistRef.current = nextDist;
        pinchMidRef.current = nextMid;
        return;
      }

      if (touches.length === 1) {
        handleMouseMove();
      }
    },
    [handleMouseMove, setCamera, viewportSize]
  );

  const handleTouchEnd = useCallback(() => {
    pinchDistRef.current = null;
    pinchMidRef.current = null;
    handleMouseUp();
  }, [handleMouseUp]);

  const handleCaptureAndGenerate = useCallback(() => {
    if (!isPhysicsValid || isGenerating) return;
    const verdict = analyzeSketchQuality(strokes, locale, moldLayout.cakeBounds);
    if (!verdict.passed) {
      setQualityNotice(verdict);
      return;
    }

    setQualityNotice(null);
    const snapshotUri = exportSketchSnapshotPng(
      strokes,
      moldLayout,
      frostingColor.hex
    );
    if (isExpanded) setIsExpanded(false);
    onGenerateSketch({
      shape,
      tiers,
      bottomDiameterCm,
      topDiameterCm: tiers === 2 ? topDiameterCm : undefined,
      frostingColor: frostingColor.name,
      spongeFlavor: selectedSponge.name,
      letteringText,
      viewMode,
      sketchImageB64: snapshotUri,
    });
  }, [
    bottomDiameterCm,
    frostingColor,
    isExpanded,
    isGenerating,
    isPhysicsValid,
    letteringText,
    locale,
    moldLayout,
    onGenerateSketch,
    selectedSponge.name,
    shape,
    strokes,
    tiers,
    topDiameterCm,
    viewMode,
  ]);

  const cursorClass =
    toolMode === "pan" || isSpacePressed
      ? "cursor-grab active:cursor-grabbing"
      : toolMode === "eraser"
      ? "cursor-cell"
      : "cursor-crosshair";

  const [showSidebarInExpand, setShowSidebarInExpand] = useState(true);

  useEffect(() => {
    if (!isExpanded || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isExpanded]);

  const canvasShell = (
    <div
      className={
        isExpanded
          ? "fixed inset-0 z-[9999] w-screen h-[100dvh] flex flex-col bg-[#FDF7F0] p-3 md:p-5 overflow-hidden"
          : "space-y-4"
      }
      data-testid="sketch-canvas-shell"
    >
      {/* Expanded Top Header Bar */}
      {isExpanded && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border border-[#E8D8C3] rounded-2xl shadow-sm mb-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4C0816] text-white text-xs font-semibold">
              <Icon name="draw" className="text-[15px]" />
              {locale === "vi" ? "Bảng vẽ bánh 2D" : "2D Cake Canvas Studio"}
            </span>
            <button
              type="button"
              onClick={() => setShowSidebarInExpand((v) => !v)}
              className="px-3 py-1 rounded-full border border-[#E8D8C3] bg-[#FFF8F0] hover:bg-[#F5E8DC] text-[#4C0816] text-xs font-bold flex items-center gap-1"
            >
              <Icon name={showSidebarInExpand ? "dock_to_left" : "tune"} className="text-[14px]" />
              <span>
                {locale === "vi"
                  ? showSidebarInExpand
                    ? "Ẩn thông số"
                    : "Thông số bánh"
                  : showSidebarInExpand
                  ? "Hide Specs"
                  : "Cake Specs"}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="generate-sketch-btn"
              onClick={handleCaptureAndGenerate}
              disabled={!isPhysicsValid || isGenerating}
              className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                isPhysicsValid && !isGenerating
                  ? "bg-[#4C0816] text-white hover:bg-[#3A0611] shadow-sm"
                  : "bg-[#EAE0D5] text-[#9A8A8A] cursor-not-allowed"
              }`}
            >
              <span>
                {locale === "vi"
                  ? isGenerating
                    ? "Đang tạo mẫu bánh..."
                    : "Chụp & Tạo mẫu bánh →"
                  : isGenerating
                  ? "Rendering Concept..."
                  : "Capture & Generate Cake →"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="px-3.5 py-2 rounded-full border border-[#D8C6B8] bg-[#FFF8F0] hover:bg-[#F5E8DC] text-[#4C0816] text-xs font-bold flex items-center gap-1.5"
            >
              <Icon name="close_fullscreen" className="text-[15px]" />
              <span>{locale === "vi" ? "Thoát toàn màn hình (Esc)" : "Exit Fullscreen (Esc)"}</span>
            </button>
          </div>
        </div>
      )}

      <div
        className={
          isExpanded
            ? "grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0"
            : "grid grid-cols-1 lg:grid-cols-12 gap-5"
        }
      >
        {/* LEFT COLUMN: Cake Mold, Tiers, Size, Sponge, Lettering, Frosting */}
        {(!isExpanded || showSidebarInExpand) && (
        <div
          className={`${isExpanded ? "lg:col-span-3 overflow-y-auto pr-1" : "lg:col-span-4"} space-y-3.5`}
        >
          {/* 1. Cake Mold & Tiers */}
          <div className="bg-white border border-[#E8D8C3] rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-[#4C0816] uppercase tracking-wider flex items-center gap-1.5">
              <Icon name="layers" className="text-[15px]" />
              {locale === "vi" ? "1. Khuôn bánh & Số tầng" : "1. Cake Mold & Tiers"}
            </h3>

            {/* Tier Selector */}
            <div className="grid grid-cols-2 gap-2">
              {(tierOptions && tierOptions.length > 0
                ? tierOptions
                : ([
                    { tiers: 1 as const, label: "Single Tier", surchargePrice: 0 },
                    { tiers: 2 as const, label: "Two Tiers", surchargePrice: 20000 },
                  ])
              ).map((tOpt) => (
                <button
                  key={tOpt.id || tOpt.tiers}
                  type="button"
                  data-testid={`tier-btn-${tOpt.tiers}`}
                  onClick={() => onTiersChange(tOpt.tiers)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    tiers === tOpt.tiers
                      ? "bg-[#4C0816] text-white border-[#4C0816] shadow-sm"
                      : "bg-[#FFFBF7] text-[#5C4444] border-[#E8D8C3] hover:border-[#4C0816]/40"
                  }`}
                >
                  {tOpt.label}
                </button>
              ))}
            </div>

            {/* Shape Selector with genuine SVG silhouettes */}
            <div>
              <p className="text-[11px] font-semibold text-[#7A6363] mb-1.5">
                {locale === "vi" ? "Hình dáng khuôn bánh" : "Cake Mold Shape"}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "round", label: locale === "vi" ? "Tròn" : "Round" },
                    { id: "heart", label: locale === "vi" ? "Trái tim" : "Heart" },
                    { id: "square", label: locale === "vi" ? "Vuông" : "Square" },
                  ] as const
                ).map((item) => {
                  const active = shape === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`shape-btn-${item.id}`}
                      onClick={() => onShapeChange(item.id)}
                      className={`py-2 px-2 rounded-xl border flex flex-col items-center gap-1 text-[11px] font-bold transition-all ${
                        active
                          ? "bg-[#FFF3E6] border-[#4C0816] text-[#4C0816] shadow-xs ring-1 ring-[#4C0816]/30"
                          : "bg-white border-[#E8D8C3] text-[#6B5454] hover:border-[#4C0816]/40"
                      }`}
                    >
                      {item.id === "round" && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2" fill={active ? "#F8BBD0" : "#FDF3F5"} />
                        </svg>
                      )}
                      {item.id === "heart" && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M12 20.3C12 20.3 4 14.8 4 8.8C4 6.1 6.1 4.2 8.5 4.2C10.1 4.2 11.4 5 12 6.2C12.6 5 13.9 4.2 15.5 4.2C17.9 4.2 20 6.1 20 8.8C20 14.8 12 20.3 12 20.3Z"
                            stroke="currentColor"
                            strokeWidth="2"
                            fill={active ? "#F8BBD0" : "#FDF3F5"}
                          />
                        </svg>
                      )}
                      {item.id === "square" && (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                          <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="2" fill={active ? "#F8BBD0" : "#FDF3F5"} />
                        </svg>
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Diameter Quick-Picks + Slider Inputs + Physics Delta Check */}
            {sizeOptions && sizeOptions.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-[#7A6363] mb-1.5">
                  Atelier Sizes
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sizeOptions.map((sz) => {
                    const active = Number(bottomDiameterCm) === Number(sz.cm);
                    return (
                      <button
                        key={sz.cm}
                        type="button"
                        onClick={() => onBottomDiameterChange(sz.cm)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          active
                            ? "bg-[#4C0816] text-white border-[#4C0816]"
                            : "bg-[#FFFBF7] text-[#5C4444] border-[#E8D8C3] hover:border-[#4C0816]/40"
                        }`}
                      >
                        {sz.cm}cm
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={`grid ${tiers === 2 ? "grid-cols-2" : "grid-cols-1"} gap-2.5 pt-1`}>
              <div>
                <label className="block text-[11px] font-semibold text-[#7A6363] mb-1">
                  {tiers === 2 ? "Bottom Diameter (cm)" : "Diameter (cm)"}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="range"
                    min={
                      sizeOptions && sizeOptions.length > 0
                        ? Math.min(16, ...sizeOptions.map((s) => Number(s.cm)))
                        : 16
                    }
                    max={
                      sizeOptions && sizeOptions.length > 0
                        ? Math.max(32, ...sizeOptions.map((s) => Number(s.cm)))
                        : 32
                    }
                    step={1}
                    value={bottomDiameterCm}
                    onChange={(e) => onBottomDiameterChange(Number(e.target.value))}
                    className="w-full accent-[#4C0816]"
                  />
                  <span className="text-xs font-bold text-[#4C0816] w-11 text-right shrink-0">
                    {bottomDiameterCm}cm
                  </span>
                </div>
              </div>

              {tiers === 2 && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#7A6363] mb-1">
                    {locale === "vi" ? "Đường kính tầng trên (cm)" : "Top Diameter (cm)"}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="range"
                      min={12}
                      max={26}
                      step={2}
                      value={topDiameterCm}
                      onChange={(e) => onTopDiameterChange(Number(e.target.value))}
                      className="w-full accent-[#4C0816]"
                    />
                    <span className="text-xs font-bold text-[#4C0816] w-11 text-right shrink-0">
                      {topDiameterCm}cm
                    </span>
                  </div>
                </div>
              )}
            </div>

            {tiers === 2 && (
              <div
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 border ${
                  isPhysicsValid
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                <Icon
                  name={isPhysicsValid ? "check_circle" : "warning"}
                  className="text-[14px]"
                />
                <span>
                  {isPhysicsValid
                    ? locale === "vi"
                      ? `Chênh lệch tầng = ${tierDeltaCm}cm (≥ 4cm đạt chuẩn)`
                      : `Structural step Δ = ${tierDeltaCm}cm (≥ 4cm OK)`
                    : locale === "vi"
                    ? `Chênh lệch = ${tierDeltaCm}cm — Tầng trên cần nhỏ hơn ít nhất 4cm`
                    : `Step Δ = ${tierDeltaCm}cm — Upper tier must be ≥ 4cm smaller`}
                </span>
              </div>
            )}

            {/* Sponge Flavor */}
            <div>
              <label className="block text-[11px] font-semibold text-[#7A6363] mb-1">
                {locale === "vi" ? "Hương vị cốt bánh" : "Sponge Flavor"}
              </label>
              <select
                value={selectedSponge.id}
                onChange={(e) => {
                  const found = spongeFlavors.find((s) => s.id === e.target.value);
                  if (found) onSpongeChange(found);
                }}
                className="w-full px-3 py-2 rounded-xl border border-[#E8D8C3] bg-[#FFFBF7] text-xs font-medium text-[#3D1D1E] focus:outline-none focus:border-[#4C0816]"
              >
                {spongeFlavors.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                    {sp.surcharge > 0
                      ? ` (+${sp.surcharge.toLocaleString("en-US")} VND)`
                      : locale === "vi"
                      ? " (Đã bao gồm)"
                      : " (Included)"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2. Cake Board Lettering */}
          <div className="bg-white border border-[#E8D8C3] rounded-2xl p-4 shadow-sm space-y-2">
            <h3 className="text-xs font-bold text-[#4C0816] uppercase tracking-wider flex items-center gap-1.5">
              <Icon name="edit" className="text-[15px]" />
              {locale === "vi" ? "2. Chữ viết trên bánh" : "2. Inscription Lettering"}
            </h3>
            <input
              type="text"
              maxLength={48}
              value={letteringText}
              onChange={(e) => onLetteringTextChange(e.target.value)}
              placeholder={
                locale === "vi"
                  ? 'VD: "Chúc mừng sinh nhật" hoặc "Giáng sinh vui vẻ"'
                  : 'e.g. "Happy Birthday" or "Merry Christmas"'
              }
              className="w-full px-3 py-2 rounded-xl border border-[#E8D8C3] bg-[#FFFBF7] text-xs font-medium text-[#3D1D1E] focus:outline-none focus:border-[#4C0816]"
            />
          </div>

          {/* 3. Frosting Palette */}
          <div className="bg-white border border-[#E8D8C3] rounded-2xl p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#4C0816] uppercase tracking-wider flex items-center gap-1.5">
                <Icon name="palette" className="text-[15px]" />
                {locale === "vi" ? "3. Màu kem phủ nền" : "3. Base Frosting Tone"}
              </h3>
              <span className="text-[11px] font-semibold text-[#4C0816] tabular-nums">
                {frostingColor.name}{" "}
                <span className="text-[#7A6363]">
                  {(frostingPriceMap?.[frostingColor.name] ?? 0) > 0
                    ? `(+${(frostingPriceMap?.[frostingColor.name] ?? 0).toLocaleString("vi-VN")}₫)`
                    : locale === "vi"
                    ? "(Miễn phí)"
                    : "(Free)"}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {frostingPalette.map((swatch) => {
                const isSelected = frostingColor.name === swatch.name;
                const price = frostingPriceMap?.[swatch.name] ?? 0;
                const priceText =
                  price > 0
                    ? `+${price.toLocaleString("vi-VN")} VND`
                    : locale === "vi"
                    ? "Miễn phí (+0 VND)"
                    : "Standard (+0 VND)";
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    title={`${swatch.name} — ${priceText}`}
                    onClick={() => onFrostingColorChange(swatch)}
                    className={`w-7 h-7 rounded-full border transition-transform ${
                      isSelected
                        ? "scale-110 ring-2 ring-[#4C0816] ring-offset-2 border-[#4C0816]"
                        : "hover:scale-105 border-[#D8C6B8]"
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
            <p className="text-[10px] text-[#7A6363] leading-snug">
              {(() => {
                const freeNames = frostingPalette
                  .filter((f) => (frostingPriceMap?.[f.name] ?? 0) === 0)
                  .map((f) => f.name);
                const paidFrostings = frostingPalette.filter(
                  (f) => (frostingPriceMap?.[f.name] ?? 0) > 0
                );
                const freeText =
                  freeNames.length > 0
                    ? `Included (+0₫): ${freeNames.slice(0, 3).join(", ")}${freeNames.length > 3 ? ` +${freeNames.length - 3}` : ""}`
                    : "Select a frosting shade";
                const paidText =
                  paidFrostings.length > 0
                    ? ` · Specialty shades (+${Math.min(...paidFrostings.map((f) => frostingPriceMap?.[f.name] ?? 0)).toLocaleString("vi-VN")}₫–+${Math.max(...paidFrostings.map((f) => frostingPriceMap?.[f.name] ?? 0)).toLocaleString("vi-VN")}₫)`
                    : "";
                return `${freeText}${paidText}`;
              })()}
            </p>
          </div>

          {!isExpanded && onCancelToStudio && (
            <button
              type="button"
              onClick={onCancelToStudio}
              className="w-full py-2 text-xs font-semibold text-[#7A6363] hover:text-[#4C0816] transition-colors"
            >
              {locale === "vi" ? "← Đổi cách thiết kế khác" : "← Switch Creation Method"}
            </button>
          )}
        </div>
        )}

        {/* RIGHT COLUMN: Infinite-feel Pan/Zoom Konva Canvas & Drawing Toolbar */}
        <div
          className={`${
            isExpanded
              ? showSidebarInExpand
                ? "lg:col-span-9 min-h-0 h-full"
                : "lg:col-span-12 min-h-0 h-full"
              : "lg:col-span-8"
          } flex flex-col gap-3`}
        >
          {/* Drawing + Viewport Toolbar */}
          <div className="bg-white border border-[#E8D8C3] rounded-2xl px-3.5 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2 shrink-0">
            {/* Primary Tool Switch: Brush / Eraser / Hand Pan */}
            <div className="flex items-center gap-1 bg-[#FFF8F0] p-1 rounded-xl border border-[#E8D8C3]">
              <button
                type="button"
                data-testid="tool-brush"
                onClick={() => setToolMode("brush")}
                title={locale === "vi" ? "Cọ vẽ tự do" : "Freehand Brush"}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  toolMode === "brush"
                    ? "bg-[#4C0816] text-white shadow-xs"
                    : "text-[#5C4444] hover:bg-white"
                }`}
              >
                <Icon name="brush" className="text-[15px]" />
                <span>{locale === "vi" ? "Cọ vẽ" : "Brush"}</span>
              </button>
              <button
                type="button"
                data-testid="tool-eraser"
                onClick={() => setToolMode("eraser")}
                title={locale === "vi" ? "Chỉ xóa nét vẽ" : "Erase Ink Strokes Only"}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  toolMode === "eraser"
                    ? "bg-[#4C0816] text-white shadow-xs"
                    : "text-[#5C4444] hover:bg-white"
                }`}
              >
                <Icon name="ink_eraser" className="text-[15px]" />
                <span>{locale === "vi" ? "Tẩy" : "Eraser"}</span>
              </button>
              <button
                type="button"
                data-testid="tool-pan"
                onClick={() => setToolMode("pan")}
                title={
                  locale === "vi"
                    ? "Kéo bảng vẽ (hoặc giữ phím Space)"
                    : "Hand Tool — Pan Canvas in Any Direction (or hold Space)"
                }
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                  toolMode === "pan"
                    ? "bg-[#4C0816] text-white shadow-xs"
                    : "text-[#5C4444] hover:bg-white"
                }`}
              >
                <Icon name="pan_tool" className="text-[15px]" />
                <span>{locale === "vi" ? "Di chuyển" : "Pan"}</span>
              </button>
            </div>

            {/* Brush Sizes */}
            <div className="flex items-center gap-1">
              {BRUSH_SIZES.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => {
                    setBrushSize(b.size);
                    if (toolMode === "pan") setToolMode("brush");
                  }}
                  className={`w-7 h-7 rounded-lg text-[11px] font-bold border transition-all ${
                    Math.abs(brushSize - b.size) < 0.5
                      ? "bg-[#FFF3E6] border-[#4C0816] text-[#4C0816]"
                      : "bg-white border-[#E8D8C3] text-[#7A6363] hover:border-[#4C0816]/40"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Ink Swatches */}
            <div className="flex items-center gap-1.5">
              {INK_COLORS.map((c) => {
                const active = toolMode === "brush" && brushColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    title={locale === "vi" ? c.nameVi : c.name}
                    onClick={() => {
                      setBrushColor(c.hex);
                      setToolMode("brush");
                    }}
                    className={`w-5 h-5 rounded-full border transition-transform ${
                      active ? "scale-125 ring-2 ring-[#4C0816] ring-offset-1" : "hover:scale-110"
                    }`}
                    style={{
                      backgroundColor: c.hex,
                      borderColor: c.border || "#8C6B6E",
                    }}
                  />
                );
              })}
            </div>

            {/* Undo / Redo / Clear */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokes.length === 0}
                title={locale === "vi" ? "Hoàn tác (Ctrl+Z)" : "Undo (Ctrl+Z)"}
                className="p-1.5 rounded-lg border border-[#E8D8C3] text-[#4C0816] hover:bg-[#FFF8F0] disabled:opacity-35"
              >
                <Icon name="undo" className="text-[16px]" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                title={locale === "vi" ? "Làm lại (Ctrl+Y)" : "Redo (Ctrl+Y)"}
                className="p-1.5 rounded-lg border border-[#E8D8C3] text-[#4C0816] hover:bg-[#FFF8F0] disabled:opacity-35"
              >
                <Icon name="redo" className="text-[16px]" />
              </button>
              <button
                type="button"
                onClick={handleClearCanvas}
                disabled={strokes.length === 0}
                title={locale === "vi" ? "Xóa hết nét vẽ" : "Clear Canvas"}
                className="px-2 py-1 rounded-lg border border-[#E8D8C3] text-[11px] font-bold text-[#9A3A3A] hover:bg-red-50 disabled:opacity-35"
              >
                {locale === "vi" ? "Xóa hết" : "Clear"}
              </button>
            </div>
          </div>

          {/* Interactive Konva Stage Area */}
          <div
            ref={stageWrapRef}
            data-testid="sketch-konva-container"
            onContextMenu={(e) => e.preventDefault()}
            className={`relative border-2 border-[#E4CEBC] rounded-2xl bg-[#FFFDF9] shadow-inner overflow-hidden select-none touch-none ${
              isExpanded ? "flex-1 min-h-0" : "h-[510px] w-full"
            } ${cursorClass}`}
          >
            <Stage
              ref={stageRef}
              width={viewportSize.width}
              height={viewportSize.height}
              onWheel={handleWheel}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {/* Layer 1: Unlimited-feel Pasteboard World & Architectural Grid */}
              <Layer
                x={camera.x}
                y={camera.y}
                scaleX={camera.scale}
                scaleY={camera.scale}
                listening={false}
              >
                <Rect
                  x={0}
                  y={0}
                  width={WORLD_WIDTH}
                  height={WORLD_HEIGHT}
                  fill="#FFFDF9"
                />
                {gridLines.map((gl, idx) => (
                  <Line
                    key={idx}
                    points={gl.pts}
                    stroke={gl.major ? "#EFE2D3" : "#F7EFE6"}
                    strokeWidth={gl.major ? 1.4 : 0.8}
                  />
                ))}
              </Layer>

              {/* Layer 2: True Cake Mold Geometry (Round / Heart / Square + 1 or 2 Tiers) */}
              <Layer
                x={camera.x}
                y={camera.y}
                scaleX={camera.scale}
                scaleY={camera.scale}
                listening={false}
              >
                {/* Porcelain / Gold Cake Board */}
                <Line
                  points={moldLayout.basePlatePoints}
                  closed
                  fill="#F3E7D8"
                  stroke="#C9A45C"
                  strokeWidth={2.2}
                />

                {moldLayout.tiers.map((tier) => {
                  const wallFill = shadeHex(
                    frostingColor.hex,
                    tier.tierIndex === 0 ? -0.11 : -0.05
                  );
                  const topFill = shadeHex(
                    frostingColor.hex,
                    tier.tierIndex === 0 ? 0.05 : 0.14
                  );
                  const strokeCol = "#7D464D";

                  return (
                    <React.Fragment key={tier.tierIndex}>
                      {tier.sideWallPoints.length >= 4 && (
                        <Line
                          points={tier.sideWallPoints}
                          closed
                          fill={wallFill}
                          stroke={strokeCol}
                          strokeWidth={2.2}
                          lineJoin="round"
                        />
                      )}

                      <Line
                        points={tier.topFacePoints}
                        closed
                        fill={topFill}
                        stroke={strokeCol}
                        strokeWidth={2.2}
                        lineJoin="round"
                      />

                      <Line
                        points={tier.innerRimPoints}
                        closed
                        stroke={shadeHex(frostingColor.hex, 0.45)}
                        strokeWidth={1.6}
                        dash={[7, 6]}
                      />

                      {tier.frontCreaseLine && (
                        <Line
                          points={tier.frontCreaseLine}
                          stroke={shadeHex(strokeCol, 0.2)}
                          strokeWidth={1.5}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </Layer>

              {/* Layer 3: Vector Customer Strokes (Eraser affects ONLY strokes!) */}
              <Layer
                x={camera.x}
                y={camera.y}
                scaleX={camera.scale}
                scaleY={camera.scale}
                listening={false}
              >
                {strokes.map((s) => (
                  <Line
                    key={s.id}
                    points={s.points}
                    stroke={s.tool === "eraser" ? "#000000" : s.color}
                    strokeWidth={s.size}
                    tension={0.35}
                    lineCap="round"
                    lineJoin="round"
                    globalCompositeOperation={
                      s.tool === "eraser" ? "destination-out" : "source-over"
                    }
                  />
                ))}
              </Layer>
            </Stage>

            {/* Top-Right HUD: Zoom Controls + Fit + Center + Expand */}
            <div className="absolute top-3 right-3 flex flex-wrap items-center gap-1.5 z-10">
              <div className="flex items-center gap-1 bg-white/95 backdrop-blur border border-[#E8D8C3] rounded-full px-2 py-1 shadow-sm">
                <button
                  type="button"
                  data-testid="zoom-out-btn"
                  onClick={() => zoomByFactor(1 / 1.2)}
                  disabled={camera.scale <= MIN_ZOOM + 0.01}
                  title={locale === "vi" ? "Thu nhỏ" : "Zoom Out"}
                  className="w-6 h-6 rounded-full hover:bg-[#FFF3E6] flex items-center justify-center text-[#4C0816] font-bold disabled:opacity-35"
                >
                  −
                </button>
                <span
                  data-testid="zoom-percent"
                  className="text-[11px] font-bold text-[#4C0816] min-w-[42px] text-center"
                >
                  {Math.round(camera.scale * 100)}%
                </span>
                <button
                  type="button"
                  data-testid="zoom-in-btn"
                  onClick={() => zoomByFactor(1.2)}
                  disabled={camera.scale >= MAX_ZOOM - 0.01}
                  title={locale === "vi" ? "Phóng to" : "Zoom In"}
                  className="w-6 h-6 rounded-full hover:bg-[#FFF3E6] flex items-center justify-center text-[#4C0816] font-bold disabled:opacity-35"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                data-testid="zoom-fit-btn"
                onClick={fitCake}
                title={locale === "vi" ? "Vừa khung nhìn (Ctrl+0)" : "Fit Cake & Topper Zone to View (Ctrl+0)"}
                className="px-2.5 py-1.5 rounded-full bg-white/95 border border-[#E8D8C3] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#4C0816] shadow-sm"
              >
                {locale === "vi" ? "Vừa khung" : "Fit"}
              </button>
              <button
                type="button"
                data-testid="zoom-center-btn"
                onClick={centerCakeOnly}
                title={locale === "vi" ? "Căn giữa khuôn bánh" : "Center on Cake Mold"}
                className="px-2.5 py-1.5 rounded-full bg-white/95 border border-[#E8D8C3] hover:bg-[#FFF3E6] text-[11px] font-bold text-[#4C0816] shadow-sm"
              >
                {locale === "vi" ? "Căn giữa" : "Center"}
              </button>

              <button
                type="button"
                data-testid="canvas-expand-btn"
                onClick={() => setIsExpanded((v) => !v)}
                className="px-3.5 py-1.5 rounded-full bg-[#4C0816] hover:bg-[#3A0611] text-white text-[11px] font-bold flex items-center gap-1 shadow-sm"
              >
                <Icon
                  name={isExpanded ? "close_fullscreen" : "open_in_full"}
                  className="text-[14px]"
                />
                <span>
                  {locale === "vi"
                    ? isExpanded
                      ? "Thu gọn"
                      : "Mở rộng"
                    : isExpanded
                    ? "Minimize"
                    : "Expand"}
                </span>
              </button>
            </div>

            {/* Bottom-Left HUD: Compact 4-Direction Pan Pad */}
            <div className="absolute bottom-3 left-3 flex items-center gap-2 z-10">
              <div className="flex items-center gap-0.5 bg-white/95 border border-[#E8D8C3] rounded-full px-1.5 py-1 shadow-sm">
                <button
                  type="button"
                  data-testid="pan-left-btn"
                  onClick={() => panCamera(90, 0)}
                  title={locale === "vi" ? "Kéo sang trái" : "Pan Left"}
                  className="w-6 h-6 rounded-full hover:bg-[#FFF3E6] text-[#4C0816] text-xs font-bold"
                >
                  ←
                </button>
                <button
                  type="button"
                  data-testid="pan-up-btn"
                  onClick={() => panCamera(0, 90)}
                  title={locale === "vi" ? "Kéo lên" : "Pan Up"}
                  className="w-6 h-6 rounded-full hover:bg-[#FFF3E6] text-[#4C0816] text-xs font-bold"
                >
                  ↑
                </button>
                <button
                  type="button"
                  data-testid="pan-down-btn"
                  onClick={() => panCamera(0, -90)}
                  title={locale === "vi" ? "Kéo xuống" : "Pan Down"}
                  className="w-6 h-6 rounded-full hover:bg-[#FFF3E6] text-[#4C0816] text-xs font-bold"
                >
                  ↓
                </button>
                <button
                  type="button"
                  data-testid="pan-right-btn"
                  onClick={() => panCamera(-90, 0)}
                  title={locale === "vi" ? "Kéo sang phải" : "Pan Right"}
                  className="w-6 h-6 rounded-full hover:bg-[#FFF3E6] text-[#4C0816] text-xs font-bold"
                >
                  →
                </button>
              </div>
            </div>
          </div>

          {/* Client Gate 0 Advisory Notice (Pre-flight clarity check) */}
          {qualityNotice && (
            <div
              data-testid="sketch-quality-warning"
              className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start justify-between gap-3 shadow-sm shrink-0"
            >
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Icon name="info" className="text-[16px] text-amber-700" />
                  <span>{qualityNotice.title}</span>
                </p>
                <p className="text-xs text-amber-900">{qualityNotice.message}</p>
                {qualityNotice.tips && qualityNotice.tips.length > 0 && (
                  <ul className="list-disc pl-4 text-[11px] text-amber-800 space-y-0.5 pt-0.5">
                    {qualityNotice.tips.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
              <button
                type="button"
                onClick={() => setQualityNotice(null)}
                className="text-amber-700 hover:text-amber-950 p-1"
              >
                <Icon name="close" className="text-[16px]" />
              </button>
            </div>
          )}

          {/* Action Footer */}
          {!isExpanded && (
            <div className="flex items-center justify-end pt-1">
              <button
                type="button"
                data-testid="generate-sketch-btn"
                onClick={handleCaptureAndGenerate}
                disabled={!isPhysicsValid || isGenerating}
                className={`px-7 py-3.5 rounded-full text-sm font-bold flex items-center gap-2 transition-all ${
                  isPhysicsValid && !isGenerating
                    ? "bg-[#4C0816] text-white hover:bg-[#3A0611] shadow-md hover:-translate-y-0.5"
                    : "bg-[#EAE0D5] text-[#9A8A8A] cursor-not-allowed"
                }`}
              >
                <span>
                  {locale === "vi"
                    ? isGenerating
                      ? "Đang kiểm tra & tạo mẫu..."
                      : "Chụp & Tạo mẫu bánh →"
                    : isGenerating
                    ? "Inspecting & Rendering..."
                    : "Capture & Generate Cake →"}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (isExpanded && typeof document !== "undefined") {
    return createPortal(canvasShell, document.body);
  }
  return canvasShell;
}
