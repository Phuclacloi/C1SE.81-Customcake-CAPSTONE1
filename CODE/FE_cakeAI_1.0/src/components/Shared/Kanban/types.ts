"use client";

import React from "react";

/**
 * Normalizes dynamic Vietnamese text to Unicode Normalization Form C (NFC).
 * Prevents detached or misaligned diacritics on complex Vietnamese words.
 */
export function normalizeNFC(str?: string | null): string {
  if (!str) return "";
  return str.normalize("NFC").trim();
}

/**
 * Removes Vietnamese diacritical marks (tones and special letters like đ/Đ)
 * converting strings to clean unaccented international Latin characters.
 * Handles both NFC and NFD Unicode representations.
 *
 * e.g. "Nguyễn Hoàng Triệu Minh Khang" -> "Nguyen Hoang Trieu Minh Khang"
 *      "Đặng Văn Phúc" -> "Dang Van Phuc"
 *      "Phan Thị Bích Ngọc Trúc" -> "Phan Thi Bich Ngoc Truc"
 *      "Đỗ Thanh Long Nhật" -> "Do Thanh Long Nhat"
 *      "Bùi Quỳnh Như Ý" -> "Bui Quynh Nhu Y"
 */
export function removeVietnameseTones(str?: string | null): string {
  if (!str) return "";
  let result = String(str);

  // Replace đ/Đ and eth variants explicitly (NFC & NFD)
  result = result
    .replace(/[đð]/g, "d")
    .replace(/[ĐÐ]/g, "D");

  // Robust replacement for standard Vietnamese vowels in NFC
  result = result
    .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, "a")
    .replace(/[ÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴ]/g, "A")
    .replace(/[èéẹẻẽêềếệểễ]/g, "e")
    .replace(/[ÈÉẸẺẼÊỀẾỆỂỄ]/g, "E")
    .replace(/[ìíịỉĩ]/g, "i")
    .replace(/[ÌÍỊỈĨ]/g, "I")
    .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, "o")
    .replace(/[ÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠ]/g, "O")
    .replace(/[ùúụủũưừứựửữ]/g, "u")
    .replace(/[ÙÚỤỦŨƯỪỨỰỬỮ]/g, "U")
    .replace(/[ỳýỵỷỹ]/g, "y")
    .replace(/[ỲÝỴỶỸ]/g, "Y");

  // Decompose any combining diacritics and strip them
  result = result.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // Re-check stroke and eth characters in case decomposed
  result = result
    .replace(/[đð]/g, "d")
    .replace(/[ĐÐ]/g, "D");

  return result.normalize("NFC").trim();
}

export const unaccent = removeVietnameseTones;

/**
 * Ensures cake titles are 100% in English for international atelier presentation.
 * Automatically translates/maps known Vietnamese cake phrases into professional
 * haute pâtisserie names and strips [TEST] prefixes.
 */
