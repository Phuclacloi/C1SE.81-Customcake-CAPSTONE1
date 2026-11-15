/**
 * useCakeRecommendation — Industry-Standard Content-Based Recommendation Engine
 *
 * Professional Architecture (Hierarchical Information Retrieval):
 * 1. Exact Literal Overlap Tier (Highest Priority):
 *    - Cakes sharing exact whole-words in title (e.g. "bánh socola doraemon" <-> "bánh socola nobia" both share "socola").
 *    - Words match by WHOLE WORD equality (NOT loose substring like "on" in "almond").
 * 2. Cross-Lingual & Domain Synonym Tier (Second Priority):
 *    - "socola" <-> "chocolate", "cocoa", "fudge", "truffle"
 *    - "dâu" <-> "strawberry"
 *    - "trà xanh" <-> "matcha", "uji"
 *    - "cà phê" <-> "coffee", "espresso", "tiramisu"
 * 3. Strict Relevance & Zero False Positive:
 *    - Non-relevant cakes NEVER appear.
 *    - If NO cake in the catalog matches keywords or themes, returns an empty array ([])!
 *    - The UI displays a clear English message: "No similar cake models found in this collection".
 */

import { useState, useMemo } from "react";
import { MenuCakeItem } from "@/components/Client/Menu/types";

export interface RecommendedCakeItem extends MenuCakeItem {
  relevanceScore: number;
  matchScorePercent: number;
  matchReason: string;
  matchedKeywords: string[];
}

// Stop words that do not distinguish cake flavors or styles
const STOP_WORDS = new Set([
  // Vietnamese generic
  "bánh",
  "banh",
  "các",
  "cac",
  "và",
  "va",
  "với",
  "voi",
  "cho",
  "của",
  "cua",
  "loại",
  "loai",
  "mẫu",
  "mau",
  // English generic
  "cake",
  "cakes",
  "with",
  "and",
  "the",
  "a",
  "an",
  "of",
  "in",
  "on",
  "at",
  "to",
  "by",
  "for",
  "from",
  "box",
  "pcs",
  "jar",
  "size",
  "tier",
  "tiers",
  "special",
  "grand",
  "artisan",
  "artisanal",
  "recipe",
  "fresh",
  "daily",
  "premium",
  "delicacies",
  "showcase",
]);

// Domain Knowledge Base: Culinary Synonyms
const SYNONYM_MAP: Record<string, string> = {
  // Chocolate cluster
  "socola": "chocolate",
  "chocolate": "chocolate",
  "choc": "chocolate",
  "cocoa": "chocolate",
  "cacao": "chocolate",
  "fudge": "chocolate",
  "truffle": "chocolate",
  "ganache": "chocolate",

  // Strawberry / Berry cluster
  "strawberry": "strawberry",
  "strawberries": "strawberry",
  "dâu": "strawberry",
  "dau": "strawberry",

  // Matcha cluster
  "matcha": "matcha",
  "greentea": "matcha",
  "uji": "matcha",

  // Vanilla cluster
  "vanilla": "vanilla",
  "vani": "vanilla",

  // Coffee cluster
  "espresso": "coffee",
  "coffee": "coffee",
  "tiramisu": "coffee",
  "macchiato": "coffee",
  "cà phê": "coffee",
  "ca phe": "coffee",

  // Cheese cluster
  "cheese": "cheese",
  "cheesecake": "cheese",
  "phô mai": "cheese",
  "pho mai": "cheese",

  // Salted Egg
  "trứng muối": "salted_egg",
  "salted egg": "salted_egg",
};

export function removeAccents(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function extractSemanticTokens(text: string): { original: string; canonical: string }[] {
  if (!text) return [];
  const clean = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w) && !STOP_WORDS.has(removeAccents(w)));

  return clean.map((word) => {
    const unaccented = removeAccents(word);
    const canonical = SYNONYM_MAP[word] || SYNONYM_MAP[unaccented] || unaccented;
    return { original: word, canonical };
  });
}

