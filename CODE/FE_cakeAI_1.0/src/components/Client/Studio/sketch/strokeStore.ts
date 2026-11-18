import { CakeMoldLayout } from "./moldGeometry";

export type DrawToolKind = "brush" | "eraser" | "pan";

export interface VectorStroke {
  id: string;
  tool: "brush" | "eraser";
  color: string;
  size: number; // world-space px diameter
  points: number[]; // flat [x0, y0, x1, y1, ...] in world coordinates
}

export interface StrokeBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function computeStrokesBounds(strokes: VectorStroke[]): StrokeBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let hasPoint = false;

  for (const s of strokes) {
    if (s.tool === "eraser") continue;
    const pad = s.size * 0.6;
    for (let i = 0; i < s.points.length; i += 2) {
      const x = s.points[i];
      const y = s.points[i + 1];
      hasPoint = true;
      if (x - pad < minX) minX = x - pad;
      if (x + pad > maxX) maxX = x + pad;
      if (y - pad < minY) minY = y - pad;
      if (y + pad > maxY) maxY = y + pad;
    }
  }

  return hasPoint ? { minX, minY, maxX, maxY } : null;
}

/**
 * Compute distance squared from newly added point to previous point to decimate redundant micro-points.
 */
export function shouldAppendPoint(points: number[], x: number, y: number, minDist = 1.8): boolean {
  if (points.length < 2) return true;
  const lastX = points[points.length - 2];
  const lastY = points[points.length - 1];
  const dx = x - lastX;
  const dy = y - lastY;
  return dx * dx + dy * dy >= minDist * minDist;
}

function drawPolygonPath(ctx: CanvasRenderingContext2D, pts: number[]) {
  if (pts.length < 4) return;
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) {
    ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.closePath();
}

/**
 * Render an offscreen crisp PNG (capped <= 1024px) with white paper background,
 * faint cake mold silhouette (for spatial awareness in 9router Vision), and crisp
 * vector user strokes (eraser affects only user ink layer!).
 */
export function exportSketchSnapshotPng(
  strokes: VectorStroke[],
  moldLayout: CakeMoldLayout,
  frostingHex: string
): string {
  const strokeBox = computeStrokesBounds(strokes);
  const cakeBox = moldLayout.cakeBounds;

  const minX = Math.min(cakeBox.minX, strokeBox ? strokeBox.minX : cakeBox.minX) - 70;
  const minY = Math.min(cakeBox.minY, strokeBox ? strokeBox.minY : cakeBox.minY) - 80;
  const maxX = Math.max(cakeBox.maxX, strokeBox ? strokeBox.maxX : cakeBox.maxX) + 70;
  const maxY = Math.max(cakeBox.maxY, strokeBox ? strokeBox.maxY : cakeBox.maxY) + 70;

  const worldW = Math.max(240, maxX - minX);
  const worldH = Math.max(240, maxY - minY);
  const maxDim = 960;
  const scale = Math.min(maxDim / worldW, maxDim / worldH, 2.0);
  const outW = Math.max(256, Math.round(worldW * scale));
  const outH = Math.max(256, Math.round(worldH * scale));

  // Main composite canvas (pure white paper)
  const outCanvas = document.createElement("canvas");
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return "";

  outCtx.fillStyle = "#FFFFFF";
  outCtx.fillRect(0, 0, outW, outH);

  // Draw light translucent cake guide so Vision sees tier boundaries clearly
  outCtx.save();
  outCtx.scale(scale, scale);
  outCtx.translate(-minX, -minY);

  // Base plate guide
  drawPolygonPath(outCtx, moldLayout.basePlatePoints);
  outCtx.fillStyle = "#FBF5EE";
  outCtx.fill();
  outCtx.strokeStyle = "#D8C6B8";
  outCtx.lineWidth = 2;
  outCtx.stroke();

  for (const tier of moldLayout.tiers) {
    if (tier.sideWallPoints.length >= 4) {
      drawPolygonPath(outCtx, tier.sideWallPoints);
      outCtx.fillStyle = frostingHex;
      outCtx.globalAlpha = 0.28;
      outCtx.fill();
      outCtx.globalAlpha = 1;
      outCtx.strokeStyle = "#8C6B6E";
      outCtx.lineWidth = 2;
      outCtx.stroke();
    }
    drawPolygonPath(outCtx, tier.topFacePoints);
    outCtx.fillStyle = frostingHex;
    outCtx.globalAlpha = 0.35;
    outCtx.fill();
    outCtx.globalAlpha = 1;
    outCtx.strokeStyle = "#7D585D";
    outCtx.lineWidth = 2.2;
    outCtx.stroke();

    if (tier.frontCreaseLine && tier.frontCreaseLine.length === 4) {
      outCtx.beginPath();
      outCtx.moveTo(tier.frontCreaseLine[0], tier.frontCreaseLine[1]);
      outCtx.lineTo(tier.frontCreaseLine[2], tier.frontCreaseLine[3]);
      outCtx.strokeStyle = "#9C7B7E";
      outCtx.lineWidth = 1.5;
      outCtx.stroke();
    }
  }
  outCtx.restore();

  // Separate transparent ink canvas so eraser strokes cut out cleanly without whitening cake guide
  const inkCanvas = document.createElement("canvas");
  inkCanvas.width = outW;
  inkCanvas.height = outH;
  const inkCtx = inkCanvas.getContext("2d");
  if (inkCtx) {
    inkCtx.save();
    inkCtx.scale(scale, scale);
    inkCtx.translate(-minX, -minY);
    inkCtx.lineCap = "round";
    inkCtx.lineJoin = "round";

    for (const s of strokes) {
      if (s.points.length < 2) continue;
      inkCtx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";
      inkCtx.strokeStyle = s.color;
      inkCtx.lineWidth = s.size;
      inkCtx.beginPath();
      inkCtx.moveTo(s.points[0], s.points[1]);
      if (s.points.length === 2) {
        inkCtx.lineTo(s.points[0] + 0.1, s.points[1] + 0.1);
      } else {
        for (let i = 2; i < s.points.length; i += 2) {
          inkCtx.lineTo(s.points[i], s.points[i + 1]);
        }
      }
      inkCtx.stroke();
    }
    inkCtx.restore();
    outCtx.drawImage(inkCanvas, 0, 0);
  }

  return outCanvas.toDataURL("image/png");
}