export function formatEnglishCakeTitle(raw?: string | null, tiers = 1, flavor = "Vanilla"): string {
  const fallbackFlavor = flavor && flavor !== "None" ? flavor : "Vanilla";
  const defaultTitle = `${tiers > 1 ? `${tiers}-Tier ` : ""}Artisanal Cake (${fallbackFlavor})`;

  if (!raw) return defaultTitle;

  let clean = String(raw).trim();

  // Strip leading [TEST] prefixes (including duplicates like [TEST] [TEST])
  clean = clean.replace(/^(\[TEST\]\s*)+/i, "").trim();

  // Filter out internal system placeholders and test descriptions
  if (
    !clean ||
    /^\[Audio Input/i.test(clean) ||
    /^Test session/i.test(clean) ||
    /^Audit Cake/i.test(clean) ||
    /^Fake/i.test(clean) ||
    /^None$/i.test(clean)
  ) {
    return defaultTitle;
  }

  // Check if string contains Vietnamese diacritics or common Vietnamese cake vocabulary
  const hasVnTones = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(clean);
  const hasVnWords = /\b(banh|kem|cot|tang|cuoi|hoang gia|pho mai|bap|ngo|dau tay|sinh nhat|ky niem|hoa|socola|tra xanh|sau rieng|viet chu|chuc mung|thoi noi|be trai|be gai|nguoi nhen|cong chua|trai tim|vuong mien|mau|cho be|toi muon|dat banh|lam banh|chiec|cai)\b/i.test(clean);

  // If string is already 100% in English with zero Vietnamese vocabulary or diacritics, preserve it cleanly
  if (!hasVnTones && !hasVnWords) {
    return clean;
  }

  // 1. Exact catalog translations for known Vietnamese bakery bakes
  if (/bắp|ngô|phô mai hoàng kim|sweet corn/i.test(clean)) {
    return "Golden Sweet Corn & Mascarpone Celebration Cake";
  }
  if (/3 Tầng.*(cưới|wedding)|(cưới|wedding).*3 Tầng|3 Tầng Cưới/i.test(clean)) {
    return "Royal Imperial 3-Tier Red Velvet Wedding Cake";
  }
  if (/2 Tầng Cưới|tầng cưới.*hoàng gia|cưới hoàng gia|bánh cưới|wedding/i.test(clean)) {
    if (/3 Tầng/i.test(clean)) {
      return "Royal Imperial 3-Tier Red Velvet Wedding Cake";
    }
    return "Royal Imperial 2-Tier Red Velvet Wedding Cake";
  }
  if (/Bento|dâu tây|dâu đà lạt|strawberry/i.test(clean)) {
    return "Dalat Fresh Strawberry Chantilly Bento Cake";
  }
  if (/socola brownie|brownie|fudge/i.test(clean)) {
    return "Fudge Brownie Dark Chocolate Chiffon Cake";
  }
  if (/kỷ niệm.*socola|socola.*kỷ niệm/i.test(clean)) {
    return "Royal Anniversary 2-Tier Valrhona Chocolate Cake";
  }
  if (/kỷ niệm|anniversary/i.test(clean)) {
    return `Royal Anniversary ${tiers > 1 ? `${tiers}-Tier ` : ""}Valrhona Chocolate Cake`;
  }
  if (/Uji Matcha|trà xanh|matcha/i.test(clean)) {
    return "Japanese Uji Matcha Chiffon Double Layered Cake";
  }
  if (/Pure.*Vanilla|vani|vanilla bean/i.test(clean)) {
    return "Pure Tahitian Vanilla Bean Chiffon Duo";
  }
  if (/Valrhona Dark Chocolate|socola đen|ganache|socola/i.test(clean)) {
    return "Valrhona Dark Chocolate Ganache 70% Signature";
  }
  if (/Carrot Walnut|cà rốt|hạt óc chó|walnut/i.test(clean)) {
    return "Carrot Walnut Gourmet Celebration With Cream Cheese";
  }
  if (/Tropical Mango|xoài|chanh dây|passionfruit/i.test(clean)) {
    return "Tropical Mango Passionfruit Chiffon Gateau";
  }
  if (/Espresso Tiramisu|tiramisu/i.test(clean)) {
    return "Espresso Tiramisu Layered Celebration Cake";
  }
  if (/Earl Grey|trà bá tước/i.test(clean)) {
    return "Earl Grey Infused Lavender Tea Cake";
  }
  if (/Red Velvet/i.test(clean)) {
    return "Royal Imperial Red Velvet Celebration Cake";
  }
  if (/người nhện|siêu anh hùng|spiderman|superhero|batman/i.test(clean)) {
    return "Marvel Superhero Custom Action Celebration Cake";
  }
  if (/công chúa|vương miện|princess|elsa/i.test(clean)) {
    return "Enchanted Princess Royal Celebration Cake";
  }
  if (/trái tim|heart|romance/i.test(clean)) {
    return "Romance Heart Velvet Celebration Gateau";
  }
  if (/hoa kem bơ|hoa tươi|hoa hồng|floral|blossom/i.test(clean)) {
    return "Pastel Buttercream Floral Blossom Gateau";
  }
  if (/thôi nôi|đầy tháng|cho bé/i.test(clean)) {
    return "First Milestones Pastel Celebration Cake";
  }
  if (/sầu riêng|durian/i.test(clean)) {
    return "Signature Musang King Durian Chiffon Gateau";
  }
  if (/phô mai|cheesecake|mascarpone/i.test(clean)) {
    return "Artisanal Baked Mascarpone Cheesecake";
  }
  if (/sinh nhật/i.test(clean)) {
    return `${tiers > 1 ? `${tiers}-Tier ` : ""}Artisanal Birthday Celebration Cake (${fallbackFlavor})`;
  }
  if (/tôi muốn|làm cho|đặt bánh|chiếc bánh|bánh kem|bánh gato|^bánh\s+/i.test(clean)) {
    return `${tiers > 1 ? `${tiers}-Tier ` : "Bespoke "}Artisanal Atelier Celebration Cake (${fallbackFlavor})`;
  }

  // Guaranteed 100% English fallback for any residual Vietnamese strings
  return `${tiers > 1 ? `${tiers}-Tier ` : "Bespoke "}Artisanal Haute Pâtisserie Cake (${fallbackFlavor})`;
}

/**
 * Formats order count strings according to singular/plural rules:
 * e.g., "1 order", "5 orders".
 */
export function formatOrderCount(count: number): string {
  return `${count} ${count === 1 ? "order" : "orders"}`;
}

/**
 * Formats time string consistently as 24-hour HH:mm:ss.
 */
export function formatTime24H(date: Date = new Date()): string {
  const h = date.getHours().toString().padStart(2, "0");
  const m = date.getMinutes().toString().padStart(2, "0");
  const s = date.getSeconds().toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}

/**
 * Formats time string consistently as hh:mm:ss AM/PM (legacy).
 */
export function formatTimeAMPM(date: Date = new Date()): string {
  return formatTime24H(date);
}

/**
 * Dynamically computes shift based on current hour:
 * - 07:00–15:00: Morning Shift
 * - 15:00–23:00: Afternoon Shift
 * - 23:00–07:00: Night Shift
 */
export function getShiftInfo(date: Date = new Date()): { label: string; hours: string; full: string } {
  const hour = date.getHours();
  if (hour >= 7 && hour < 15) {
    return { label: "Morning Shift", hours: "07:00–15:00", full: "Morning Shift (07:00–15:00)" };
  } else if (hour >= 15 && hour < 23) {
    return { label: "Afternoon Shift", hours: "15:00–23:00", full: "Afternoon Shift (15:00–23:00)" };
  } else {
    return { label: "Night Shift", hours: "23:00–07:00", full: "Night Shift (23:00–07:00)" };
  }
}

/**
 * Human-readable bake overdue timer format showing only largest relevant units:
 * - < 1m: "Bake overdue 45s"
 * - < 1h: "Bake overdue 12m"
 * - 1h - 24h: "Bake overdue 6h 38m"
 * - >= 24h: "Bake overdue 5d 8h"
 * Also produces full duration string for title tooltip.
 */
export function formatHumanOverdue(overdueSeconds: number): { shortLabel: string; fullDuration: string } {
  const sec = Math.max(0, Math.floor(overdueSeconds));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  // Build full duration for tooltip
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  const fullDuration = parts.join(" ");

  // Short human-readable format showing only the largest relevant units
  let shortLabel = "";
  if (days > 0) {
    shortLabel = hours > 0 ? `Bake overdue ${days}d ${hours}h` : `Bake overdue ${days}d`;
  } else if (hours > 0) {
    shortLabel = minutes > 0 ? `Bake overdue ${hours}h ${minutes}m` : `Bake overdue ${hours}h`;
  } else if (minutes > 0) {
    shortLabel = `Bake overdue ${minutes}m`;
  } else {
    shortLabel = `Bake overdue ${seconds}s`;
  }

  return { shortLabel, fullDuration };
}

export type DueUrgency = "overdue" | "urgent" | "normal" | "secondary";

export interface DueResult {
  label: string;
  tagType: DueUrgency;
  isOverdue: boolean;
  targetDate?: Date;
  absoluteLabel: string;
}

/**
 * Derives urgency and formatted label from target due time compared against current time.
 * Disambiguates overdue concepts:
 * - If due today in past -> "Overdue 6h 02m" (never "Due Overdue")
 * - If due yesterday -> "Overdue · Yesterday 17:00"
 * - If due on a previous date -> "Overdue · 05 Nov 17:00" (never says "Today" for another date)
 * - If due within 1h -> "Due 23:45 Today" (urgent)
 * - If due later today -> "Due 17:00 Today" (normal)
 * - If due tomorrow -> "Due 14:00 Tomorrow"
 * Tooltip absoluteLabel -> "Due 10 Nov 15:57"
 */
export function parseDueStatus(raw?: string | null, now: Date = new Date()): DueResult {
  if (!raw) {
    return {
      label: "Due 17:00 Today",
      tagType: "normal",
      isOverdue: false,
      absoluteLabel: "Due 17:00 Today",
    };
  }

  // Strip redundant nested "Due Overdue" if passed pre-formatted
  let cleanedRaw = raw.replace(/^Due\s+Overdue/i, "Overdue").trim();

  // If already an Overdue label without an ISO date (e.g. "Overdue 7h 31m")
  if (/^Overdue\s+\d+/i.test(cleanedRaw)) {
    return {
      label: cleanedRaw,
      tagType: "overdue",
      isOverdue: true,
      absoluteLabel: cleanedRaw,
    };
  }

  // Check if raw is an ISO date string
  let targetDate: Date | null = null;
  const isoDate = new Date(cleanedRaw);
  if (!isNaN(isoDate.getTime()) && (cleanedRaw.includes("-") || cleanedRaw.includes("T") || cleanedRaw.includes("/"))) {
    targetDate = isoDate;
  } else {
    // Try to extract HH:mm from raw string
    const match = cleanedRaw.match(/(\d{1,2}):(\d{2})/);
    if (match) {
      const h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      targetDate = new Date(now);
      targetDate.setHours(h, m, 0, 0);

      // If text mentions Tomorrow, add 1 day
      if (/Tomorrow/i.test(cleanedRaw)) {
        targetDate.setDate(targetDate.getDate() + 1);
      } else if (/Yesterday/i.test(cleanedRaw)) {
        targetDate.setDate(targetDate.getDate() - 1);
      }
    }
  }

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  if (!targetDate) {
    const cleaned = cleanedRaw.replace(/^(Hẹn|Due|Hẹn giao|Hẹn:)\s*:?\s*/i, "").trim();
    const finalLabel = cleaned.startsWith("Overdue") ? cleaned : `Due ${cleaned}`;
    return {
      label: finalLabel,
      tagType: finalLabel.startsWith("Overdue") ? "overdue" : "normal",
      isOverdue: finalLabel.startsWith("Overdue"),
      absoluteLabel: finalLabel,
    };
  }

  const diffMs = targetDate.getTime() - now.getTime();
  const timeStr = `${targetDate.getHours().toString().padStart(2, "0")}:${targetDate.getMinutes().toString().padStart(2, "0")}`;
  const dayStr = targetDate.getDate().toString().padStart(2, "0");
  const monthStr = months[targetDate.getMonth()];
  const absoluteLabel = `Due ${dayStr} ${monthStr} ${timeStr}`;

  const isToday =
    targetDate.getFullYear() === now.getFullYear() &&
    targetDate.getMonth() === now.getMonth() &&
    targetDate.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    targetDate.getFullYear() === yesterday.getFullYear() &&
    targetDate.getMonth() === yesterday.getMonth() &&
    targetDate.getDate() === yesterday.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    targetDate.getFullYear() === tomorrow.getFullYear() &&
    targetDate.getMonth() === tomorrow.getMonth() &&
    targetDate.getDate() === tomorrow.getDate();

  // If due time is in the past (Overdue)
  if (diffMs < 0) {
    if (isToday) {
      const overdueSec = Math.floor(Math.abs(diffMs) / 1000);
      const h = Math.floor(overdueSec / 3600);
      const m = Math.floor((overdueSec % 3600) / 60);
      const label = h > 0 ? `Overdue ${h}h ${m.toString().padStart(2, "0")}m` : `Overdue ${m}m`;
      return {
        label,
        tagType: "overdue",
        isOverdue: true,
        targetDate,
        absoluteLabel,
      };
    }
    if (isYesterday) {
      return {
        label: `Overdue · Yesterday ${timeStr}`,
        tagType: "overdue",
        isOverdue: true,
        targetDate,
        absoluteLabel,
      };
    }
    return {
      label: `Overdue · ${dayStr} ${monthStr} ${timeStr}`,
      tagType: "overdue",
      isOverdue: true,
      targetDate,
      absoluteLabel,
    };
  }

  // If due in future within 1 hour (Urgent)
  if (diffMs <= 3600 * 1000) {
    return {
      label: isToday ? `Due ${timeStr} Today` : `Due ${timeStr}`,
      tagType: "urgent",
      isOverdue: false,
      targetDate,
      absoluteLabel,
    };
  }

  // Normal future due time
  let normalLabel = "";
  if (isToday) {
    normalLabel = `Due ${timeStr} Today`;
  } else if (isTomorrow) {
    normalLabel = `Due ${timeStr} Tomorrow`;
  } else {
    normalLabel = `Due ${timeStr} · ${dayStr} ${monthStr}`;
  }

  return {
    label: normalLabel,
    tagType: "normal",
    isOverdue: false,
    targetDate,
    absoluteLabel,
  };
}

/**
 * Formats QA timestamp consistently:
 * - If today: "Passed QA at 22:15"
 * - If yesterday: "Passed QA Yesterday 23:41"
 * - If another date this year: "Passed QA 09 Nov 23:41"
 */
export function formatQaTimestamp(raw?: string | null, now: Date = new Date()): string {
  if (!raw) return "Passed QA Recently";
  const clean = raw.replace(/^Passed QA(\s+at)?\s*/i, "").trim();

  // Try parsing ISO or date
  const d = new Date(clean);
  if (!isNaN(d.getTime()) && (clean.includes("-") || clean.includes("T") || clean.includes("/"))) {
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getFullYear() === yesterday.getFullYear() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getDate() === yesterday.getDate();

    const h = d.getHours().toString().padStart(2, "0");
    const m = d.getMinutes().toString().padStart(2, "0");
    const timeStr = `${h}:${m}`;

    if (isToday) return `Passed QA at ${timeStr}`;
    if (isYesterday) return `Passed QA Yesterday ${timeStr}`;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dayStr = d.getDate().toString().padStart(2, "0");
    const monthStr = months[d.getMonth()];
    return `Passed QA ${dayStr} ${monthStr} ${timeStr}`;
  }

  // If clean already contains Yesterday or a month name
  if (/Yesterday|\d{1,2}\s+[A-Za-z]{3}/i.test(clean)) {
    return clean.startsWith("Passed QA") ? clean : `Passed QA ${clean}`;
  }

  // If clean is "HH:mm"
  const timeMatch = clean.match(/^(\d{1,2}:\d{2})/);
  if (timeMatch) {
    return `Passed QA at ${timeMatch[1]}`;
  }

  return `Passed QA at ${clean}`;
}

/**
 * Canonical due time label formatter ("Due 17:00 Today")
 */
export function formatDueTime(raw?: string | null): string {
  if (!raw) return "Due 17:00 Today";
  const parsed = parseDueStatus(raw);
  return parsed.label;
}

export interface SpecChipInput {
  tiers?: Array<{ tierNumber: number; panDiameterCm: number; flavor?: string; layersCount?: number }>;
  specs?: string[];
  diameterCm?: number;
  tiersCount?: number;
  flavor?: string;
}

function cleanShortFlavor(raw?: string): string {
  if (!raw) return "Vanilla";
  const s = raw.trim();
  if (/Matcha/i.test(s)) return "Uji Matcha";
  if (/Earl Grey/i.test(s)) return "Earl Grey";
  if (/Chocolate|Socola|Valrhona/i.test(s)) return "Chocolate";
  if (/Vanilla/i.test(s)) return "Vanilla";
  if (/Strawberry|Dâu/i.test(s)) return "Strawberry";
  if (/Red Velvet/i.test(s)) return "Red Velvet";
  if (/Tiramisu|Espresso/i.test(s)) return "Tiramisu";
  if (/Carrot/i.test(s)) return "Carrot";
  if (/Passion/i.test(s)) return "Passion";
  return s.split(" ")[0];
}

/**
 * Canonical short spec chip formatter shared across Kitchen and Decorator:
 * Single-tier: "T1 20cm · Uji Matcha"
 * Multi-tier:  "T1 26cm + T2 20cm + T3 14cm · Vanilla"
 */
export function formatSharedSpecChip(input: SpecChipInput): string {
  // Case A: Structured tiers array
  if (input.tiers && input.tiers.length > 0) {
    const shortFlavor = cleanShortFlavor(input.tiers[0].flavor || input.flavor);
    if (input.tiers.length === 1) {
      const t = input.tiers[0];
      return `T1 ${t.panDiameterCm}cm · ${shortFlavor}`;
    }
    const tiersStr = input.tiers.map((t) => `T${t.tierNumber} ${t.panDiameterCm}cm`).join(" + ");
    return `${tiersStr} · ${shortFlavor}`;
  }

  // Case B: Raw specs array (Decorator or legacy)
  if (input.specs && input.specs.length > 0) {
    const raw0 = input.specs[0] || "";
    const raw1 = input.specs[1] || "";
    const diaMatches = Array.from(raw0.matchAll(/(\d{2})cm/gi)).map((m) => parseInt(m[1], 10));
    const combined = `${raw0} ${raw1}`;
    const shortFlavor = cleanShortFlavor(combined || input.flavor);

    // Detect if multi-tier mentions exist
    const tierMatch = combined.match(/(?:(\d+)\s*(?:tier|tầng)|(\d+)-tier)/i);
    const parsedTierCount = tierMatch ? parseInt(tierMatch[1] || tierMatch[2], 10) : input.tiersCount || 1;

    if (diaMatches.length >= 2) {
      const tiersStr = diaMatches.map((d, i) => `T${i + 1} ${d}cm`).join(" + ");
      return `${tiersStr} · ${shortFlavor}`;
    }
    if (diaMatches.length === 1) {
      const base = diaMatches[0];
      if (parsedTierCount === 3) {
        const d2 = Math.max(14, base - 6);
        const d3 = Math.max(14, base - 12);
        return `T1 ${base}cm + T2 ${d2}cm + T3 ${d3}cm · ${shortFlavor}`;
      }
      if (parsedTierCount === 2) {
        const d2 = Math.max(14, base - 6);
        return `T1 ${base}cm + T2 ${d2}cm · ${shortFlavor}`;
      }
      return `T1 ${base}cm · ${shortFlavor}`;
    }
  }

  // Case C: Fallback diameter & tiers
  const tierCount = input.tiersCount || 1;
  const dia = input.diameterCm || 20;
  const shortFlavor = cleanShortFlavor(input.flavor);
  if (tierCount >= 3) {
    const d2 = Math.max(14, dia - 6);
    const d3 = Math.max(14, dia - 12);
    return `T1 ${dia}cm + T2 ${d2}cm + T3 ${d3}cm · ${shortFlavor}`;
  }
  if (tierCount === 2) {
    const d2 = Math.max(14, dia - 6);
    return `T1 ${dia}cm + T2 ${d2}cm · ${shortFlavor}`;
  }
  return `T1 ${dia}cm · ${shortFlavor}`;
}

export interface StatPill {
  label: string;
  count: number;
  colorDotClass: string;
  badgeBgClass?: string;
}
