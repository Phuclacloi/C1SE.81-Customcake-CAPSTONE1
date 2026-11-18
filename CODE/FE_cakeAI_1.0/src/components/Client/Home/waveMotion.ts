import type { CSSProperties } from "react";

/**
 * Staggered "rising wave" entrance used by the Home slide stage.
 * Each item rises from below with a soft overshoot, one after another.
 */
export function waveStyle(
  active: boolean,
  index: number,
  baseDelayMs = 280,
  stepMs = 130
): CSSProperties {
  return {
    opacity: active ? 1 : 0,
    transform: active
      ? "translate3d(0, 0, 0) scale(1)"
      : "translate3d(0, 96px, 0) scale(0.94)",
    transition: active
      ? "opacity 700ms ease-out, transform 950ms cubic-bezier(0.22, 1.25, 0.36, 1)"
      : "opacity 260ms ease-in, transform 260ms ease-in",
    transitionDelay: active ? `${baseDelayMs + index * stepMs}ms` : "0ms",
    willChange: "transform, opacity",
  };
}

/** Soft fade-up for slide headings. */
export function riseStyle(active: boolean, delayMs = 120): CSSProperties {
  return {
    opacity: active ? 1 : 0,
    transform: active ? "translate3d(0, 0, 0)" : "translate3d(0, 28px, 0)",
    transition: active
      ? "opacity 700ms ease-out, transform 800ms cubic-bezier(0.22, 1, 0.36, 1)"
      : "opacity 220ms ease-in, transform 220ms ease-in",
    transitionDelay: active ? `${delayMs}ms` : "0ms",
  };
}
