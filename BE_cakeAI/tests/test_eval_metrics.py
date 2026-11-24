import csv
import math
import sys
from pathlib import Path

import pytest

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from scripts.eval_recommendation import (
    bootstrap_ci,
    cohens_kappa,
    compute_kappa_from_rows,
    evaluate_system,
    lock_split_queries,
    precision_at_k,
    rank_b1_category_match,
    rank_b2_color_plus_category,
    rank_b3_phi_long_keyword_scorer,
    rank_m1_clip_exact_cosine,
    rank_m2_clip_rerank_mmr,
    recall_at_k,
    reciprocal_rank,
    run_judgments_evaluation,
    top_1_hit,
)


def test_hand_computed_metrics_standard_and_rank_beyond_k():
    # Rel has 3 items; ranked list hits at rank 2 and rank 4 -> 2 hits in Top-5
    rel = {"c2", "c4", "c7"}
    ranked = ["c1", "c2", "c3", "c4", "c5", "c6", "c7"]

    assert math.isclose(precision_at_k(ranked, rel, k=5), 2.0 / 5.0, rel_tol=1e-9)
    assert math.isclose(recall_at_k(ranked, rel, k=5), 2.0 / 3.0, rel_tol=1e-9)
    assert top_1_hit(ranked, rel) == 0.0
    assert math.isclose(reciprocal_rank(ranked, rel), 1.0 / 2.0, rel_tol=1e-9)

    # First relevant item only at rank 7 (outside Top-5)
    rel_late = {"c7"}
    assert precision_at_k(ranked, rel_late, k=5) == 0.0
    assert recall_at_k(ranked, rel_late, k=5) == 0.0
    assert top_1_hit(ranked, rel_late) == 0.0
    assert math.isclose(reciprocal_rank(ranked, rel_late), 1.0 / 7.0, rel_tol=1e-9)


def test_edge_case_rel_greater_than_five():
    # |Rel| = 8 (> 5) and all Top-5 are relevant -> P@5 = 1.0, R@5 = 5/8 = 0.625
    rel = {f"c{i}" for i in range(1, 9)}
    ranked = ["c1", "c2", "c3", "c4", "c5"]

    assert math.isclose(precision_at_k(ranked, rel, k=5), 1.0, rel_tol=1e-9)
    assert math.isclose(recall_at_k(ranked, rel, k=5), 5.0 / 8.0, rel_tol=1e-9)
    assert top_1_hit(ranked, rel) == 1.0
    assert reciprocal_rank(ranked, rel) == 1.0


def test_edge_case_rel_zero_excluded_and_counted():
    # recall_at_k must refuse |Rel| == 0 directly
    with pytest.raises(ValueError):
        recall_at_k(["c1", "c2"], set(), k=5)

    ground_truth = {
        "q1": {"a", "b"},       # P@5=2/5=0.4, R@5=2/2=1.0, Top1=1.0, MRR=1.0
        "q2_empty": set(),      # |Rel| == 0 -> must be excluded and counted
        "q3": {"c", "d", "e"},  # hit 'd' at rank 3 -> P@5=1/5=0.2, R@5=1/3, Top1=0.0, MRR=1/3
    }
    predictions = {
        "q1": ["a", "x", "b", "y", "z"],
        "q2_empty": ["a", "b"],
        "q3": ["x", "y", "d", "z", "w"],
    }

    report = evaluate_system(predictions, ground_truth, k=5, n_bootstrap=200, seed=42)
    assert report["total_queries"] == 3
    assert report["evaluated_queries"] == 2
    assert report["excluded_zero_rel_count"] == 1
    assert report["excluded_zero_rel_query_ids"] == ["q2_empty"]

    m = report["metrics"]
    assert math.isclose(m["precision_at_5"]["mean"], (0.4 + 0.2) / 2.0, rel_tol=1e-6)
    assert math.isclose(m["recall_at_5"]["mean"], (1.0 + 1.0 / 3.0) / 2.0, rel_tol=1e-6)
    assert math.isclose(m["top_1"]["mean"], 0.5, rel_tol=1e-6)
    assert math.isclose(m["mrr"]["mean"], (1.0 + 1.0 / 3.0) / 2.0, rel_tol=1e-6)

    for metric_stats in m.values():
        assert metric_stats["ci_low"] <= metric_stats["mean"] <= metric_stats["ci_high"]


