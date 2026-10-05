import { create } from "zustand";
import { CakeCustomizationSpec } from "@/types/cake";

interface CakeStudioState {
  spec: CakeCustomizationSpec;
  setSize: (size: number) => void;
  setTiers: (tiers: number) => void;
  setFlavor: (flavor: string) => void;
  setFrostingColor: (color: string) => void;
  setLettering: (text: string, color?: string) => void;
  addTopper: (topper: string) => void;
  removeTopper: (topper: string) => void;
  setCashGift: (amount: number) => void;
  resetStudio: () => void;
}

const defaultSpec: CakeCustomizationSpec = {
  size: 20,
  tiers: 1,
  spongeFlavor: "Vanilla Chiffon",
  frostingColor: "#FFF8F4",
  letteringText: "Happy Birthday",
  letteringColor: "#4C0816",
  toppers: ["ACC-01"],
  accessories: [],
  cashGiftAmount: 0,
};

export const useCakeStudioStore = create<CakeStudioState>((set) => ({
  spec: defaultSpec,
  setSize: (size) => set((s) => ({ spec: { ...s.spec, size } })),
  setTiers: (tiers) => set((s) => ({ spec: { ...s.spec, tiers } })),
  setFlavor: (spongeFlavor) => set((s) => ({ spec: { ...s.spec, spongeFlavor } })),
  setFrostingColor: (frostingColor) => set((s) => ({ spec: { ...s.spec, frostingColor } })),
  setLettering: (letteringText, color) =>
    set((s) => ({
      spec: { ...s.spec, letteringText, letteringColor: color || s.spec.letteringColor },
    })),
  addTopper: (topper) =>
    set((s) => ({
      spec: { ...s.spec, toppers: [...s.spec.toppers, topper] },
    })),
  removeTopper: (topper) =>
    set((s) => ({
      spec: { ...s.spec, toppers: s.spec.toppers.filter((t) => t !== topper) },
    })),
  setCashGift: (cashGiftAmount) => set((s) => ({ spec: { ...s.spec, cashGiftAmount } })),
  resetStudio: () => set({ spec: defaultSpec }),
}));
