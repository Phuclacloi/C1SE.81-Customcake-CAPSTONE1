---
type: physics
id: OKF-PHYSICS-TIER-DIAMETER
title: "Multi-Tier Structural Diameter & Slenderness Invariant (RQ3)"
description: "Authoritative mathematical and mechanical constraints governing tiered cake stability."
owner: "engineering-qa"
authority: "Research Question 3 (RQ3 Feasibility Accuracy Baseline >= 90%)"
version: "2.0.0"
tags: [physics, rq3, feasibility, stability, multi-tier]
effective_date: 2026-10-01T00:00:00Z
status: active
---

# MULTI-TIER STRUCTURAL DIAMETER & SLENDERNESS INVARIANT

### 1. Mathematical Formulation of Tier Stepping
For every multi-tier cake with $T \ge 2$ tiers, let $D_i$ denote the diameter in centimeters of tier $i$ (where $i=1$ is the bottom base tier, and $i=T$ is the uppermost top tier).

**The Stepping Rule**:
Every ascending tier MUST have a diameter strictly smaller than the supporting tier beneath it by at least 4.0 cm:
$$\Delta D_i = D_{i} - D_{i+1} \ge 4.0\text{ cm}, \quad \forall i \in \{1, \dots, T-1\}$$

**Inverted Pyramid Proscription**:
If $D_{i+1} \ge D_i$, the configuration violates gravitational equilibrium and is **STRICTLY REJECTED** (Collapse Probability $> 95\%$).

### 2. Supported Atelier Tier Scope & Base Dimension Minimums
CustomCakeAI Studio strictly supports **1-tier and 2-tier cakes ($T \in \{1, 2\}$)** for structural stability and safe metro motorbike courier delivery:
* **Single Tier ($T = 1$)**: $D_{base} \in [12.0, 32.0]\text{ cm}$. Canonical sizes: `16cm`, `20cm`, `24cm`, `28cm`.
* **Two Tiers ($T = 2$)**: Minimum $D_1 = 18.0\text{ cm}$ (canonical bases: `20cm`, `24cm`, `28cm`), Maximum $D_2 = D_1 - 4.0\text{ cm}$ with mandatory internal dowel support.
* **Three or More Tiers ($T \ge 3$)**: **STRICTLY BLOCKED AT OKF GATE 1** (exceeds online atelier structural and delivery transport boundary).

### 3. Slenderness & Aspect Ratio Constraint
Let $H_{total}$ be the total height of all tiers combined.
The slenderness ratio $\lambda$ relative to the base diameter $D_1$ must satisfy:
$$\lambda = \frac{H_{total}}{D_1} \le 1.8$$
If $\lambda > 1.8$, the cake is classified as "Overly Slender" and prone to toppling during delivery.

### 4. Direct Action & Feasibility Output
* **Feasible ($\text{status} = \text{FEASIBLE}$)**: $\Delta D \ge 4\text{cm}$ and $\lambda \le 1.8$.
* **Warning ($\text{status} = \text{WARNING}$)**: $\Delta D = 3\text{cm}$ or $1.6 < \lambda \le 1.8$. (Flagged for Sales Staff manual review).
* **Unfeasible ($\text{status} = \text{REJECTED}$)**: $\Delta D < 2\text{cm}$, inverted tiers, or $\lambda > 1.8$.