def test_bootstrap_ci_reproducibility_and_small_samples():
    ci_a = bootstrap_ci([0.2, 0.4, 0.8, 1.0], n_bootstrap=500, seed=7)
    ci_b = bootstrap_ci([0.2, 0.4, 0.8, 1.0], n_bootstrap=500, seed=7)
    assert ci_a == ci_b
    assert ci_a["ci_low"] <= ci_a["mean"] <= ci_a["ci_high"]

    single = bootstrap_ci([0.6], n_bootstrap=100, seed=7)
    assert single == {"mean": 0.6, "std": 0.0, "ci_low": 0.6, "ci_high": 0.6}

    empty = bootstrap_ci([], n_bootstrap=100, seed=7)
    assert empty == {"mean": 0.0, "std": 0.0, "ci_low": 0.0, "ci_high": 0.0}


def test_cohens_kappa_and_blank_template_refusal(tmp_path):
    # Perfect agreement
    perf = cohens_kappa([1, 0, 1, 0], [1, 0, 1, 0])
    assert math.isclose(perf["kappa"], 1.0, rel_tol=1e-9)

    # Hand-computed matrix:
    # A=1,B=1: 4; A=1,B=0: 1; A=0,B=1: 1; A=0,B=0: 4 (N=10)
    # p_o = 0.8, p_a1 = 0.5, p_b1 = 0.5 -> p_e = 0.25 + 0.25 = 0.5 -> kappa = (0.8 - 0.5)/0.5 = 0.6
    res = cohens_kappa([1, 1, 1, 1, 1, 0, 0, 0, 0, 0], [1, 1, 1, 1, 0, 1, 0, 0, 0, 0])
    assert math.isclose(res["observed_agreement"], 0.8, rel_tol=1e-6)
    assert math.isclose(res["chance_agreement"], 0.5, rel_tol=1e-6)
    assert math.isclose(res["kappa"], 0.6, rel_tol=1e-6)
    assert res["interpretation"] == "moderate"

    # Blank judgments template MUST be refused (no fabricated scores)
    blank_csv = tmp_path / "blank_judgments.csv"
    with blank_csv.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=[
                "query_id", "split", "query_type", "query_text", "source_cake_id",
                "candidate_cake_id", "candidate_cake_name", "candidate_category",
                "annotator_id", "relevance_label", "notes",
            ],
        )
        writer.writeheader()
        writer.writerow({
            "query_id": "Q1", "split": "dev", "query_type": "text_query",
            "query_text": "socola", "source_cake_id": "", "candidate_cake_id": "c1",
            "candidate_cake_name": "Chocolate Cake", "candidate_category": "Signature",
            "annotator_id": "annotator_1", "relevance_label": "", "notes": "",
        })

    with pytest.raises(ValueError, match="zero filled relevance_label"):
        run_judgments_evaluation(blank_csv)
    with pytest.raises(ValueError):
        compute_kappa_from_rows([])


def test_split_locking_deterministic():
    splits = {"Q1": "dev", "Q2": "test", "Q3": "dev", "Q4": "test"}
    dev_ids, dev_hash = lock_split_queries(splits, split="dev")
    test_ids, test_hash = lock_split_queries(splits, split="test")
    assert dev_ids == ["Q1", "Q3"]
    assert test_ids == ["Q2", "Q4"]
    assert dev_hash != test_hash
    assert lock_split_queries(splits, split="test") == (test_ids, test_hash)


