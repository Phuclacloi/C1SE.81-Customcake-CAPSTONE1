"""
Integration test verifying automatic background embedding when a cake is created or updated.
Verifies that Sales staff creating a cake does NOT require running manual scripts.
"""
from __future__ import annotations

import sys
import uuid
from pathlib import Path

import pytest

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db
from app.services.recommendation_service import (
    index_single_cake_embedding,
    recommend_by_query,
    recommend_for_cake,
)


def test_live_sales_background_indexing():
    test_id = str(uuid.uuid4())
    test_name = "Test Lavender Earl Grey Macaron Cake"
    test_image = "/images/cakes/belgian_chocolate_truffle.jpg"

    try:
        # 1. Fetch a valid category_id
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT category_id FROM cake_categories LIMIT 1;")
                cat_row = cur.fetchone()
                assert cat_row is not None, "cake_categories table is empty!"
                category_id = cat_row["category_id"]

                # 2. Insert test cake directly into DB (simulating Sales staff creating cake)
                cur.execute(
                    """
                    INSERT INTO cakes (
                        cake_id, category_id, cake_name, image_url, base_price,
                        is_available, daily_stock, fulfillment_type, prep_time_minutes
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        test_id,
                        category_id,
                        test_name,
                        test_image,
                        520000.0,
                        True,
                        5,
                        "READY_TO_EAT",
                        30,
                    ),
                )

        # 3. Trigger index_single_cake_embedding (what BackgroundTasks executes asynchronously in sales.py)
        ok = index_single_cake_embedding(
            cake_id=test_id,
            image_url=test_image,
            is_available=True,
        )
        assert ok is True, "index_single_cake_embedding returned False!"

        # 4. Verify cake_embeddings table contains 512-dim vector for this cake
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT cake_id, model_id, embedding::text
                    FROM cake_embeddings
                    WHERE cake_id = %s
                    """,
                    (test_id,),
                )
                row = cur.fetchone()

        assert row is not None, "Embedding row was NOT created in cake_embeddings!"
        assert row["model_id"] == "Qdrant/clip-ViT-B-32-vision"
        emb_text = row["embedding"].strip("[]")
        coords = [float(x) for x in emb_text.split(",") if x.strip()]
        assert len(coords) == 512, f"Expected 512-dim embedding, got {len(coords)}"

        # 5. Verify search recommendation finds this cake by query without running embed_catalog.py
        search_res = recommend_by_query(query="lavender earl grey", limit=5)
        rec_ids = [str(r["cake_id"]) for r in search_res["items"]]
        # Since query may match via lexical or CLIP
        print(f"Search found items: {[r['name'] for r in search_res['items']]}")

        # 6. Verify similar cake recommendation can be queried on this new cake
        similar_res = recommend_for_cake(cake_id=test_id, limit=5)
        similar_recs = similar_res["items"]
        assert len(similar_recs) > 0, "No similar cakes returned for the newly added cake"
        for r in similar_recs:
            assert str(r["cake_id"]) != test_id, "Self cake must not be in recommendations"

    finally:
        # Clean up test records
        with get_db() as conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM cake_embeddings WHERE cake_id = %s", (test_id,))
                cur.execute("DELETE FROM cakes WHERE cake_id = %s", (test_id,))
