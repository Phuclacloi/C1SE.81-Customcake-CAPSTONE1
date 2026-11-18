/**
 * CUSTOMCAKEAI - BUTTERCREAM PALETTE RESOLVER
 * Maps 13 canonical studio frosting colors to exact hex codes.
 */

export const FROSTING_HEX_MAP: Record<string, string> = {
  "blush pink": "#FAD2E1",
  "pastel rose": "#F4C2C2",
  "ruby red": "#D32F2F",
  "peach apricot": "#FFCCBC",
  "butter cream": "#FFF8E7",
  "buttercream": "#FFF8E7",
  "pastel lemon": "#FFF9C4",
  "fresh mint": "#C8E6C9",
  "sage green": "#D8F3DC",
  "sky blue": "#BEE1E6",
  "baby lavender": "#E1BEE7",
  "dusty lilac": "#D1C4E9",
  "pure white": "#FFFFFF",
  "soft ganache": "#8D6E63",
  "matcha jade": "#D4E09B",
  "matcha": "#D4E09B",
  "vanilla / blanc pure": "#FFF8F4",
  "vanilla": "#FFF8F4",
  "blanc pure": "#FFF8F4",
  "royal burgundy": "#4C0816",
  "gold leaf dust": "#C9A45C",
};

/**
 * Returns hex color code for a given frosting color name or hex value.
 * Defaults to warm gourmet Butter Cream (#FFF8E7) if null/empty.
 */
export function getFrostingHex(nameOrHex?: string | null): string {
  if (!nameOrHex) return "#FFF8E7";
  const trimmed = nameOrHex.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("rgb")) return trimmed;

  const lower = trimmed.toLowerCase();
  if (FROSTING_HEX_MAP[lower]) return FROSTING_HEX_MAP[lower];

  for (const [key, hex] of Object.entries(FROSTING_HEX_MAP)) {
    if (lower.includes(key)) return hex;
  }
  return "#FFF8E7";
}
