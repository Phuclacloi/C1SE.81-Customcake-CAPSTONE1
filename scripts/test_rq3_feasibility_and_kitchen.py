"""
RQ3 SCIENTIFIC BENCHMARK & EXPERIMENTAL VALIDATION SUITE
Author: Thông (CustomCakeAI Lead Engineer - RQ3)
Target: Evaluate Feasibility Engine against 100 Ground Truth Confectionery Physics Cases.
Scientific Requirement: F1-Score >= 90.0%
"""

import sys
from pathlib import Path

# Add backend directory to sys.path
be_dir = Path(r"D:\CAPSTONE1_C1SE81\CAPSTONE1\CODE\BE_cakeAI_1.0")
if str(be_dir) not in sys.path:
    sys.path.insert(0, str(be_dir))

from typing import List, Dict, Any
from app.services.feasibility_service import FeasibilityRuleEngine

# Reconfigure stdout for utf-8
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def generate_100_rq3_dataset() -> List[Dict[str, Any]]:
    dataset = []

    # --------------------------------------------------------------------------
    # GROUP A: 50 GROUND TRUTH FEASIBLE CASES (y_true = True)
    # --------------------------------------------------------------------------
    # A1. Single-tier standard cakes (15 cases)
    for d in [14.0, 16.0, 18.0, 20.0, 22.0, 24.0, 26.0, 28.0, 30.0]:
        dataset.append({
            "id": f"FEASIBLE_1TIER_{d}",
            "tiers": 1,
            "base_diameter_cm": d,
            "sponge_flavor": "Butter Cake",
            "total_height_cm": 10.0,
            "y_true": True,
            "description": f"Bánh 1 tầng chuẩn {d}cm"
        })
    for d in [16.0, 18.0, 20.0, 22.0, 24.0, 26.0]:
        dataset.append({
            "id": f"FEASIBLE_1TIER_CHIFFON_{d}",
            "tiers": 1,
            "base_diameter_cm": d,
            "sponge_flavor": "Vanilla Chiffon",
            "total_height_cm": 10.0,
            "y_true": True,
            "description": f"Bánh 1 tầng cốt Chiffon {d}cm"
        })

    # A2. 2-tier structurally valid cakes (18 cases)
    # Tiers info: lower - upper >= 4cm, Butter Cake or Chiffon with dowel, aspect ratio <= 1.8
    valid_2tiers = [
        (20.0, 16.0, "Butter Cake"), (22.0, 16.0, "Butter Cake"), (22.0, 18.0, "Butter Cake"),
        (24.0, 18.0, "Butter Cake"), (24.0, 16.0, "Butter Cake"), (24.0, 20.0, "Butter Cake"),
        (26.0, 20.0, "Valrhona Chocolate 70%"), (26.0, 18.0, "Valrhona Chocolate 70%"),
        (28.0, 22.0, "Red Velvet & Cream Cheese"), (28.0, 20.0, "Red Velvet & Cream Cheese"),
        (20.0, 16.0, "Vanilla Chiffon"), (22.0, 16.0, "Vanilla Chiffon"),
        (24.0, 18.0, "Vanilla Chiffon"), (26.0, 20.0, "Matcha Uji & White Peach"),
        (22.0, 16.0, "Earl Grey & Bergamot"), (24.0, 18.0, "Genoise Classic"),
        (26.0, 20.0, "Pound Cake"), (28.0, 22.0, "Butter Cake")
    ]
    for idx, (b, u, sp) in enumerate(valid_2tiers, 1):
        dataset.append({
            "id": f"FEASIBLE_2TIER_{idx}",
            "tiers": 2,
            "base_diameter_cm": b,
            "sponge_flavor": sp,
            "tiers_info": [
                {"tier_index": 1, "diameter_cm": b, "height_cm": 10.0},
                {"tier_index": 2, "diameter_cm": u, "height_cm": 10.0}
            ],
            "total_height_cm": 20.0,
            "y_true": True,
            "description": f"Bánh 2 tầng hợp lệ: {b}cm - {u}cm ({sp})"
        })

    # A3. 3-tier and 4-tier structurally sound cakes (17 cases)
    # Stepping >= 4cm, Butter Cake / Class A load-bearing, aspect ratio <= 1.8
    valid_multitier = [
        ([24.0, 18.0, 14.0], "Butter Cake"),
        ([26.0, 20.0, 14.0], "Butter Cake"),
        ([26.0, 20.0, 16.0], "Valrhona Chocolate 70%"),
        ([28.0, 22.0, 16.0], "Valrhona Chocolate 70%"),
        ([28.0, 22.0, 18.0], "Red Velvet & Cream Cheese"),
        ([30.0, 24.0, 18.0], "Red Velvet & Cream Cheese"),
        ([26.0, 20.0, 14.0], "Pound Cake"),
        ([28.0, 22.0, 16.0], "Butter Cake"),
        ([30.0, 24.0, 18.0], "Butter Cake"),
        ([32.0, 26.0, 20.0], "Butter Cake"),
        ([28.0, 22.0, 16.0, 12.0], "Butter Cake"),
        ([30.0, 24.0, 18.0, 12.0], "Butter Cake"),
        ([32.0, 26.0, 20.0, 14.0], "Valrhona Chocolate 70%"),
        ([32.0, 26.0, 20.0, 16.0], "Red Velvet & Cream Cheese"),
        ([30.0, 24.0, 18.0, 14.0], "Pound Cake"),
        ([28.0, 22.0, 18.0, 14.0], "Butter Cake"),
        ([32.0, 28.0, 22.0, 16.0], "Butter Cake")
    ]
    for idx, (tiers_list, sp) in enumerate(valid_multitier, 1):
        t_info = [{"tier_index": i, "diameter_cm": d, "height_cm": 9.5} for i, d in enumerate(tiers_list, 1)]
        dataset.append({
            "id": f"FEASIBLE_MULTITIER_{idx}",
            "tiers": len(tiers_list),
            "base_diameter_cm": tiers_list[0],
            "sponge_flavor": sp,
            "tiers_info": t_info,
            "total_height_cm": len(tiers_list) * 9.5,
            "y_true": True,
            "description": f"Bánh {len(tiers_list)} tầng hợp lệ: {tiers_list} ({sp})"
        })

    assert len(dataset) == 50, f"Expected 50 feasible cases, got {len(dataset)}"

    # --------------------------------------------------------------------------
    # GROUP B: 50 GROUND TRUTH INFEASIBLE CASES (y_true = False)
    # --------------------------------------------------------------------------
    # B1. Phi lý 1: Đầu to đít teo, tầng bằng nhau, chênh lệch < 4cm (18 cases)
    infeasible_diameter = [
        # Đầu to đít teo
        ([16.0, 22.0], "Butter Cake", "Trường hợp phi lý 1 trong prompt: 16cm đáy - 22cm đỉnh"),
        ([18.0, 20.0], "Butter Cake", "Tầng 2 (20cm) to hơn tầng 1 (18cm)"),
        ([20.0, 24.0], "Butter Cake", "Tầng 2 (24cm) to hơn tầng 1 (20cm)"),
        ([24.0, 18.0, 20.0], "Butter Cake", "Tầng 3 (20cm) to hơn tầng 2 (18cm)"),
        ([22.0, 16.0, 18.0], "Butter Cake", "Tầng 3 (18cm) to hơn tầng 2 (16cm)"),
        ([26.0, 20.0, 14.0, 16.0], "Butter Cake", "Tầng 4 (16cm) to hơn tầng 3 (14cm)"),
        # Tầng bằng nhau (không có gờ chịu lực)
        ([20.0, 20.0], "Butter Cake", "2 tầng bằng nhau 20cm - 20cm"),
        ([22.0, 22.0], "Butter Cake", "2 tầng bằng nhau 22cm - 22cm"),
        ([24.0, 24.0], "Butter Cake", "2 tầng bằng nhau 24cm - 24cm"),
        ([20.0, 20.0, 20.0], "Butter Cake", "3 tầng bằng nhau 20cm - 20cm - 20cm"),
        ([24.0, 18.0, 18.0], "Butter Cake", "Tầng 2 và 3 bằng nhau (18cm - 18cm)"),
        ([26.0, 26.0, 20.0], "Butter Cake", "Tầng 1 và 2 bằng nhau (26cm - 26cm)"),
        # Chênh lệch < 4cm
        ([20.0, 18.0], "Butter Cake", "Chênh lệch chỉ 2cm (20cm - 18cm)"),
        ([22.0, 20.0], "Butter Cake", "Chênh lệch chỉ 2cm (22cm - 20cm)"),
        ([24.0, 22.0], "Butter Cake", "Chênh lệch chỉ 2cm (24cm - 22cm)"),
        ([24.0, 18.0, 16.0], "Butter Cake", "Tầng 2-3 chênh lệch chỉ 2cm (18cm - 16cm)"),
        ([26.0, 23.0, 18.0], "Butter Cake", "Tầng 1-2 chênh lệch 3cm (< 4cm)"),
        ([10.0], "Butter Cake", "Đường kính 10cm < 12cm tối thiểu")
    ]
    for idx, (tiers_list, sp, desc) in enumerate(infeasible_diameter, 1):
        t_info = [{"tier_index": i, "diameter_cm": d, "height_cm": 10.0} for i, d in enumerate(tiers_list, 1)]
        dataset.append({
            "id": f"INFEASIBLE_DIAMETER_{idx}",
            "tiers": len(tiers_list),
            "base_diameter_cm": tiers_list[0],
            "sponge_flavor": sp,
            "tiers_info": t_info,
            "total_height_cm": len(tiers_list) * 10.0,
            "y_true": False,
            "description": desc
        })

    # B2. Phi lý 2: Cốt bánh chịu tải sai (Chiffon/Mousse làm 3-4 tầng) (16 cases)
    infeasible_sponge = [
        ([24.0, 18.0, 14.0], "Vanilla Chiffon", "Cốt Chiffon 3 tầng nặng 6kg đè bẹp dúm"),
        ([26.0, 20.0, 14.0], "Strawberry Chiffon", "Cốt Chiffon dâu 3 tầng"),
        ([26.0, 20.0, 16.0], "Matcha Uji & White Peach", "Cốt Matcha Chiffon 3 tầng xốp mềm"),
        ([28.0, 22.0, 16.0], "Japanese Cotton Sponge", "Cốt Cotton Sponge 3 tầng mềm như mây"),
        ([24.0, 18.0, 14.0], "Mousse Mango Coconut", "Cốt Mousse 3 tầng lạnh dễ sụt lún"),
        ([26.0, 20.0, 16.0], "Mousse Chocolate", "Cốt Mousse socola 3 tầng"),
        ([28.0, 22.0, 16.0, 12.0], "Vanilla Chiffon", "Cốt Chiffon 4 tầng quá tải nghiêm trọng"),
        ([30.0, 24.0, 18.0, 12.0], "Japanese Cotton Sponge", "Cốt Cotton Sponge 4 tầng"),
        ([32.0, 26.0, 20.0, 14.0], "Mousse Passionfruit", "Cốt Mousse 4 tầng"),
        ([28.0, 22.0, 18.0, 14.0], "Bông lan mềm Chiffon", "Cốt bông lan mềm 4 tầng"),
        ([26.0, 20.0, 14.0], "Chiffon lá dứa", "Cốt Chiffon 3 tầng"),
        ([28.0, 22.0, 16.0], "Chiffon cam tươi", "Cốt Chiffon 3 tầng"),
        ([30.0, 24.0, 18.0], "Mousse dâu tây", "Cốt Mousse 3 tầng"),
        ([30.0, 24.0, 18.0, 14.0], "Chiffon việt quất", "Cốt Chiffon 4 tầng"),
        ([32.0, 26.0, 20.0], "Cotton Sponge phô mai", "Cốt Cotton Sponge 3 tầng"),
        ([26.0, 20.0, 14.0], "Xốp nhẹ chiffon", "Cốt xốp nhẹ 3 tầng")
    ]
    for idx, (tiers_list, sp, desc) in enumerate(infeasible_sponge, 1):
        t_info = [{"tier_index": i, "diameter_cm": d, "height_cm": 10.0} for i, d in enumerate(tiers_list, 1)]
        dataset.append({
            "id": f"INFEASIBLE_SPONGE_{idx}",
            "tiers": len(tiers_list),
            "base_diameter_cm": tiers_list[0],
            "sponge_flavor": sp,
            "tiers_info": t_info,
            "total_height_cm": len(tiers_list) * 10.0,
            "y_true": False,
            "description": desc
        })

    # B3. Phi lý 3: Tỉ lệ chiều cao quá khổ / Tháp bánh cao lênh khênh (16 cases)
    # Aspect Ratio > 1.8 (total_height / base_diameter > 1.8)
    infeasible_aspect = [
        (16.0, 36.0, 3, "Đế 16cm cao 36cm (Aspect ratio = 2.25 > 1.8)"),
        (16.0, 32.0, 3, "Đế 16cm cao 32cm (Aspect ratio = 2.00 > 1.8)"),
        (14.0, 30.0, 2, "Đế 14cm cao 30cm (Aspect ratio = 2.14 > 1.8)"),
        (18.0, 38.0, 3, "Đế 18cm cao 38cm (Aspect ratio = 2.11 > 1.8)"),
        (18.0, 35.0, 3, "Đế 18cm cao 35cm (Aspect ratio = 1.94 > 1.8)"),
        (20.0, 42.0, 4, "Đế 20cm cao 42cm (Aspect ratio = 2.10 > 1.8)"),
        (20.0, 39.0, 3, "Đế 20cm cao 39cm (Aspect ratio = 1.95 > 1.8)"),
        (22.0, 45.0, 4, "Đế 22cm cao 45cm (Aspect ratio = 2.05 > 1.8)"),
        (22.0, 42.0, 4, "Đế 22cm cao 42cm (Aspect ratio = 1.91 > 1.8)"),
        (16.0, 35.0, 2, "Đế 16cm 2 tầng siêu cao 35cm (Aspect ratio = 2.19 > 1.8)"),
        (14.0, 28.0, 2, "Đế 14cm cao 28cm (Aspect ratio = 2.00 > 1.8)"),
        (18.0, 36.0, 3, "Đế 18cm cao 36cm (Aspect ratio = 2.00 > 1.8)"),
        (20.0, 40.0, 3, "Đế 20cm cao 40cm (Aspect ratio = 2.00 > 1.8)"),
        (16.0, 30.0, 2, "Đế 16cm cao 30cm (Aspect ratio = 1.88 > 1.8)"),
        (22.0, 44.0, 4, "Đế 22cm cao 44cm (Aspect ratio = 2.00 > 1.8)"),
        (24.0, 48.0, 4, "Đế 24cm cao 48cm (Aspect ratio = 2.00 > 1.8)")
    ]
    for idx, (b, h, t_cnt, desc) in enumerate(infeasible_aspect, 1):
        dataset.append({
            "id": f"INFEASIBLE_ASPECT_{idx}",
            "tiers": t_cnt,
            "base_diameter_cm": b,
            "sponge_flavor": "Butter Cake",
            "total_height_cm": h,
            "y_true": False,
            "description": desc
        })

    assert len(dataset) == 100, f"Total dataset must be exactly 100 cases, got {len(dataset)}"
    return dataset


