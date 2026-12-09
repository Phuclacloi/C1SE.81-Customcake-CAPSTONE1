---
type: policy
id: OKF-POLICY-SKETCH-RECOGNIZABILITY
title: "2D Canvas Sketch Recognizability & Anti-Scribble Gate"
description: "Authoritative rule validating whether a customer's 2D canvas drawing contains recognizable decorative motifs before invoking image generation tokens."
owner: "ai-pipeline-lead"
authority: "CustomCakeAI Studio Option 3 Design Specification"
version: "1.0.0"
tags: [sketch, canvas, recognizability, okf, anti-scribble, token-guard]
effective_date: 2026-11-15T00:00:00Z
status: active
min_confidence_default: 0.45
min_motifs_required: 1
allow_scribble: false
---

# 2D CANVAS SKETCH RECOGNIZABILITY GATE (OKF)

### 1. Purpose
Before invoking generative image synthesis (`images/generations`), every 2D Canvas sketch from Option 3 must pass both:
1. **Structural Ink Check (Gate 0 - Browser):** Ensures the canvas has meaningful strokes and is not an empty board or pure random scribble.
2. **Vision Motif Check (Gate 3 - AI Vision):** Inspects the rendered PNG snapshot via vision analysis to verify that recognizable confectionery or celebration motifs are present and comply with bakery scope policies.

### 2. Tunable Default Thresholds
*Note: These numeric thresholds are initial tunable operational defaults, not validated benchmark metrics.*
- `min_confidence_default`: `0.45` — minimum vision confidence required when motifs are identified.
- `min_motifs_required`: `1` — at least one identifiable shape, motif, figurine, flower, geometric pattern, or readable lettering element must be recognized.
- `allow_scribble`: `false` — chaotic overlapping scribbles (`is_scribble == true`) with no discernible theme are rejected before image synthesis.

### 3. Rejection Handling & User Guidance
When a sketch is rejected at Gate 3:
1. Consume **zero image-generation tokens**.
2. Return `HTTP 422` with `code: "SKETCH_UNRECOGNIZABLE"` and actionable tips so the customer can draw a clearer shape (e.g., snowman, Christmas tree, star, heart, flower, bow, candle, happy birthday banner) rather than leaving random loops.
