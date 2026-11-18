"""Catalog CLIP image embedding indexer for PostgreSQL ``cake_embeddings``.

Fetches catalog ``cakes`` from PostgreSQL, sends each cake image (remote URL
via allowlist or local FE ``public/`` image as base64) to the AI service
``POST /api/v1/ai/embed-image``, and idempotently upserts vectors into
``cake_embeddings``.

Refuses to mix different ``model_id`` rows unless ``--reembed`` is passed.
"""

from __future__ import annotations

import argparse
import base64
import logging
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence
from urllib.parse import urlsplit

import httpx

BE_ROOT = Path(__file__).resolve().parent.parent
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.config import settings
from app.core.database import get_db

logger = logging.getLogger("CustomCakeAI.BE.EmbedCatalog")

DEFAULT_PROVIDER = "fastembed-onnx"
FE_PUBLIC_DIR = BE_ROOT.parent / "FE_cakeAI_1.0" / "public"


class ModelMismatchError(RuntimeError):
    """Raised when ``cake_embeddings`` contains a different ``model_id`` without ``--reembed``."""


def format_pgvector(vec: Sequence[float]) -> str:
    """Serialize a float vector into PostgreSQL ``pgvector`` literal syntax."""
    return "[" + ",".join(f"{float(x):.8f}" for x in vec) + "]"


def _infer_image_source(image_url: str) -> str:
    cleaned = (image_url or "").strip()
    if cleaned.startswith("/"):
        return "local_fe_public"
    host = (urlsplit(cleaned).hostname or "").lower()
    if "unsplash.com" in host:
        return "unsplash"
    if "googleusercontent.com" in host:
        return "google_lh3"
    if host in ("127.0.0.1", "localhost"):
        return "minio"
    return "catalog_url"


def _infer_image_license(image_source: str) -> str:
    if image_source == "unsplash":
        return "unsplash-license"
    if image_source == "local_fe_public":
        return "project-local-asset"
    if image_source == "minio":
        return "atelier-owned"
    return "catalog-reference"


def build_embed_image_payload(
    image_url: str,
    fe_public_dir: Path = FE_PUBLIC_DIR,
) -> tuple[Dict[str, str], str]:
    """Build the ``/api/v1/ai/embed-image`` request payload and provenance label."""
    cleaned = (image_url or "").strip()
    if not cleaned:
        raise ValueError("Cake image_url is empty.")

    image_source = _infer_image_source(cleaned)
    if cleaned.startswith("/"):
        rel_path = cleaned.lstrip("/").replace("/", "\\") if sys.platform == "win32" else cleaned.lstrip("/")
        local_path = (fe_public_dir / rel_path).resolve()
        public_root = fe_public_dir.resolve()
        if public_root not in local_path.parents and local_path != public_root:
            raise ValueError(f"Refusing path traversal outside FE public directory: {cleaned}")
        if not local_path.is_file():
            raise FileNotFoundError(f"Local cake image not found: {local_path}")
        raw_bytes = local_path.read_bytes()
        encoded = base64.b64encode(raw_bytes).decode("ascii")
        return {"image_b64": encoded}, image_source

    if cleaned.startswith(("http://", "https://")):
        return {"image_url": cleaned}, image_source

    raise ValueError(f"Unsupported image_url scheme: {cleaned}")


