"""
Restore the complete CustomCakeAI PostgreSQL database (schema + data + pgvector embeddings + views)
from CODE/BE_cakeAI_1.0/database_export/.

Usage:
    python scripts/restore_database.py           # Safe restore (creates schema if missing, inserts/syncs data)
    python scripts/restore_database.py --reset   # Drops existing public tables/views first for an exact clean mirror
"""

from __future__ import annotations

import argparse
import base64
import gzip
import json
import sys
from pathlib import Path
from typing import Any

from psycopg.types.json import Jsonb

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db  # noqa: E402

EXPORT_DIR = BE_ROOT / "database_export"


def _decode_value(val: Any, col_type: str) -> Any:
    if val is None:
        return None
    if isinstance(val, dict) and "__bytes_b64__" in val:
        return base64.b64decode(val["__bytes_b64__"])
    if col_type in ("jsonb", "json"):
        return Jsonb(val)
    return val


def restore_database(reset: bool = False) -> None:
    manifest_path = EXPORT_DIR / "manifest.json"
    schema_path = EXPORT_DIR / "schema.sql"
    data_path = EXPORT_DIR / "data.json.gz"

    if not manifest_path.exists() or not schema_path.exists() or not data_path.exists():
        raise FileNotFoundError(
            f"Missing database export files in {EXPORT_DIR}. Run export_database.py first."
        )

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    schema_sql = schema_path.read_text(encoding="utf-8")
    with gzip.open(data_path, "rt", encoding="utf-8") as gz:
        payload = json.load(gz)

    table_order: list[str] = payload["table_order"]
    tables_data: dict[str, dict[str, Any]] = payload["tables"]
    sequences: dict[str, dict[str, Any]] = payload.get("sequences", {})

    with get_db() as conn:
        with conn.cursor() as cur:
            if reset:
                for view_name in reversed(manifest.get("views", [])):
                    cur.execute(f'DROP VIEW IF EXISTS "{view_name}" CASCADE;')
                for table in reversed(table_order):
                    cur.execute(f'DROP TABLE IF EXISTS "{table}" CASCADE;')

            # Execute schema DDL
            cur.execute(schema_sql)

            if not reset:
                # Truncate existing tables in reverse FK order so row counts match exact snapshot
                if table_order:
                    joined = ", ".join(f'"{t}"' for t in reversed(table_order))
                    cur.execute(f"TRUNCATE TABLE {joined} RESTART IDENTITY CASCADE;")

            # Insert all rows in parent-first topological order
            for table in table_order:
                tdata = tables_data[table]
                cols: list[str] = tdata["columns"]
                types: list[str] = tdata["types"]
                rows: list[list[Any]] = tdata["rows"]
                if not rows:
                    continue

                col_sql = ", ".join(f'"{c}"' for c in cols)
                placeholders = []
                for ctype in types:
                    if ctype.startswith("vector"):
                        placeholders.append(f"%s::{ctype}")
                    elif ctype == "uuid":
                        placeholders.append("%s::uuid")
                    elif ctype in ("jsonb", "json"):
                        placeholders.append(f"%s::{ctype}")
                    else:
                        placeholders.append("%s")

                insert_sql = f'INSERT INTO "{table}" ({col_sql}) VALUES ({", ".join(placeholders)});'
                decoded_rows = [
                    tuple(_decode_value(val, ctype) for val, ctype in zip(row, types))
                    for row in rows
                ]
                cur.executemany(insert_sql, decoded_rows)

            # Restore sequence states
            for seq_name, seq_meta in sequences.items():
                cur.execute(
                    "SELECT setval(%s, %s, %s);",
                    (seq_name, seq_meta["last_value"], seq_meta["is_called"]),
                )

            # Verify row counts match manifest
            print("Database restore verification:")
            mismatches = []
            for table in table_order:
                expected = manifest["row_counts"][table]
                cur.execute(f'SELECT COUNT(*) AS c FROM "{table}";')
                actual = int(cur.fetchone()["c"])
                status = "OK" if actual == expected else "MISMATCH"
                print(f"  - {table}: {actual}/{expected} ({status})")
                if actual != expected:
                    mismatches.append((table, actual, expected))

            if mismatches:
                raise RuntimeError(f"Row count mismatch after restore: {mismatches}")

        conn.commit()

    print(
        f"\nRestore completed cleanly! {len(table_order)} tables ({manifest['total_rows']} total rows) restored."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Restore CustomCakeAI PostgreSQL snapshot.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Drop existing public tables/views before recreating schema and loading data.",
    )
    args = parser.parse_args()
    restore_database(reset=args.reset)
