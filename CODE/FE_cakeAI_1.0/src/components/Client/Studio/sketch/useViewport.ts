import { useCallback, useEffect, useState } from "react";
import { CAKE_ANCHOR, WORLD_HEIGHT, WORLD_WIDTH } from "./moldGeometry";

export interface CameraState {
  x: number;
  y: number;
  scale: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface Bounds2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4.0;

export function clampScale(scale: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
}

/**
 * Clamp camera offset softly so the 2400x1800 world pasteboard remains reachable
 * while allowing completely free 4-direction panning (up/down/left/right) well past the cake!
 */
export function clampCameraOffset(
  cam: CameraState,
  viewport: ViewportSize
): CameraState {
  const marginX = Math.max(180, viewport.width * 0.45);
  const marginY = Math.max(180, viewport.height * 0.45);
  const scaledW = WORLD_WIDTH * cam.scale;
  const scaledH = WORLD_HEIGHT * cam.scale;

  const minX = viewport.width - scaledW - marginX;
  const maxX = marginX;
  const minY = viewport.height - scaledH - marginY;
  const maxY = marginY;

  return {
    x: Math.max(minX, Math.min(maxX, cam.x)),
    y: Math.max(minY, Math.min(maxY, cam.y)),
    scale: cam.scale,
  };
}

/**
 * Compute new camera keeping `screenPoint` stationary in world space when scale changes.
 */
export function zoomAt(
  cam: CameraState,
  screenPoint: { x: number; y: number },
  targetScale: number,
  viewport?: ViewportSize
): CameraState {
  const clampedScale = clampScale(targetScale);
  const worldX = (screenPoint.x - cam.x) / cam.scale;
  const worldY = (screenPoint.y - cam.y) / cam.scale;

  const next: CameraState = {
    x: screenPoint.x - worldX * clampedScale,
    y: screenPoint.y - worldY * clampedScale,
    scale: clampedScale,
  };

  return viewport ? clampCameraOffset(next, viewport) : next;
}

export function panBy(
  cam: CameraState,
  deltaX: number,
  deltaY: number,
  viewport?: ViewportSize
): CameraState {
  const next: CameraState = {
    x: cam.x + deltaX,
    y: cam.y + deltaY,
    scale: cam.scale,
  };
  return viewport ? clampCameraOffset(next, viewport) : next;
}

/**
 * Compute camera that frames the cake + generous topper headroom above it inside the viewport.
 */
export function fitBoundsToViewport(
  bounds: Bounds2D,
  viewport: ViewportSize,
  extraTopHeadroom = 130
): CameraState {
  const w = Math.max(300, viewport.width);
  const h = Math.max(260, viewport.height);
  const boxW = Math.max(120, bounds.maxX - bounds.minX + 140);
  const boxH = Math.max(120, bounds.maxY - (bounds.minY - extraTopHeadroom) + 90);

  const fitScale = clampScale(Math.min((w * 0.78) / boxW, (h * 0.8) / boxH, 1.35));
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY - extraTopHeadroom * 0.65 + bounds.maxY) / 2;

  return clampCameraOffset(
    {
      x: w / 2 - centerX * fitScale,
      y: h / 2 - centerY * fitScale,
      scale: fitScale,
    },
    { width: w, height: h }
  );
}

export function screenToWorld(
  screenPoint: { x: number; y: number },
  cam: CameraState
): { x: number; y: number } {
  return {
    x: (screenPoint.x - cam.x) / cam.scale,
    y: (screenPoint.y - cam.y) / cam.scale,
  };
}

export function useViewport(
  viewportSize: ViewportSize,
  cakeBounds: Bounds2D
) {
  const [camera, setCamera] = useState<CameraState>(() =>
    fitBoundsToViewport(cakeBounds, viewportSize)
  );
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  const fitCake = useCallback(() => {
    setCamera(fitBoundsToViewport(cakeBounds, viewportSize));
  }, [cakeBounds, viewportSize]);

  const centerCakeOnly = useCallback(() => {
    setCamera((prev) =>
      clampCameraOffset(
        {
          x: viewportSize.width / 2 - CAKE_ANCHOR.x * prev.scale,
          y: viewportSize.height / 2 - (CAKE_ANCHOR.y - 75) * prev.scale,
          scale: prev.scale,
        },
        viewportSize
      )
    );
  }, [viewportSize]);

  const zoomByFactor = useCallback(
    (factor: number, anchor?: { x: number; y: number }) => {
      setCamera((prev) => {
        const pt = anchor || { x: viewportSize.width / 2, y: viewportSize.height / 2 };
        return zoomAt(prev, pt, prev.scale * factor, viewportSize);
      });
    },
    [viewportSize]
  );

  const setExactScaleAtCenter = useCallback(
    (scale: number) => {
      setCamera((prev) =>
        zoomAt(
          prev,
          { x: viewportSize.width / 2, y: viewportSize.height / 2 },
          scale,
          viewportSize
        )
      );
    },
    [viewportSize]
  );

  const panCamera = useCallback(
    (dx: number, dy: number) => {
      setCamera((prev) => panBy(prev, dx, dy, viewportSize));
    },
    [viewportSize]
  );

  // Keyboard shortcuts for Space+Drag pan, Arrow nudge, and Ctrl+0 Fit
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsSpacePressed(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        panCamera(48, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        panCamera(-48, 0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        panCamera(0, 48);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        panCamera(0, -48);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "0") {
        e.preventDefault();
        fitCake();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        zoomByFactor(1.18);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "-") {
        e.preventDefault();
        zoomByFactor(1 / 1.18);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setIsSpacePressed(false);
      }
    };

    const onBlur = () => setIsSpacePressed(false);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [fitCake, panCamera, zoomByFactor]);

  return {
    camera,
    setCamera,
    isSpacePressed,
    fitCake,
    centerCakeOnly,
    zoomByFactor,
    setExactScaleAtCenter,
    panCamera,
  };
}
