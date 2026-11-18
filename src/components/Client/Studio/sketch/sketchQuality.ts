import { VectorStroke } from "./strokeStore";

export interface SketchQualityVerdict {
  passed: boolean;
  reasonCode?: "EMPTY_SKETCH" | "INK_TOO_SPARSE" | "CHAOTIC_SCRIBBLE";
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
  };
}

export function analyzeSketchQuality(
  strokes: VectorStroke[],
  locale: "en" | "vi" = "en"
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

  const metrics = {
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
    inkDensityRatio > 4.2 &&
    sharpReversalRate > 0.24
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

  return {
    passed: true,
    metrics,
  };
}
