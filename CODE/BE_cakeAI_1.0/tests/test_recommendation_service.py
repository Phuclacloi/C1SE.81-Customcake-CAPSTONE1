import contextlib
import math
import sys
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.services.recommendation_service import (
    AIServiceUnavailableError,
    REASON_SAME_THEME_STYLE,
    compute_theme_overlap,
    extract_semantic_tokens,
    filter_eligible_candidates,
    lexical_score,
    mmr_select,
    normalize_query_vi_to_en,
    recommend_by_query,
    recommend_for_cake,
    rerank_score,
    rrf_fuse,
)
from scripts import embed_catalog as embed_script


def test_multiword_phrases_matched_before_splitting():
    tokens_coffee = extract_semantic_tokens("bánh cà phê")
    assert [t["canonical"] for t in tokens_coffee] == ["coffee"]

    tokens_cheese = extract_semantic_tokens("bánh phô mai trứng muối")
    assert [t["canonical"] for t in tokens_cheese] == ["cheese", "salted_egg"]

    tokens_en = extract_semantic_tokens("Artisan Salted Egg Sponge")
    assert any(t["canonical"] == "salted_egg" for t in tokens_en)

    assert normalize_query_vi_to_en("bánh phô mai trứng muối") == "cheese salted egg"
    assert normalize_query_vi_to_en("bánh cà phê socola") == "coffee chocolate"


def test_two_char_domain_tokens_preserved_and_one_char_guarded():
    tokens = extract_semantic_tokens("bánh đỏ 2d 3d mẹ bé")
    canonicals = [t["canonical"] for t in tokens]
    assert canonicals == ["red", "2d", "3d", "mother", "kids"]

    # 1-char noise query must return empty tokens and 0.0 lexical score
    assert extract_semantic_tokens("a") == []
    assert normalize_query_vi_to_en("a") == ""
    assert lexical_score("a", "Artisan Chocolate Cake") == 0.0


def test_exact_match_scored_separately_from_synonym_regardless_of_position():
    # Synonym appears BEFORE exact word in title: exact match must still score +100 (not +40)
    score_exact_second = lexical_score("socola", "Chocolate Socola Cake")
    score_synonym_only = lexical_score("socola", "Triple Belgian Dark Chocolate Mousse")
    assert score_exact_second == 100.0
    assert score_synonym_only == 40.0

    # Whole-word enforcement: 'almond' must NOT match 'al' or 'on'
    assert lexical_score("al", "Parisian Almond Financiers Box") == 0.0


def test_rrf_fuse_k60_combines_and_deduplicates():
    fused = rrf_fuse([["a", "a", "b", "c"], ["b", "d", "a"]], k=60)
    scores = dict(fused)
    # List 1 deduped: a=rank1 (1/61), b=rank2 (1/62), c=rank3 (1/63)
    # List 2: b=rank1 (1/61), d=rank2 (1/62), a=rank3 (1/63)
    # Both a and b get (1/61 + 1/63) vs (1/62 + 1/61), so b > a!
    assert math.isclose(scores["a"], (1.0 / 61.0) + (1.0 / 63.0), rel_tol=1e-9)
    assert math.isclose(scores["b"], (1.0 / 62.0) + (1.0 / 61.0), rel_tol=1e-9)
    assert fused[0][0] == "b"
    assert fused[1][0] == "a"


