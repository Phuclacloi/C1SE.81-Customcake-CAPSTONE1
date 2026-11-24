export type CakeShape = "round" | "heart" | "square";
export type CanvasViewMode = "oblique" | "top";

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1800;
export const CAKE_ANCHOR = { x: 1200, y: 1020 };
export const PX_PER_CM = 12;

export interface Point2D {
  x: number;
  y: number;
}

export interface TierGeometry {
  tierIndex: number; // 0 = bottom, 1 = top
  diameterCm: number;
  radiusPx: number;
  heightPx: number;
  centerTop: Point2D;
  topFacePoints: number[]; // flat Konva polygon coords [x0, y0, x1, y1, ...]
  innerRimPoints: number[]; // subtle piped border highlight inside top face
  sideWallPoints: number[]; // flat Konva polygon coords for front-facing vertical extrusion (empty in top view)
  frontCreaseLine?: number[]; // optional vertical center crease (for heart tip)
  frontCornerEdges?: number[][]; // subtle 3D corner edges (for square back/front bevel)
  labelPos: Point2D;
}

export interface CakeMoldLayout {
  shape: CakeShape;
  tiersCount: 1 | 2;
  viewMode: CanvasViewMode;
  basePlatePoints: number[];
  tiers: TierGeometry[]; // ordered bottom -> top for painter's algorithm rendering
  topSurfaceCenter: Point2D;
  cakeBounds: { minX: number; minY: number; maxX: number; maxY: number };
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || "#F8BBD0").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 248, g: 187, b: 208 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** Mix hex color toward white (amount > 0) or black (amount < 0), in [-1, 1]. */
export function shadeHex(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  if (amount >= 0) {
    return rgbToHex(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
  }
  const f = 1 + amount;
  return rgbToHex(r * f, g * f, b * f);
}

function flatten(pts: Point2D[]): number[] {
  const out: number[] = [];
  for (const p of pts) {
    out.push(p.x, p.y);
  }
  return out;
}

function sampleEllipse(cx: number, cy: number, rx: number, ry: number, steps = 72): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
  }
  return pts;
}

/**
 * Classic parametric heart centered visually around (cx, cy).
 * At t = 0: top cleft; t = PI/2: right lobe outer edge; t = PI: bottom pointed tip; t = 3PI/2: left outer edge.
 */
function sampleHeart(cx: number, cy: number, radiusPx: number, squashY: number, steps = 96): Point2D[] {
  const pts: Point2D[] = [];
  const scale = radiusPx / 16;
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const rawX = 16 * Math.pow(Math.sin(t), 3);
    const rawY = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 2.2;
    pts.push({
      x: cx + rawX * scale,
      y: cy + rawY * scale * squashY,
    });
  }
  return pts;
}

function buildSquarePerspective(
  cx: number,
  cy: number,
  radiusPx: number,
  squashY: number
): { topPts: Point2D[]; frontLeft: Point2D; frontRight: Point2D; backLeft: Point2D; backRight: Point2D } {
  // Architectural perspective trapezoid in oblique view; true equal-sided square in top view
  const halfFront = radiusPx * 0.94;
  const halfBack = squashY >= 0.95 ? halfFront : radiusPx * 0.78;
  const halfDepth = radiusPx * 0.86 * squashY;

  const backLeft = { x: cx - halfBack, y: cy - halfDepth };
  const backRight = { x: cx + halfBack, y: cy - halfDepth };
  const frontRight = { x: cx + halfFront, y: cy + halfDepth };
  const frontLeft = { x: cx - halfFront, y: cy + halfDepth };

  return {
    topPts: [backLeft, backRight, frontRight, frontLeft],
    frontLeft,
    frontRight,
    backLeft,
    backRight,
  };
}

