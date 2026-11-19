"""Idempotent PostgreSQL migration for the ``cake_embeddings`` pgvector table.

Aligned with ``TRAINING/C4_DATABASE_DESIGN_BASELINE.md`` section 7:
- Records provider, model_id, model_version, dim, normalized, and created_at.
- Stores image_source, image_license, and catalog approval_status separately.
- Uses exact nearest-neighbor search (NO HNSW index at capstone catalog scale).
- Enforces UNIQUE (cake_id, model_id) so incompatible model embeddings are never
  mixed silently.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import psycopg
from app.core.config import settings

DEFAULT_EMBEDDING_DIM = 512


def run(dim: int = DEFAULT_EMBEDDING_DIM) -> None:
    """Create the pgvector extension and ``cake_embeddings`` table idempotently."""
    if dim <= 0:
        raise ValueError(f"Embedding dimension must be positive, got {dim}")

    print(f"Connecting to PostgreSQL ({settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_DATABASE})...")
    with psycopg.connect(
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        user=settings.DB_USERNAME,
        password=settings.DB_PASSWORD,
        dbname=settings.DB_DATABASE,
    ) as conn:
        with conn.cursor() as cur:
            cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS cake_embeddings (
                    embedding_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    cake_id         UUID NOT NULL REFERENCES cakes(cake_id) ON DELETE RESTRICT,
                    provider        TEXT NOT NULL,
                    model_id        TEXT NOT NULL,
                    model_version   TEXT NOT NULL,
                    dim             INTEGER NOT NULL CHECK (dim > 0),
                    normalized      BOOLEAN NOT NULL DEFAULT TRUE,
                    embedding       vector({dim}) NOT NULL,
                    image_source    TEXT NOT NULL DEFAULT 'catalog',
                    image_license   TEXT NOT NULL DEFAULT 'unspecified',
                    approval_status TEXT NOT NULL DEFAULT 'APPROVED'
                                    CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
                    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
                    CONSTRAINT uq_cake_embeddings_cake_model UNIQUE (cake_id, model_id)
                );
                """
            )
            cur.execute(
                """
                CREATE INDEX IF NOT EXISTS ix_cake_embeddings_cake
                ON cake_embeddings (cake_id);
                """
            )
            conn.commit()
    print(f"Successfully migrated cake_embeddings (vector({dim}), exact NN, no HNSW).")


if __name__ == "__main__":
    run()