export function useCakeRecommendation(
  allCakes: MenuCakeItem[],
  searchQuery?: string,
  initialCakeId?: string | null
) {
  const [selectedCakeId, setSelectedCakeId] = useState<string | null>(initialCakeId || null);

  const recommendations = useMemo<RecommendedCakeItem[]>(() => {
    if (!allCakes || allCakes.length === 0) return [];

    let targetTokens: { original: string; canonical: string }[] = [];
    let sourceCake: MenuCakeItem | undefined;

    const trimmedQuery = searchQuery?.trim().toLowerCase();
    if (trimmedQuery && trimmedQuery.length >= 2) {
      targetTokens = extractSemanticTokens(trimmedQuery);
    } else if (selectedCakeId) {
      sourceCake = allCakes.find(
        (c) =>
          c.id.toLowerCase() === selectedCakeId.toLowerCase() ||
          c.name.toLowerCase() === selectedCakeId.toLowerCase()
      );
      if (sourceCake) {
        targetTokens = extractSemanticTokens(sourceCake.name);
      }
    }

    if (targetTokens.length === 0) {
      return [];
    }

    const candidatePool = sourceCake
      ? allCakes.filter(
          (c) =>
            c.id.toLowerCase() !== sourceCake?.id.toLowerCase() &&
            c.name.toLowerCase() !== sourceCake?.name.toLowerCase()
        )
      : allCakes;

    const scoredMatches: RecommendedCakeItem[] = [];

    for (const candidate of candidatePool) {
      const candidateTokens = extractSemanticTokens(candidate.name);
      const candidateDescTokens = extractSemanticTokens(candidate.desc || "");

      // 1. Exact Literal Overlap in Title (Highest weight - STRICT WHOLE WORD EQUALITY)
      const exactTitleMatches: string[] = [];
      // 2. Cross-lingual / Synonym Overlap in Title (Second weight)
      const synonymTitleMatches: string[] = [];

      for (const t of targetTokens) {
        const exactMatch = candidateTokens.find(
          (ct) => ct.original === t.original || ct.canonical === t.canonical
        );
        if (exactMatch) {
          if (exactMatch.original === t.original) {
            exactTitleMatches.push(t.original);
          } else {
            synonymTitleMatches.push(t.original);
          }
        }
      }

      // 3. Exact / Synonym Overlap in Description (Subtle weight - STRICT WHOLE WORD EQUALITY)
      const descMatches: string[] = [];
      for (const t of targetTokens) {
        if (!exactTitleMatches.includes(t.original) && !synonymTitleMatches.includes(t.original)) {
          const foundDesc = candidateDescTokens.find(
            (cdt) => cdt.original === t.original || cdt.canonical === t.canonical
          );
          if (foundDesc) {
            descMatches.push(t.original);
          }
        }
      }

      const totalMatchedCount = exactTitleMatches.length + synonymTitleMatches.length + descMatches.length;

      // Strict Recommender Rule: ONLY recommend if there is a real semantic connection
      if (totalMatchedCount > 0) {
        const rawScore =
          exactTitleMatches.length * 100 +
          synonymTitleMatches.length * 40 +
          descMatches.length * 15;

        const matchPercent = exactTitleMatches.length > 0
          ? Math.min(99, Math.round((exactTitleMatches.length / targetTokens.length) * 100))
          : Math.min(85, Math.max(30, Math.round((synonymTitleMatches.length / targetTokens.length) * 80)));

        let reason = "";
        if (exactTitleMatches.length > 0) {
          reason = `Exact keyword "${exactTitleMatches.slice(0, 2).join('", "')}"`;
        } else if (synonymTitleMatches.length > 0) {
          reason = `Shared theme "${synonymTitleMatches.slice(0, 2).join('", "')}"`;
        } else {
          reason = `Flavor note "${descMatches.slice(0, 2).join('", "')}"`;
        }

        scoredMatches.push({
          ...candidate,
          relevanceScore: rawScore,
          matchScorePercent: matchPercent,
          matchReason: reason,
          matchedKeywords: [...exactTitleMatches, ...synonymTitleMatches, ...descMatches],
        });
      }
    }

    // Sort descending by relevance score: Exact keyword match -> Synonym match -> Desc match
    scoredMatches.sort((a, b) => b.relevanceScore - a.relevanceScore);

    // Return at most Top 5 items
    return scoredMatches.slice(0, 5);
  }, [allCakes, searchQuery, selectedCakeId]);

  return {
    selectedCakeId,
    selectCake: (id: string) => setSelectedCakeId(id),
    recommendations,
    isComputing: false,
  };
}