def fetch_catalog_cakes(conn: Any, active_only: bool = True) -> List[Dict[str, Any]]:
    """Fetch cakes to index from PostgreSQL."""
    where_clause = "WHERE is_available = TRUE" if active_only else ""
    with conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT cake_id, cake_name, image_url, is_available
            FROM cakes
            {where_clause}
            ORDER BY cake_name ASC;
            """
        )
        return list(cur.fetchall())


def fetch_existing_embedding_state(conn: Any) -> Dict[str, Any]:
    """Inspect existing ``model_id``s and embedded ``cake_id``s in ``cake_embeddings``."""
    with conn.cursor() as cur:
        cur.execute("SELECT DISTINCT model_id FROM cake_embeddings;")
        model_ids = [str(r["model_id"]) for r in cur.fetchall()]
        cur.execute("SELECT cake_id, model_id FROM cake_embeddings;")
        by_model: Dict[str, set[str]] = {}
        for r in cur.fetchall():
            mid = str(r["model_id"])
            by_model.setdefault(mid, set()).add(str(r["cake_id"]))
    return {"model_ids": model_ids, "by_model": by_model}


def request_image_embedding(
    client: httpx.Client,
    ai_base_url: str,
    payload: Dict[str, str],
) -> Dict[str, Any]:
    """Call AI microservice ``POST /api/v1/ai/embed-image`` and validate response."""
    url = f"{ai_base_url.rstrip('/')}/api/v1/ai/embed-image"
    resp = client.post(url, json=payload)
    if resp.status_code != 200:
        raise RuntimeError(f"AI embed-image failed ({resp.status_code}): {resp.text}")
    data = resp.json()
    vec = data.get("embedding")
    dim = int(data.get("dim") or 0)
    if not isinstance(vec, list) or dim <= 0 or len(vec) != dim:
        raise RuntimeError(
            f"Invalid embedding response from AI service: dim={dim}, len={len(vec) if isinstance(vec, list) else None}"
        )
    return data


def upsert_cake_embedding(
    conn: Any,
    *,
    cake_id: str,
    provider: str,
    model_id: str,
    model_version: str,
    dim: int,
    normalized: bool,
    embedding: Sequence[float],
    image_source: str,
    image_license: str,
    approval_status: str,
) -> None:
    """Upsert a single cake's embedding into ``cake_embeddings``."""
    vec_literal = format_pgvector(embedding)
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO cake_embeddings (
                cake_id, provider, model_id, model_version, dim,
                normalized, embedding, image_source, image_license, approval_status
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s::vector, %s, %s, %s)
            ON CONFLICT (cake_id, model_id) DO UPDATE SET
                provider = EXCLUDED.provider,
                model_version = EXCLUDED.model_version,
                dim = EXCLUDED.dim,
                normalized = EXCLUDED.normalized,
                embedding = EXCLUDED.embedding,
                image_source = EXCLUDED.image_source,
                image_license = EXCLUDED.image_license,
                approval_status = EXCLUDED.approval_status,
                created_at = now();
            """,
            (
                cake_id,
                provider,
                model_id,
                model_version,
                dim,
                normalized,
                vec_literal,
                image_source,
                image_license,
                approval_status,
            ),
        )


def embed_catalog(
    *,
    active_only: bool = True,
    reembed: bool = False,
    ai_base_url: Optional[str] = None,
    fe_public_dir: Path = FE_PUBLIC_DIR,
    http_client: Optional[httpx.Client] = None,
) -> Dict[str, Any]:
    """Embed catalog cakes and upsert into ``cake_embeddings``.

    Refuses to mix different ``model_id`` rows unless ``reembed=True``.
    """
    base_url = (ai_base_url or settings.AI_SERVICE_URL).rstrip("/")
    own_client = http_client is None
    client = http_client or httpx.Client(timeout=30.0)

    embedded_count = 0
    skipped_count = 0
    failed: List[Dict[str, str]] = []
    active_model_id: Optional[str] = None

    try:
        with get_db() as conn:
            cakes = fetch_catalog_cakes(conn, active_only=active_only)
            state = fetch_existing_embedding_state(conn)
            existing_models: List[str] = state["model_ids"]
            by_model: Dict[str, set[str]] = state["by_model"]

            for cake in cakes:
                cake_id = str(cake["cake_id"])
                cake_name = str(cake["cake_name"])
                image_url = str(cake["image_url"] or "")
                is_available = bool(cake.get("is_available", True))

                # If we already know the active model and aren't re-embedding, skip existing rows.
                if (
                    not reembed
                    and len(existing_models) == 1
                    and cake_id in by_model.get(existing_models[0], set())
                ):
                    active_model_id = existing_models[0]
                    skipped_count += 1
                    continue

                if len(existing_models) > 1 and not reembed:
                    raise ModelMismatchError(
                        f"cake_embeddings already contains multiple model_id values {existing_models}; "
                        "pass --reembed to replace with a single consistent model_id."
                    )

                try:
                    req_payload, image_source = build_embed_image_payload(
                        image_url, fe_public_dir=fe_public_dir
                    )
                    emb_res = request_image_embedding(client, base_url, req_payload)
                except Exception as exc:
                    logger.error("Failed embedding cake %s (%s): %s", cake_name, cake_id, exc)
                    failed.append({"cake_id": cake_id, "cake_name": cake_name, "error": str(exc)})
                    continue

                model_id = str(emb_res["model_id"])
                active_model_id = model_id

                # Refuse to mix different model_id rows unless --reembed is explicitly requested.
                other_models = [m for m in existing_models if m != model_id]
                if other_models and not reembed:
                    raise ModelMismatchError(
                        f"Refusing to mix model_id '{model_id}' with existing model_id(s) {other_models}; "
                        "pass --reembed to replace incompatible embeddings."
                    )

                if other_models and reembed:
                    with conn.cursor() as cur:
                        cur.execute("DELETE FROM cake_embeddings WHERE model_id <> %s;", (model_id,))
                    existing_models = [model_id]
                    by_model = {model_id: set()}

                if not reembed and cake_id in by_model.get(model_id, set()):
                    skipped_count += 1
                    continue

                approval_status = "APPROVED" if is_available else "PENDING"
                upsert_cake_embedding(
                    conn,
                    cake_id=cake_id,
                    provider=str(emb_res.get("provider") or DEFAULT_PROVIDER),
                    model_id=model_id,
                    model_version=str(emb_res["model_version"]),
                    dim=int(emb_res["dim"]),
                    normalized=bool(emb_res.get("normalized", True)),
                    embedding=emb_res["embedding"],
                    image_source=image_source,
                    image_license=_infer_image_license(image_source),
                    approval_status=approval_status,
                )
                if model_id not in existing_models:
                    existing_models.append(model_id)
                by_model.setdefault(model_id, set()).add(cake_id)
                embedded_count += 1
    finally:
        if own_client:
            client.close()

    return {
        "total_cakes": len(cakes),
        "embedded": embedded_count,
        "skipped": skipped_count,
        "failed": failed,
        "model_id": active_model_id,
    }


def main(argv: Optional[Sequence[str]] = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    parser = argparse.ArgumentParser(description="Embed catalog cake images via AI CLIP service.")
    parser.add_argument(
        "--reembed",
        action="store_true",
        help="Re-embed existing cakes and replace incompatible model_id rows.",
    )
    parser.add_argument(
        "--include-inactive",
        action="store_true",
        help="Also embed inactive cakes (is_available=FALSE) with approval_status='PENDING'.",
    )
    parser.add_argument(
        "--ai-url",
        default=None,
        help=f"Override AI service base URL (default: {settings.AI_SERVICE_URL}).",
    )
    args = parser.parse_args(argv)

    summary = embed_catalog(
        active_only=not args.include_inactive,
        reembed=args.reembed,
        ai_base_url=args.ai_url,
    )
    print(
        f"Catalog embedding complete: total={summary['total_cakes']}, "
        f"embedded={summary['embedded']}, skipped={summary['skipped']}, "
        f"failed={len(summary['failed'])}, model_id={summary['model_id']}"
    )
    if summary["failed"]:
        for item in summary["failed"]:
            print(f"  FAILED {item['cake_name']} ({item['cake_id']}): {item['error']}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
