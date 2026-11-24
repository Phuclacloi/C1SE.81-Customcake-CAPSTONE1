"""
Integration tests for Admin AI Studio Management & Client Studio Availability Gates.
Verifies:
1. GET/PUT /api/v1/admin/ai-studio/options round-trip & partial updates.
2. Disabling `sketch` blocks POST /api/v1/client/studio/generate-sketch-concept
   with HTTP 503 (code="STUDIO_OPTION_DISABLED") BEFORE hitting port 8001.
3. Setting daily_limit=0 on `form` blocks POST /api/v1/client/studio/generate-form-concept
   with HTTP 503 (code="STUDIO_DAILY_LIMIT") BEFORE hitting port 8001.
4. GET /api/v1/client/studio/availability reflects disabled & daily-limit states.
5. GET /api/v1/admin/ai-studio/overview?range=all & GET /api/v1/admin/ai-studio/sessions
   return the full frontend-contract fields and aggregate AI_STUDIO audit rejections.

All tests NEVER call real 9router APIs and restore `system_settings['ai_studio_config']`
and clean up test-created `audit_logs` rows in `finally`.
"""

from __future__ import annotations

import json
import sys
from contextlib import contextmanager
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.api.v1.endpoints import admin as admin_ep
from app.api.v1.endpoints import client as client_ep
from app.core.database import get_db
from app.core.security import create_access_token
from app.main import app

ADMIN_HEADERS = {
    "Authorization": f"Bearer {create_access_token({'sub': '00000000-0000-0000-0000-000000000001', 'email': 'admin@customcake.vn', 'role': 'ADMIN'})}"
}


@contextmanager
def _preserve_studio_config_and_audit_logs():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT setting_value FROM system_settings WHERE setting_key = 'ai_studio_config';"
            )
            row = cur.fetchone()
            orig_cfg = row["setting_value"] if row else None
            had_row = row is not None

            cur.execute("SELECT log_id::text AS id FROM audit_logs;")
            existing_log_ids = [r["id"] for r in cur.fetchall()]

    try:
        yield
    finally:
        with get_db() as conn:
            with conn.cursor() as cur:
                if had_row:
                    cur.execute(
                        """
                        INSERT INTO system_settings (setting_key, setting_value, updated_at)
                        VALUES ('ai_studio_config', %s::jsonb, CURRENT_TIMESTAMP)
                        ON CONFLICT (setting_key) DO UPDATE
                        SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP;
                        """,
                        (json.dumps(orig_cfg),),
                    )
                else:
                    cur.execute(
                        "DELETE FROM system_settings WHERE setting_key = 'ai_studio_config';"
                    )

                if existing_log_ids:
                    cur.execute(
                        "DELETE FROM audit_logs WHERE log_id <> ALL(%s::uuid[]);",
                        (existing_log_ids,),
                    )
                else:
                    cur.execute("DELETE FROM audit_logs;")


def _block_8001_async_client(*_args, **_kwargs):
    class _ForbiddenAsyncClient:
        async def __aenter__(self):
            raise AssertionError("Port 8001 must NOT be called when Studio gate blocks!")

        async def __aexit__(self, exc_type, exc, tb):
            return False

    return _ForbiddenAsyncClient()


