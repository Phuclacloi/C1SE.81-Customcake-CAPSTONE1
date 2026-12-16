---
type: pricing
id: OKF-PRICING-FIVE-PART
title: "Five-Part Ledger Accounting Formula Specification"
description: "Authoritative transparent cost calculation for custom artisanal celebration cakes."
owner: "finance-accounting"
authority: "Sales & Finance Invariant Baseline"
version: "2.0.0"
tags: [pricing, ledger, accounting, formula]
status: active
---

# FIVE-PART LEDGER ACCOUNTING FORMULA

### 1. Mathematical Grand Total Formula (VAT-Inclusive — Decree 123/2020/ND-CP)
The final price of any custom celebration cake is calculated transparently across 5 additive components (all cake prices include 10% VAT):

$$\text{Cake Revenue} = \text{Base Size Price} + \text{Tier Surcharge} + \text{Sponge Flavor Surcharge} + \text{Frosting Surcharge}$$
$$\text{Grand Total} = \max\left(0, \text{Cake Revenue} - \text{Voucher Discount}\right) + \text{Delivery Fee}$$

Included 10% VAT is displayed as an informative tax breakdown: $\text{VAT}_{included} = \text{round}\left(\text{Taxable Base} - \frac{\text{Taxable Base}}{1.1}\right)$.

### 2. Canonical Live Pricing Matrix (Managed in Admin Pricing Console)
1. **Base Size Price (Diameter)**:
   - `16cm`: `100,000 VND` | `20cm`: `120,000 VND` | `24cm`: `140,000 VND` | `28cm`: `160,000 VND`
2. **Structural Tiers Surcharge (Strictly 1–2 Tiers Supported)**:
   - `1 Tier`: `+0 VND`
   - `2 Tiers`: `+20,000 VND`
   - `3+ Tiers`: Strictly blocked at OKF Gate 1 and Admin Pricing API
3. **Sponge Flavor Surcharge**:
   - `Vanille de Madagascar`: `+0 VND`
   - `Valrhona Chocolate 70%`, `Red Velvet & Cream Cheese`, `Kyoto Uji Matcha Organic`, `Earl Grey Lavender Infusion`: `+10,000 VND`
4. **Artisanal Frosting Surcharge**:
   - Standard (`Butter Cream`, `Pure White`): `+0 VND`
   - Pastel / Specialty tones: `+5,000 VND` to `+10,000 VND`
5. **Delivery Fee (3-Tier OSM/OSRM Routing from 439 Phan Chau Trinh, Da Nang)**:
   - $\le 2.0\text{ km}$ or Self-Pickup or Order $\ge 500,000\text{ VND}$: **Free (`0 VND`)**
   - $> 2.0\text{ km}$ to $10.0\text{ km}$: tiered metro courier tariff
   - $> 10.0\text{ km}$: Self-Pickup required (courier delivery disabled to protect cake structure)
