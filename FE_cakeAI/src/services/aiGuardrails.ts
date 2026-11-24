/**
 * CUSTOMCAKEAI - AI GUARDRAILS & CONTENT SAFETY POLICY
 * 
 * Scope Rule: CustomCakeAI rejects 100% of cash-pull / money-pull cake requests.
 * Any user text or voice input containing cash-in-cake keywords will be blocked immediately
 * with a formal Haute Pâtisserie atelier policy explanation.
 */

export const FORBIDDEN_CASH_PULL_KEYWORDS = [
  "rút tiền",
  "rut tien",
  "kéo tiền",
  "keo tien",
  "tiền trong bánh",
  "tien trong banh",
  "tiền ruột",
  "tien ruot",
  "rút ruột",
  "rut ruot",
  "bắn tiền",
  "ban tien",
  "nhét tiền",
  "nhet tien",
  "bỏ tiền vào bánh",
  "bo tien vao banh",
  "giấu tiền",
  "giau tien",
  "hộp rút tiền",
  "hop rut tien",
  "cash pull",
  "cash-pull",
  "money pull",
  "money-pull",
  "money cake",
  "cash cake",
  "cash in cake",
  "cash-in-cake",
  "dollar cake",
];

export interface GuardrailCheckResult {
  isForbidden: boolean;
  detectedKeyword?: string;
  rejectionMessage?: string;
}

/**
 * Checks a customer prompt or voice transcription for cash-pull keywords.
 */
export function checkCashPullKeyword(prompt: string): GuardrailCheckResult {
  if (!prompt || typeof prompt !== "string") {
    return { isForbidden: false };
  }

  const normalized = prompt.toLowerCase().trim();

  for (const kw of FORBIDDEN_CASH_PULL_KEYWORDS) {
    if (normalized.includes(kw)) {
      return {
        isForbidden: true,
        detectedKeyword: kw,
        rejectionMessage:
          "Dạ CustomCakeAI xin phép thông báo: Tiệm hoàn toàn KHÔNG NHẬN làm các loại bánh rút tiền / giấu tiền mặt bên trong nhằm bảo đảm 100% tiêu chuẩn vệ sinh an toàn thực phẩm và giữ trọn vẹn kết cấu nghệ thuật của bánh kem cao cấp. Quý khách vui lòng chọn các phong cách tạo hình nghệ thuật hoặc phụ kiện topper độc đáo khác ạ!",
      };
    }
  }

  return { isForbidden: false };
}