def test_admin_ai_studio_options_roundtrip():
    client = TestClient(app)

    with _preserve_studio_config_and_audit_logs():
        res_get = client.get("/api/v1/admin/ai-studio/options", headers=ADMIN_HEADERS)
        assert res_get.status_code == 200
        body = res_get.json()
        assert body["status"] == 1
        for key in ("form", "voice", "sketch"):
            assert key in body["data"]
            assert "enabled" in body["data"][key]
            assert "daily_limit" in body["data"][key]
            assert "maintenance_message" in body["data"][key]

        orig_form = dict(body["data"]["form"])
        orig_voice = dict(body["data"]["voice"])

        patch_payload = {
            "sketch": {
                "enabled": False,
                "daily_limit": 7,
                "maintenance_message": "QA Sketch Roundtrip Notice",
            }
        }
        res_put = client.put("/api/v1/admin/ai-studio/options", json=patch_payload, headers=ADMIN_HEADERS)
        assert res_put.status_code == 200
        put_data = res_put.json()["data"]
        assert put_data["sketch"] == {
            "enabled": False,
            "daily_limit": 7,
            "maintenance_message": "QA Sketch Roundtrip Notice",
        }
        assert put_data["form"] == orig_form
        assert put_data["voice"] == orig_voice

        res_get2 = client.get("/api/v1/admin/ai-studio/options", headers=ADMIN_HEADERS)
        assert res_get2.status_code == 200
        assert res_get2.json()["data"]["sketch"] == put_data["sketch"]


def test_disabled_sketch_gate_blocks_before_port_8001_and_updates_availability(monkeypatch):
    client = TestClient(app)

    with _preserve_studio_config_and_audit_logs():
        res_put = client.put(
            "/api/v1/admin/ai-studio/options",
            headers=ADMIN_HEADERS,
            json={
                "sketch": {
                    "enabled": False,
                    "daily_limit": 100,
                    "maintenance_message": "QA Sketch Disabled Maintenance",
                }
            },
        )
        assert res_put.status_code == 200

        res_avail = client.get("/api/v1/client/studio/availability")
        assert res_avail.status_code == 200
        avail = res_avail.json()["data"]
        assert avail["sketch"]["enabled"] is False
        assert avail["sketch"]["message"] == "QA Sketch Disabled Maintenance"

        monkeypatch.setattr(client_ep.httpx, "AsyncClient", _block_8001_async_client)
        res_gen = client.post(
            "/api/v1/client/studio/generate-sketch-concept",
            json={
                "tiers": 1,
                "shape": "round",
                "bottom_diameter_cm": 20.0,
                "sponge_flavor": "Vanille de Madagascar",
                "frosting_color": "Butter Cream",
                "sketch_image_b64": "data:image/png;base64,AAAA",
            },
        )
        assert res_gen.status_code == 503
        err_json = res_gen.json()
        assert err_json["status"] == 0
        assert err_json["code"] == "STUDIO_OPTION_DISABLED"
        assert err_json["message"] == "QA Sketch Disabled Maintenance"


def test_daily_limit_zero_on_form_blocks_before_port_8001_and_updates_availability(monkeypatch):
    client = TestClient(app)

    with _preserve_studio_config_and_audit_logs():
        res_put = client.put(
            "/api/v1/admin/ai-studio/options",
            headers=ADMIN_HEADERS,
            json={
                "form": {
                    "enabled": True,
                    "daily_limit": 0,
                    "maintenance_message": "QA Form Daily Quota Reached",
                }
            },
        )
        assert res_put.status_code == 200

        res_avail = client.get("/api/v1/client/studio/availability")
        assert res_avail.status_code == 200
        form_avail = res_avail.json()["data"]["form"]
        assert form_avail["enabled"] is True
        assert form_avail["daily_limit"] == 0
        assert form_avail["remaining_today"] == 0
        assert form_avail["message"] == "QA Form Daily Quota Reached"

        monkeypatch.setattr(client_ep.httpx, "AsyncClient", _block_8001_async_client)
        res_gen = client.post(
            "/api/v1/client/studio/generate-form-concept",
            json={
                "occasion": "Birthday",
                "tiers": 1,
                "diameter_cm": 20,
                "sponge_flavor": "Vanille de Madagascar",
                "frosting_color": "Butter Cream",
                "lettering_text": "Happy Birthday",
                "prompt_text": "Simple vanilla birthday cake",
                "creation_mode": "FORM_SPECS",
            },
        )
        assert res_gen.status_code == 503
        err_json = res_gen.json()
        assert err_json["status"] == 0
        assert err_json["code"] == "STUDIO_DAILY_LIMIT"
        assert err_json["message"] == "QA Form Daily Quota Reached"


