import sys
from pathlib import Path

from fastapi.testclient import TestClient

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.api.v1.endpoints import recommendation as rec_ep
from app.main import app
from app.services.recommendation_service import (
    AIServiceUnavailableError,
    CakeNotFoundError,
)

client = TestClient(app)


def test_get_cake_recommendations_success(monkeypatch):
    sample_id = "e32856e5-90ef-4377-868e-25ee6e2d1315"

    def fake_recommend_for_cake(cake_id: str, limit: int = 5):
        assert cake_id == sample_id
        assert limit == 5
        return {
            "source_cake_id": sample_id,
            "model_id": "Qdrant/clip-ViT-B-32-vision",
            "items": [
                {
                    "cake_id": "0f0f782f-0871-4d78-91fb-b85754391e47",
                    "name": "Italian Espresso Cocoa Tiramisu Cake",
                    "image": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9",
                    "price": 480000.0,
                    "category": "Signature Velvet & Fondant",
                    "fulfillment_type": "READY_TO_EAT",
                    "daily_stock": 12,
                    "score": 0.8912,
                    "reason": "Same category & style",
                }
            ],
        }

    monkeypatch.setattr(rec_ep, "recommend_for_cake", fake_recommend_for_cake)
    resp = client.get(f"/api/v1/client/catalog/cakes/{sample_id}/recommendations?limit=5")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == 1
    assert body["data"]["source_cake_id"] == sample_id
    assert body["data"]["model_id"] == "Qdrant/clip-ViT-B-32-vision"
    assert len(body["data"]["items"]) == 1
    item = body["data"]["items"][0]
    assert set(item.keys()) == {
        "cake_id",
        "name",
        "image",
        "price",
        "category",
        "fulfillment_type",
        "daily_stock",
        "score",
        "reason",
    }
    assert "%" not in item["reason"]


def test_get_cake_recommendations_404(monkeypatch):
    def fake_not_found(cake_id: str, limit: int = 5):
        raise CakeNotFoundError("Cake not found")

    monkeypatch.setattr(rec_ep, "recommend_for_cake", fake_not_found)
    resp = client.get("/api/v1/client/catalog/cakes/non-existent/recommendations")
    assert resp.status_code == 404


def test_get_query_recommendations_success_and_cold_start(monkeypatch):
    def fake_recommend_by_query(query: str = "", cake_id=None, limit: int = 5):
        if not query:
            return {
                "query": "",
                "normalized_query": "",
                "model_id": "Qdrant/clip-ViT-B-32-vision",
                "items": [
                    {
                        "cake_id": "e536b69f-9d4e-46d2-9963-dd27d5d02510",
                        "name": "Artisan Chocolate Sable Cookies Jar",
                        "image": "https://images.unsplash.com/photo-1499636136210-6f4ee915583e",
                        "price": 180000.0,
                        "category": "Signature Velvet & Fondant",
                        "fulfillment_type": "READY_TO_EAT",
                        "daily_stock": 19,
                        "score": 0.5,
                        "reason": "Popular in bakery",
                    }
                ],
            }
        return {
            "query": query,
            "normalized_query": "chocolate",
            "model_id": "Qdrant/clip-ViT-B-32-vision",
            "items": [
                {
                    "cake_id": "e32856e5-90ef-4377-868e-25ee6e2d1315",
                    "name": "Triple Belgian Dark Chocolate Mousse",
                    "image": "https://lh3.googleusercontent.com/example",
                    "price": 520000.0,
                    "category": "Signature Velvet & Fondant",
                    "fulfillment_type": "PRE_ORDER",
                    "daily_stock": 0,
                    "score": 0.781,
                    "reason": "Matches your search",
                }
            ],
        }

    monkeypatch.setattr(rec_ep, "recommend_by_query", fake_recommend_by_query)

    resp_search = client.get("/api/v1/client/catalog/recommendations?q=socola&limit=5")
    assert resp_search.status_code == 200
    data_search = resp_search.json()["data"]
    assert data_search["query"] == "socola"
    assert data_search["normalized_query"] == "chocolate"
    assert data_search["items"][0]["reason"] == "Matches your search"

    resp_cold = client.get("/api/v1/client/catalog/recommendations?q=&limit=5")
    assert resp_cold.status_code == 200
    assert resp_cold.json()["data"]["items"][0]["reason"] == "Popular in bakery"


def test_get_query_recommendations_503_when_ai_down(monkeypatch):
    def fake_ai_down(query: str = "", cake_id=None, limit: int = 5):
        raise AIServiceUnavailableError("AI service unavailable")

    monkeypatch.setattr(rec_ep, "recommend_by_query", fake_ai_down)
    resp = client.get("/api/v1/client/catalog/recommendations?q=socola")
    assert resp.status_code == 503


def test_get_query_recommendations_limit_validation():
    resp = client.get("/api/v1/client/catalog/recommendations?limit=100")
    assert resp.status_code == 422


def test_post_studio_image_recommendations_route_and_503(monkeypatch):
    def fake_recommend_by_image(image_url: str, query_text: str = "", limit: int = 5):
        return {
            "image_url": image_url,
            "query": query_text,
            "model_id": "Qdrant/clip-ViT-B-32-vision",
            "items": [
                {
                    "cake_id": "624805b9-c54e-43b0-adab-b0c78c1277f1",
                    "name": "Doraemon Blue Cloud Cake",
                    "image": "/images/cakes/bday_doraemon_blue_cloud.jpg",
                    "price": 140000.0,
                    "category": "Birthday Cakes",
                    "fulfillment_type": "PRE_ORDER",
                    "daily_stock": 0,
                    "score": 0.912,
                    "reason": "Same theme & visual style",
                }
            ],
        }

    monkeypatch.setattr(rec_ep, "recommend_by_image", fake_recommend_by_image)
    resp = client.post(
        "/api/v1/client/catalog/recommendations/by-image",
        json={
            "image_url": "http://127.0.0.1:9000/customcakeai-media/concepts/163678d4-3c73-4495-a071-f6ead00d06fe.jpg",
            "query_text": "Nobita Doraemon",
            "limit": 5,
        },
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["model_id"] == "Qdrant/clip-ViT-B-32-vision"
    assert data["items"][0]["name"] == "Doraemon Blue Cloud Cake"

    def fake_image_ai_down(image_url: str, query_text: str = "", limit: int = 5):
        raise AIServiceUnavailableError("AI vision embedding unavailable")

    monkeypatch.setattr(rec_ep, "recommend_by_image", fake_image_ai_down)
    resp_503 = client.post(
        "/api/v1/client/catalog/recommendations/by-image",
        json={"image_url": "http://127.0.0.1:9000/customcakeai-media/concepts/x.jpg", "limit": 5},
    )
    assert resp_503.status_code == 503