function buildSingleTierGeometry(
  tierIndex: number,
  shape: CakeShape,
  diameterCm: number,
  centerTop: Point2D,
  viewMode: CanvasViewMode
): TierGeometry {
  const squashY = viewMode === "top" ? 1.0 : 0.44;
  const radiusPx = (diameterCm * PX_PER_CM) / 2;
  const heightPx = viewMode === "top" ? 0 : Math.round(diameterCm * 3.5 + 22);

  if (shape === "round") {
    const topPts = sampleEllipse(centerTop.x, centerTop.y, radiusPx, radiusPx * squashY, 72);
    const innerPts = sampleEllipse(centerTop.x, centerTop.y, radiusPx * 0.86, radiusPx * 0.86 * squashY, 64);

    let sideWallPoints: number[] = [];
    if (heightPx > 0) {
      const wallPts: Point2D[] = [];
      // Front half of top ellipse from left (PI) down to right (0) -> clockwise visual wait:
      // Angles 0..PI trace right -> bottom -> left along front top edge
      const arcSteps = 40;
      for (let i = 0; i <= arcSteps; i++) {
        const a = (i / arcSteps) * Math.PI;
        wallPts.push({
          x: centerTop.x + radiusPx * Math.cos(a),
          y: centerTop.y + radiusPx * squashY * Math.sin(a),
        });
      }
      // Drop down left edge to bottom front ellipse, then trace left -> bottom -> right
      for (let i = arcSteps; i >= 0; i--) {
        const a = (i / arcSteps) * Math.PI;
        wallPts.push({
          x: centerTop.x + radiusPx * Math.cos(a),
          y: centerTop.y + heightPx + radiusPx * squashY * Math.sin(a),
        });
      }
      sideWallPoints = flatten(wallPts);
    }

    return {
      tierIndex,
      diameterCm,
      radiusPx,
      heightPx,
      centerTop,
      topFacePoints: flatten(topPts),
      innerRimPoints: flatten(innerPts),
      sideWallPoints,
      labelPos: {
        x: centerTop.x,
        y: viewMode === "top" ? centerTop.y : centerTop.y + radiusPx * squashY + heightPx * 0.48,
      },
    };
  }

  if (shape === "heart") {
    const steps = 96;
    const topPts = sampleHeart(centerTop.x, centerTop.y, radiusPx, squashY, steps);
    const innerPts = sampleHeart(centerTop.x, centerTop.y, radiusPx * 0.84, squashY, 72);

    let sideWallPoints: number[] = [];
    let frontCreaseLine: number[] | undefined;

    if (heightPx > 0) {
      // Indices from PI/2 (rightmost lobe, i=24) through PI (bottom pointed tip, i=48) to 3PI/2 (leftmost lobe, i=72)
      const startIdx = Math.round(steps * 0.25);
      const midIdx = Math.round(steps * 0.5);
      const endIdx = Math.round(steps * 0.75);

      const wallPts: Point2D[] = [];
      for (let i = startIdx; i <= endIdx; i++) {
        wallPts.push(topPts[i]);
      }
      for (let i = endIdx; i >= startIdx; i--) {
        wallPts.push({ x: topPts[i].x, y: topPts[i].y + heightPx });
      }
      sideWallPoints = flatten(wallPts);

      const tipPt = topPts[midIdx];
      frontCreaseLine = [tipPt.x, tipPt.y, tipPt.x, tipPt.y + heightPx];
    }

    const tipTop = topPts[Math.round(steps * 0.5)];
    return {
      tierIndex,
      diameterCm,
      radiusPx,
      heightPx,
      centerTop,
      topFacePoints: flatten(topPts),
      innerRimPoints: flatten(innerPts),
      sideWallPoints,
      frontCreaseLine,
      labelPos: {
        x: centerTop.x,
        y: viewMode === "top" ? centerTop.y + radiusPx * 0.08 : tipTop.y + heightPx * 0.45,
      },
    };
  }

  // shape === "square"
  const { topPts, frontLeft, frontRight } = buildSquarePerspective(centerTop.x, centerTop.y, radiusPx, squashY);
  const { topPts: innerPts } = buildSquarePerspective(centerTop.x, centerTop.y, radiusPx * 0.84, squashY);

  let sideWallPoints: number[] = [];
  if (heightPx > 0) {
    const wallPts: Point2D[] = [
      frontLeft,
      frontRight,
      { x: frontRight.x, y: frontRight.y + heightPx },
      { x: frontLeft.x, y: frontLeft.y + heightPx },
    ];
    sideWallPoints = flatten(wallPts);
  }

  return {
    tierIndex,
    diameterCm,
    radiusPx,
    heightPx,
    centerTop,
    topFacePoints: flatten(topPts),
    innerRimPoints: flatten(innerPts),
    sideWallPoints,
    labelPos: {
      x: centerTop.x,
      y: viewMode === "top" ? centerTop.y : frontLeft.y + heightPx * 0.5,
    },
  };
}