def test_stage2_filter_excludes_self_unavailable_and_soldout_ready_to_eat():
    candidates = [
        {"cake_id": "self-1", "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0},
        {"cake_id": "inactive-2", "is_available": False, "fulfillment_type": "PRE_ORDER", "daily_stock": 0},
        {"cake_id": "soldout-3", "is_available": True, "fulfillment_type": "READY_TO_EAT", "daily_stock": 0},
        {"cake_id": "preorder-4", "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0},
        {"cake_id": "instock-5", "is_available": True, "fulfillment_type": "READY_TO_EAT", "daily_stock": 4},
    ]
    filtered = filter_eligible_candidates(candidates, source_cake_id="self-1")
    assert [c["cake_id"] for c in filtered] == ["preorder-4", "instock-5"]


def test_stage3_rerank_formula_and_mmr_diversity():
    s_same = rerank_score(0.80, same_category=True, order_count=10, max_orders=10)
    s_diff = rerank_score(0.80, same_category=False, order_count=0, max_orders=10)
    assert math.isclose(s_same, 0.80 + 0.10 + 0.05, rel_tol=1e-9)
    assert math.isclose(s_diff, 0.80, rel_tol=1e-9)

    # Item 1 & Item 2 are identical embeddings; Item 3 is orthogonal with slightly lower base score.
    # With lambda=0.7, after picking Item 1, Item 3 (0.7*0.85 - 0 = 0.595) beats Item 2 (0.7*0.89 - 0.3*1.0 = 0.323).
    candidates = [
        {"cake_id": "c1", "score": 0.90, "embedding": [1.0, 0.0]},
        {"cake_id": "c2-dup", "score": 0.89, "embedding": [1.0, 0.0]},
        {"cake_id": "c3-div", "score": 0.85, "embedding": [0.0, 1.0]},
    ]
    selected = mmr_select(candidates, limit=3, lambda_param=0.7)
    assert [c["cake_id"] for c in selected] == ["c1", "c3-div", "c2-dup"]


def test_embed_catalog_refuses_mixed_models_without_reembed(monkeypatch, tmp_path):
    # Create a tiny local FE public file to verify local image_b64 encoding as well
    img_dir = tmp_path / "images" / "cakes"
    img_dir.mkdir(parents=True)
    (img_dir / "sample.jpg").write_bytes(b"fake-jpeg-bytes")

    payload, source = embed_script.build_embed_image_payload(
        "/images/cakes/sample.jpg", fe_public_dir=tmp_path
    )
    assert "image_b64" in payload and source == "local_fe_public"

    class _FakeCursor:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, sql, params=None):
            self._last = sql

        def fetchall(self):
            if "FROM cakes" in self._last:
                return [
                    {
                        "cake_id": "11111111-1111-1111-1111-111111111111",
                        "cake_name": "Sample",
                        "image_url": "/images/cakes/sample.jpg",
                        "is_available": True,
                    }
                ]
            if "SELECT DISTINCT model_id" in self._last:
                return [{"model_id": "older/clip-model"}]
            return [{"cake_id": "22222222-2222-2222-2222-222222222222", "model_id": "older/clip-model"}]

    @contextlib.contextmanager
    def fake_get_db():
        yield SimpleNamespace(cursor=lambda: _FakeCursor())

    class _FakeHttpClient:
        def post(self, url, json=None):
            return SimpleNamespace(
                status_code=200,
                json=lambda: {
                    "embedding": [0.1] * 512,
                    "model_id": "Qdrant/clip-ViT-B-32-vision",
                    "model_version": "fastembed-0.9.1",
                    "dim": 512,
                    "normalized": True,
                },
            )

        def close(self):
            pass

    monkeypatch.setattr(embed_script, "get_db", fake_get_db)
    with pytest.raises(embed_script.ModelMismatchError):
        embed_script.embed_catalog(
            reembed=False,
            fe_public_dir=tmp_path,
            http_client=_FakeHttpClient(),
        )


def test_recommend_by_query_raises_503_error_when_ai_unreachable(monkeypatch):
    @contextlib.contextmanager
    def fake_get_db():
        yield SimpleNamespace(cursor=lambda: None)

    class _DownClient:
        def post(self, url, json=None):
            raise httpx.ConnectError("Connection refused")

        def close(self):
            pass

    monkeypatch.setattr("app.services.recommendation_service.get_db", fake_get_db)
    with pytest.raises(AIServiceUnavailableError):
        recommend_by_query("socola", http_client=_DownClient())


def test_compute_theme_overlap_matches_characters_and_filters_noise():
    assert compute_theme_overlap("Doraemon Blue Cloud Cake", "3D Doraemon Classic Cake") >= 0.40
    assert compute_theme_overlap("Spider-Man Sphere Cake", "Spider-Man City Skyline Cake") > 0.0
    assert compute_theme_overlap("Alphabet Y Fruit Cake", "Alphabet M Fruit Cake") > 0.0
    assert compute_theme_overlap("Alphabet Y Fruit Cake", "Alphabet T Fruit Cake") > 0.0
    # Generic bakery/color words alone must NOT trigger theme overlap
    assert compute_theme_overlap("Blue Sky Cloud Cake", "Pink Pastel Birthday Cake") == 0.0


def test_recommend_for_cake_surfaces_theme_matches_outside_top20_knn(monkeypatch):
    src_id = "624805b9-c54e-43b0-adab-b0c78c1277f1"
    dora_3d_id = "7bc4efbe-37c4-4314-a2ac-02bda3f4ed18"
    spider1_id = "11111111-1111-4111-8111-111111111111"
    spider2_id = "22222222-2222-4222-8222-222222222222"
    alpha_y_id = "33333333-3333-4333-8333-333333333333"
    alpha_m_id = "44444444-4444-4444-8444-444444444444"
    alpha_t_id = "55555555-5555-4555-8555-555555555555"

    # Build distinct unit embeddings; source matches filler closely in raw cosine (0.85)
    # while matching target theme cake at lower cosine (0.68) outside top-20 visual kNN.
    src_vec = [1.0, 0.0, 0.0]
    filler_vec = [0.85, 0.52678, 0.0]
    theme_vec = [0.68, 0.0, 0.73321]

    catalog = {
        src_id: {"cake_id": src_id, "cake_name": "Doraemon Blue Cloud Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/a.jpg", "base_price": 140000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": src_vec},
        dora_3d_id: {"cake_id": dora_3d_id, "cake_name": "3D Doraemon Classic Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/b.jpg", "base_price": 150000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": theme_vec},
        spider1_id: {"cake_id": spider1_id, "cake_name": "Spider-Man Sphere Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/s1.jpg", "base_price": 135000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": src_vec},
        spider2_id: {"cake_id": spider2_id, "cake_name": "Spider-Man City Skyline Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/s2.jpg", "base_price": 145000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": theme_vec},
        alpha_y_id: {"cake_id": alpha_y_id, "cake_name": "Alphabet Y Fruit Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/ay.jpg", "base_price": 130000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": src_vec},
        alpha_m_id: {"cake_id": alpha_m_id, "cake_name": "Alphabet M Fruit Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/am.jpg", "base_price": 135000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": theme_vec},
        alpha_t_id: {"cake_id": alpha_t_id, "cake_name": "Alphabet T Fruit Cake", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": "/images/cakes/at.jpg", "base_price": 135000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 0, "embedding": theme_vec},
    }
    # Add 25 filler cakes with cos=0.85 so theme_vec (0.68) would fall outside top-20 visual kNN
    fillers = []
    for i in range(25):
        fid = f"99999999-0000-4000-8000-{i:012d}"
        row = {"cake_id": fid, "cake_name": f"Generic Celebration Cake {i}", "category_id": "cat-bday", "category_name": "Birthday Cakes", "image_url": f"/images/cakes/f{i}.jpg", "base_price": 120000, "is_available": True, "fulfillment_type": "PRE_ORDER", "daily_stock": 0, "order_count": 1, "embedding": filler_vec, "cos_sim": 0.85}
        catalog[fid] = row
        fillers.append(row)

    class _FakeCursor:
        def __init__(self):
            self._row = None

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, sql, params=None):
            if "FROM cakes c" in sql and "WHERE c.cake_id" in sql:
                c = catalog[params[0]]
                self._row = {"cake_id": c["cake_id"], "cake_name": c["cake_name"], "category_id": c["category_id"]}
            elif "FROM cake_embeddings" in sql:
                c = catalog[params[0]]
                self._row = {"embedding_text": "[" + ",".join(str(x) for x in c["embedding"]) + "]", "model_id": params[1]}

        def fetchone(self):
            return self._row

    @contextlib.contextmanager
    def fake_get_db():
        yield SimpleNamespace(cursor=lambda: _FakeCursor())

    monkeypatch.setattr("app.services.recommendation_service.get_db", fake_get_db)
    monkeypatch.setattr(
        "app.services.recommendation_service._fetch_knn_candidates",
        lambda conn, vec, model_id=None, exclude_cake_id=None, limit=40: fillers[:limit],
    )
    monkeypatch.setattr(
        "app.services.recommendation_service._fetch_all_catalog_with_embeddings",
        lambda conn, model_id=None: list(catalog.values()),
    )

    # 1. Doraemon Blue Cloud <-> 3D Doraemon Classic
    res_dora_blue = recommend_for_cake(src_id, limit=5)
    assert res_dora_blue["items"][0]["cake_id"] == dora_3d_id
    assert res_dora_blue["items"][0]["reason"] == REASON_SAME_THEME_STYLE

    res_dora_3d = recommend_for_cake(dora_3d_id, limit=5)
    assert res_dora_3d["items"][0]["cake_id"] == src_id
    assert res_dora_3d["items"][0]["reason"] == REASON_SAME_THEME_STYLE

    # 2. Spider-Man Sphere -> Spider-Man City Skyline
    res_spider = recommend_for_cake(spider1_id, limit=5)
    assert any(it["cake_id"] == spider2_id for it in res_spider["items"])

    # 3. Alphabet Y -> surfaces Alphabet M and Alphabet T
    res_alpha = recommend_for_cake(alpha_y_id, limit=5)
    top_ids = {it["cake_id"] for it in res_alpha["items"]}
    assert alpha_m_id in top_ids and alpha_t_id in top_ids