def test_overview_sessions_and_ai_studio_audit_aggregation(monkeypatch):
    client = TestClient(app)

    class _FakeInterceptAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json=None, **kwargs):
            assert url.endswith("/api/v1/ai/intercept-scope")
            return SimpleNamespace(
                status_code=200,
                json=lambda: {
                    "status": 0,
                    "allowed": False,
                    "violation": {
                        "policy_id": "OKF_CASH_PULL_QA_SENTINEL",
                        "message_en": "Cash-pull motif declined by bakery policy.",
                    },
                },
            )

    monkeypatch.setattr(admin_ep.httpx, "get", lambda *a, **kw: SimpleNamespace(status_code=200))

    with _preserve_studio_config_and_audit_logs():
        # 1. Trigger a simulated OKF policy rejection (no 9router call)
        monkeypatch.setattr(client_ep.httpx, "AsyncClient", _FakeInterceptAsyncClient)
        res_scope = client.post(
            "/api/v1/client/studio/intercept-scope",
            json={"text": "cash pull cake with money", "creation_mode": "FORM_SPECS"},
        )
        assert res_scope.status_code == 200
        assert res_scope.json()["status"] == 0

        # 2. Check overview?range=all contract and rejection aggregation
        res_ov = client.get("/api/v1/admin/ai-studio/overview?range=all", headers=ADMIN_HEADERS)
        assert res_ov.status_code == 200
        ov_body = res_ov.json()
        assert ov_body["status"] == 1
        ov = ov_body["data"]
        assert ov["range"] == "all"

        summary_keys = {
            "total_sessions",
            "today_sessions",
            "total_rejections",
            "overall_conversion_rate",
            "ai_service_online",
            "ai_microservice_url",
            "proxy_url",
            "llm_model",
            "image_model",
            "fallback_llm_model",
        }
        assert summary_keys.issubset(ov["summary"].keys())
        assert ov["summary"]["total_rejections"] >= 1

        option_keys = {
            "key",
            "label",
            "enabled",
            "daily_limit",
            "maintenance_message",
            "today_sessions",
            "remaining_today",
            "sessions",
            "rejections",
            "errors",
            "rejection_rate",
            "orders_created",
            "orders_paid",
            "conversion_rate",
            "top_rejections",
        }
        for mk in ("form", "voice", "sketch"):
            assert mk in ov["options"]
            assert option_keys.issubset(ov["options"][mk].keys())

        form_top = ov["options"]["form"]["top_rejections"]
        assert any(r["reason"] == "OKF_CASH_PULL_QA_SENTINEL" and r["count"] >= 1 for r in form_top)

        # 3. Check sessions?mode=all&limit=10 and mode filtering
        res_sess = client.get("/api/v1/admin/ai-studio/sessions?mode=all&limit=10", headers=ADMIN_HEADERS)
        assert res_sess.status_code == 200
        sess_data = res_sess.json()["data"]
        assert "sessions" in sess_data and "total" in sess_data
        assert len(sess_data["sessions"]) <= 10
        assert sess_data["total"] == len(sess_data["sessions"])

        session_item_keys = {
            "session_id",
            "mode",
            "mode_label",
            "prompt_text",
            "voice_stt",
            "concept_img_url",
            "customer_name",
            "diameter_cm",
            "tiers",
            "sponge_flavor",
            "frosting_color",
            "order_code",
            "order_status",
            "paid",
            "created_at",
        }
        if sess_data["sessions"]:
            assert session_item_keys.issubset(sess_data["sessions"][0].keys())

        for mk in ("form", "voice", "sketch"):
            res_mode = client.get(f"/api/v1/admin/ai-studio/sessions?mode={mk}&limit=5", headers=ADMIN_HEADERS)
            assert res_mode.status_code == 200
            items = res_mode.json()["data"]["sessions"]
            assert all(item["mode"] == mk for item in items)