def run_benchmark():
    print("=" * 80)
    print("  CUSTOMCAKEAI — FEASIBILITY ENGINE (RQ3 EMPIRICAL BENCHMARK)")
    print("  Principal Investigator: Thông (CustomCakeAI Lead Engineer)")
    print("=" * 80)

    dataset = generate_100_rq3_dataset()
    tp = 0
    fp = 0
    tn = 0
    fn = 0

    mismatches = []

    for item in dataset:
        res = FeasibilityRuleEngine.check_integrity(
            diameter_cm=item["base_diameter_cm"],
            tiers=item["tiers"],
            sponge_flavor=item["sponge_flavor"],
            total_height_cm=item.get("total_height_cm"),
            tiers_info=item.get("tiers_info")
        )
        y_pred = res["is_feasible"]
        y_true = item["y_true"]

        if y_true and y_pred:
            tp += 1
        elif not y_true and not y_pred:
            tn += 1
        elif not y_true and y_pred:
            fp += 1
            mismatches.append((item, res, "False Positive (Should be rejected)"))
        elif y_true and not y_pred:
            fn += 1
            mismatches.append((item, res, "False Negative (Should be accepted)"))

    total = len(dataset)
    accuracy = (tp + tn) / total
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1_score = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0

    print(f"\n[CONFUSION MATRIX — 100 EXPERIMENTAL SAMPLES]")
    print(f"  +---------------------------+---------------------------+")
    print(f"  | True Positive  (TP): {tp:3d}  | False Positive (FP): {fp:3d}  |")
    print(f"  +---------------------------+---------------------------+")
    print(f"  | False Negative (FN): {fn:3d}  | True Negative  (TN): {tn:3d}  |")
    print(f"  +---------------------------+---------------------------+")

    print(f"\n[RQ3 SCIENTIFIC METRICS]")
    print(f"  - Total Test Cases : {total}")
    print(f"  - Accuracy         : {accuracy * 100:.2f}%")
    print(f"  - Precision        : {precision * 100:.2f}%")
    print(f"  - Recall           : {recall * 100:.2f}%")
    print(f"  - F1-Score         : {f1_score * 100:.2f}% (Target: >= 90.0%)")

    if f1_score >= 0.90:
        print(f"\n>>> [PASSED] RQ3 SCIENTIFIC TARGET ACHIEVED: F1-Score = {f1_score * 100:.2f}% >= 90.0% <<<")
    else:
        print(f"\n>>> [FAILED] F1-Score {f1_score * 100:.2f}% < 90.0% <<<")

    if mismatches:
        print(f"\n[MISMATCH DIAGNOSTICS ({len(mismatches)})]:")
        for m, r, reason in mismatches:
            print(f"  - {m['id']}: {reason} | Violations: {r.get('violations')}")

    return {
        "total": total,
        "tp": tp, "fp": fp, "tn": tn, "fn": fn,
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1_score": f1_score
    }


if __name__ == "__main__":
    run_benchmark()
