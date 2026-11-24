import { VectorStroke } from "./strokeStore";

export interface SketchQualityVerdict {
  passed: boolean;
  reasonCode?: "EMPTY_SKETCH" | "INK_TOO_SPARSE" | "CHAOTIC_SCRIBBLE" | "OUT_OF_CAKE_BOUNDS";
  title?: string;
  message?: string;
  tips?: string[];
  metrics: {
    brushStrokeCount: number;
    totalLengthPx: number;
    bboxWidth: number;
    bboxHeight: number;
    sharpReversalRate: number;
    inkDensityRatio: number;
    outsideRatio?: number;
    boundaryCrossings?: number;
  };
}

export function analyzeSketchQuality(
  strokes: VectorStroke[],
  locale: "en" | "vi" = "en",
  cakeBounds?: { minX: number; minY: number; maxX: number; maxY: number }
): SketchQualityVerdict {
  const brushStrokes = strokes.filter((s) => s.tool === "brush" && s.points.length >= 2);
  if (brushStrokes.length === 0) {
    return {
      passed: false,
      reasonCode: "EMPTY_SKETCH",
      title: locale === "vi" ? "Bạn hãy vẽ thêm một chút nhé" : "Canvas Sketch Needed",
      message:
        locale === "vi"
          ? "Hãy vẽ ít nhất một hình trang trí (như bông hoa, ngôi sao, trái tim, cây thông hoặc nhân vật) lên mặt bánh hoặc phía trên bánh trước khi tạo mẫu."
          : "Draw at least one recognizable cake decoration (like a flower, star, heart, festive tree, or character) on or above the cake before generating.",
      tips:
        locale === "vi"
          ? [
              "Dùng Cọ vẽ để phác thảo hình lên mặt bánh, thành bánh hoặc phần chóp phía trên.",
              "Giữ phím Space + kéo (hoặc chọn công cụ Di chuyển) để kéo bảng vẽ thoải mái hơn.",
            ]
          : [
              "Use the brush to draw shapes on the cake top, front wall, or as toppers above the rim.",
              "Hold Space + drag (or use the Hand tool) to pan freely if you want more space.",
            ],
      metrics: {
        brushStrokeCount: 0,
        totalLengthPx: 0,
        bboxWidth: 0,
        bboxHeight: 0,
        sharpReversalRate: 0,
        inkDensityRatio: 0,
      },
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let totalLengthPx = 0;
  let evaluatedTurns = 0;
  let sharpReversals = 0;

  for (const stroke of brushStrokes) {
    const pts = stroke.points;
    let prevDx = 0;
    let prevDy = 0;
    let hasPrevVec = false;

    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i];
      const y = pts[i + 1];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (i >= 2) {
        const dx = x - pts[i - 2];
        const dy = y - pts[i - 1];
        const segLen = Math.hypot(dx, dy);
        totalLengthPx += segLen;

        if (segLen >= 3) {
          if (hasPrevVec) {
            const dot = prevDx * dx + prevDy * dy;
            const mag = Math.hypot(prevDx, prevDy) * segLen;
            if (mag > 1e-4) {
              const cosAngle = Math.max(-1, Math.min(1, dot / mag));
              evaluatedTurns += 1;
              // Sharp hairpin reversal > ~112 degrees (cos < -0.38)
              if (cosAngle < -0.38) {
                sharpReversals += 1;
              }
            }
          }
          prevDx = dx;
          prevDy = dy;
          hasPrevVec = true;
        }
      }
    }
  }

  const bboxWidth = Math.max(0, maxX - minX);
  const bboxHeight = Math.max(0, maxY - minY);
  const bboxPerimeter = Math.max(40, 2 * (bboxWidth + bboxHeight));
  const inkDensityRatio = totalLengthPx / bboxPerimeter;
  const sharpReversalRate = evaluatedTurns > 0 ? sharpReversals / evaluatedTurns : 0;

  const metrics: SketchQualityVerdict["metrics"] = {
    brushStrokeCount: brushStrokes.length,
    totalLengthPx: Math.round(totalLengthPx),
    bboxWidth: Math.round(bboxWidth),
    bboxHeight: Math.round(bboxHeight),
    sharpReversalRate: Number(sharpReversalRate.toFixed(3)),
    inkDensityRatio: Number(inkDensityRatio.toFixed(2)),
  };

  // Catch accidental single dot / tiny accidental stray mark
  if (totalLengthPx < 48 || (bboxWidth < 14 && bboxHeight < 14)) {
    return {
      passed: false,
      reasonCode: "INK_TOO_SPARSE",
      title: locale === "vi" ? "Thêm một chút chi tiết nữa nhé" : "Add a Bit More Detail",
      message:
        locale === "vi"
          ? "Bản vẽ hiện mới có một nét rất nhỏ. Hãy vẽ rõ hơn hình trang trí bạn muốn để tiệm bánh hiểu đúng ý bạn nhé."
          : "Your sketch only contains a tiny mark so far. Draw a clear decoration motif so our pastry AI knows what to craft.",
      tips:
        locale === "vi"
          ? [
              "Vẽ ít nhất một hình hoàn chỉnh (ví dụ: ngôi sao, người tuyết, hoa hồng, chiếc nơ, nến sinh nhật).",
            ]
          : [
              "Sketch at least one complete figure or topper (e.g., star, snowman, rose, bow, candles).",
            ],
      metrics,
    };
  }

  // Catch extreme frantic back-and-forth scribbling (single/few jammed strokes packed tightly with rapid reversals)
  if (
    brushStrokes.length <= 4 &&
    totalLengthPx > 900 &&
    inkDensityRatio > 3.0 &&
    sharpReversalRate > 0.16
  ) {
    return {
      passed: false,
      reasonCode: "CHAOTIC_SCRIBBLE",
      title: locale === "vi" ? "Nét vẽ chưa rõ hình" : "Unclear Scribble Strokes Detected",
      message:
        locale === "vi"
          ? "Các nét gạch qua lại quá nhanh khiến hệ thống khó nhận ra hình trang trí. Bạn thử vẽ lại từng nét rõ ràng hơn nhé."
          : "These rapid overlapping zigzags look like random scribbles rather than a cake decoration. Try drawing clear, distinct shapes.",
      tips:
        locale === "vi"
          ? [
              "Nhấn Xóa hết và vẽ lại các đường nét đơn giản, dễ nhận ra (ví dụ: cây thông, người tuyết, trái tim, bông hoa).",
              "Tránh gạch qua lại liên tục trên cùng một chỗ.",
            ]
          : [
              "Use Clear Canvas and sketch simple recognizable outlines (e.g., pine tree, snowman, heart, flowers).",
              "Avoid scribbling back and forth rapidly over the same area.",
            ],
      metrics,
    };
  }

  // Catch destructive out-of-bounds strokes ("out tầm bánh") that slash outside the cake mold & plate
  if (cakeBounds) {
    const zoneMinX = cakeBounds.minX - 28;
    const zoneMaxX = cakeBounds.maxX + 28;
    const zoneMinY = cakeBounds.minY - 125; // allow tall toppers directly above the cake top
    const zoneMaxY = cakeBounds.maxY + 22;  // bottom edge of cake plate

    let totalPts = 0;
    let outsideZonePts = 0;
    let farOutsidePts = 0;
    let onCakeOrTopperPts = 0;
    let boundaryCrossings = 0;

    for (const stroke of brushStrokes) {
      const pts = stroke.points;
      let prevOnCake: boolean | null = null;
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i];
        const y = pts[i + 1];
        totalPts += 1;

        const inZone = x >= zoneMinX && x <= zoneMaxX && y >= zoneMinY && y <= zoneMaxY;
        if (!inZone) {
          outsideZonePts += 1;
        }

        const isFarOut =
          y > cakeBounds.maxY + 42 ||
          x < cakeBounds.minX - 50 ||
          x > cakeBounds.maxX + 50 ||
          y < cakeBounds.minY - 165;
        if (isFarOut) {
          farOutsidePts += 1;
        }

        const onCakeBody =
          x >= cakeBounds.minX - 16 &&
          x <= cakeBounds.maxX + 16 &&
          y >= cakeBounds.minY - 60 &&
          y <= cakeBounds.maxY + 14;
        if (onCakeBody) {
          onCakeOrTopperPts += 1;
        }

        if (prevOnCake !== null && prevOnCake !== onCakeBody) {
          boundaryCrossings += 1;
        }
        prevOnCake = onCakeBody;
      }
    }

    const outsideRatio = totalPts > 0 ? outsideZonePts / totalPts : 0;
    const farOutRatio = totalPts > 0 ? farOutsidePts / totalPts : 0;
    const onCakeRatio = totalPts > 0 ? onCakeOrTopperPts / totalPts : 1;

    metrics.outsideRatio = Number(outsideRatio.toFixed(3));
    metrics.boundaryCrossings = boundaryCrossings;

    const isOutDestructive =
      boundaryCrossings >= 4 ||
      outsideRatio > 0.2 ||
      farOutRatio > 0.1 ||
      onCakeRatio < 0.2;

    if (isOutDestructive) {
      return {
        passed: false,
        reasonCode: "OUT_OF_CAKE_BOUNDS",
        title:
          locale === "vi"
            ? "Nét vẽ tràn ra ngoài phạm vi chiếc bánh"
            : "Strokes Outside Cake Boundaries",
        message:
          locale === "vi"
            ? "Hệ thống phát hiện nhiều nét vẽ tràn ra ngoài khuôn bánh và đế bánh (hoặc gạch ngoạch ngoặc xuyên qua khung bánh). Bạn vui lòng xóa và chỉ vẽ họa tiết trang trí nằm gọn trên mặt bánh, thành bánh hoặc phần topper trên đỉnh bánh nhé!"
            : "Your strokes extend far outside the cake mold and base plate (or slash repeatedly across the cake boundary). Please clear and draw decorations strictly on the cake surface or topper zone.",
        tips:
          locale === "vi"
            ? [
                "Vẽ các họa tiết (mặt cười, trái tim, bông hoa, ngôi sao, cây thông) nằm gọn bên trong mặt bánh hoặc thành bánh.",
                "Không gạch các đường dài tràn xuống dưới đế bánh hoặc ra ngoài nền giấy.",
              ]
            : [
                "Keep your decorations (smiley faces, hearts, flowers, stars, toppers) inside the cake surface or directly on top.",
                "Avoid drawing long loops that spill below the cake plate or onto the empty background grid.",
              ],
        metrics,
      };
    }
  }

  return {
    passed: true,
    metrics,
  };
}