def test_five_rankers_behavior_and_stage2_filtering():
    catalog = [
        {
            "cake_id": "src",
            "cake_name": "Triple Belgian Dark Chocolate Mousse",
            "category_id": "cat-sig",
            "category_name": "Signature Velvet & Fondant",
            "is_available": True,
            "fulfillment_type": "PRE_ORDER",
            "daily_stock": 0,
            "order_count": 5,
            "embedding": [1.0, 0.0, 0.0],
        },
        {
            "cake_id": "choc-same",
            "cake_name": "Artisan Chocolate Sable Cookies Jar",
            "category_id": "cat-sig",
            "category_name": "Signature Velvet & Fondant",
            "is_available": True,
            "fulfillment_type": "READY_TO_EAT",
            "daily_stock": 10,
            "order_count": 3,
            "embedding": [0.95, 0.31, 0.0],
        },
        {
            "cake_id": "choc-diff-cat",
            "cake_name": "Chocolate Truffle Petite Box",
            "category_id": "cat-petite",
            "category_name": "Petite & Bento Boxes",
            "is_available": True,
            "fulfillment_type": "READY_TO_EAT",
            "daily_stock": 4,
            "order_count": 2,
            "embedding": [0.98, 0.19, 0.0],
        },
        {
            "cake_id": "soldout",
            "cake_name": "Belgian Dark Chocolate Bento",
            "category_id": "cat-petite",
            "category_name": "Petite & Bento Boxes",
            "is_available": True,
            "fulfillment_type": "READY_TO_EAT",
            "daily_stock": 0,  # sold out READY_TO_EAT -> must be filtered out
            "order_count": 99,
            "embedding": [0.99, 0.10, 0.0],
        },
        {
            "cake_id": "inactive",
            "cake_name": "Hidden Chocolate Prototype",
            "category_id": "cat-sig",
            "category_name": "Signature Velvet & Fondant",
            "is_available": False,  # unavailable -> must be filtered out
            "fulfillment_type": "PRE_ORDER",
            "daily_stock": 0,
            "order_count": 0,
            "embedding": [1.0, 0.0, 0.0],
        },
        {
            "cake_id": "strawberry",
            "cake_name": "Classic Strawberry Fresh Cream",
            "category_id": "cat-sig",
            "category_name": "Signature Velvet & Fondant",
            "is_available": True,
            "fulfillment_type": "PRE_ORDER",
            "daily_stock": 0,
            "order_count": 1,
            "embedding": [0.0, 1.0, 0.0],
        },
    ]

    src = catalog[0]
    b1 = rank_b1_category_match(catalog, source_cake=src, limit=5)
    b2 = rank_b2_color_plus_category(catalog, source_cake=src, limit=5)
    b3 = rank_b3_phi_long_keyword_scorer(catalog, source_cake=src, limit=5)
    m1 = rank_m1_clip_exact_cosine(catalog, source_cake=src, limit=5)
    m2 = rank_m2_clip_rerank_mmr(catalog, source_cake=src, limit=5)

    for ranked in (b1, b2, b3, m1, m2):
        assert "src" not in ranked
        assert "soldout" not in ranked
        assert "inactive" not in ranked

    # M1 ranks purely by cosine -> choc-diff-cat (0.98) before choc-same (0.95)
    assert m1[0] == "choc-diff-cat"
    assert m1[1] == "choc-same"
    # M2 adds +0.10 same-category bonus -> choc-same beats choc-diff-cat
    assert m2[0] == "choc-same"
    # B3 strictly excludes non-keyword matches (strawberry dropped)
    assert "strawberry" not in b3
    # B3 drops 2-char Vietnamese token 'đỏ' whereas M2 supports it via text query
    assert rank_b3_phi_long_keyword_scorer(catalog, query_text="đỏ", limit=5) == []
    assert len(rank_m2_clip_rerank_mmr(catalog, query_text="socola", query_vec=[0.98, 0.1, 0.0], limit=5)) >= 2