export function buildCakeMoldLayout(params: {
  shape: CakeShape;
  tiers: 1 | 2;
  bottomDiameterCm: number;
  topDiameterCm?: number;
  viewMode: CanvasViewMode;
}): CakeMoldLayout {
  const { shape, tiers, bottomDiameterCm, viewMode } = params;
  const topDiameterCm =
    tiers === 2
      ? Math.max(12, Math.min(bottomDiameterCm - 4, params.topDiameterCm ?? bottomDiameterCm - 6))
      : undefined;

  // Bottom tier anchor: bottom face sits near CAKE_ANCHOR
  const bottomHeight = viewMode === "top" ? 0 : Math.round(bottomDiameterCm * 3.5 + 22);
  const bottomCenterTop: Point2D = {
    x: CAKE_ANCHOR.x,
    y: CAKE_ANCHOR.y - bottomHeight,
  };

  const bottomTier = buildSingleTierGeometry(0, shape, bottomDiameterCm, bottomCenterTop, viewMode);
  const tierList: TierGeometry[] = [bottomTier];

  if (tiers === 2 && topDiameterCm) {
    const topHeight = viewMode === "top" ? 0 : Math.round(topDiameterCm * 3.5 + 22);
    // In oblique view, upper tier sits centered slightly back on the bottom tier's top surface
    const topCenterTop: Point2D =
      viewMode === "top"
        ? { x: bottomCenterTop.x, y: bottomCenterTop.y }
        : { x: bottomCenterTop.x, y: bottomCenterTop.y - topHeight + Math.round(bottomTier.radiusPx * 0.06) };
    const topTier = buildSingleTierGeometry(1, shape, topDiameterCm, topCenterTop, viewMode);
    tierList.push(topTier);
  }

  // Stand / golden cake board beneath bottom tier
  const boardRx = bottomTier.radiusPx * 1.18;
  const boardRy = boardRx * (viewMode === "top" ? 1.0 : 0.44);
  const boardCy = viewMode === "top" ? bottomCenterTop.y : bottomCenterTop.y + bottomHeight + 6;
  const basePlatePoints = flatten(
    shape === "square"
      ? buildSquarePerspective(CAKE_ANCHOR.x, boardCy, bottomTier.radiusPx * 1.16, viewMode === "top" ? 1.0 : 0.44).topPts
      : sampleEllipse(CAKE_ANCHOR.x, boardCy, boardRx, boardRy, 72)
  );

  // Compute bounding box of cake + topper allowance above
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const expand = (arr: number[]) => {
    for (let i = 0; i < arr.length; i += 2) {
      if (arr[i] < minX) minX = arr[i];
      if (arr[i] > maxX) maxX = arr[i];
      if (arr[i + 1] < minY) minY = arr[i + 1];
      if (arr[i + 1] > maxY) maxY = arr[i + 1];
    }
  };
  expand(basePlatePoints);
  for (const t of tierList) {
    expand(t.topFacePoints);
    if (t.sideWallPoints.length) expand(t.sideWallPoints);
  }

  const uppermostTier = tierList[tierList.length - 1];
  return {
    shape,
    tiersCount: tiers,
    viewMode,
    basePlatePoints,
    tiers: tierList,
    topSurfaceCenter: uppermostTier.centerTop,
    cakeBounds: { minX, minY, maxX, maxY },
  };
}
