"""
Export the complete CustomCakeAI PostgreSQL database (schema + data + pgvector embeddings + views)
into CODE/BE_cakeAI_1.0/database_export/ so teammates and agents can restore an identical DB.
"""

from __future__ import annotations

import base64
import datetime as dt
import decimal
import gzip
import json
import sys
import uuid
from pathlib import Path
from typing import Any

BE_ROOT = Path(__file__).resolve().parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db  # noqa: E402

EXPORT_DIR = BE_ROOT / "database_export"


def _json_safe(val: Any) -> Any:
    if val is None or isinstance(val, (bool, int, float, str)):
        return val
    if isinstance(val, uuid.UUID):
        return str(val)
    if isinstance(val, (dt.datetime, dt.date, dt.time)):
        return val.isoformat()
    if isinstance(val, decimal.Decimal):
        return str(val)
    if isinstance(val, (bytes, bytearray, memoryview)):
        return {"__bytes_b64__": base64.b64encode(bytes(val)).decode("ascii")}
    if isinstance(val, list):
        return [_json_safe(v) for v in val]
    if isinstance(val, dict):
        return {str(k): _json_safe(v) for k, v in val.items()}
    return str(val)


def _topo_sort_tables(tables: list[str], fk_edges: list[tuple[str, str]]) -> list[str]:
    """Return tables ordered so referenced (parent) tables come before referencing (child) tables."""
    deps: dict[str, set[str]] = {t: set() for t in tables}
    for child, parent in fk_edges:
        if child in deps and parent in deps and child != parent:
            deps[child].add(parent)

    ordered: list[str] = []
    remaining = set(tables)
    while remaining:
        ready = sorted(t for t in remaining if not (deps[t] & remaining))
        if not ready:
            # Break any cycle deterministically
            ready = [sorted(remaining)[0]]
        for t in ready:
            ordered.append(t)
            remaining.remove(t)
    return ordered


def export_database() -> None:
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT version() AS v;")
            pg_version = cur.fetchone()["v"]

            cur.execute(
                """
                SELECT extname, extversion
                FROM pg_extension
                WHERE extname != 'plpgsql'
                ORDER BY extname;
                """
            )
            extensions = [dict(r) for r in cur.fetchall()]

            cur.execute(
                """
                SELECT tablename
                FROM pg_tables
                WHERE schemaname = 'public'
                ORDER BY tablename;
                """
            )
            raw_tables = [r["tablename"] for r in cur.fetchall()]

            # Foreign key dependencies for topological order
            cur.execute(
                """
                SELECT
                    cls_child.relname AS child_table,
                    cls_parent.relname AS parent_table
                FROM pg_constraint con
                JOIN pg_class cls_child ON cls_child.oid = con.conrelid
                JOIN pg_namespace ns_child ON ns_child.oid = cls_child.relnamespace
                JOIN pg_class cls_parent ON cls_parent.oid = con.confrelid
                JOIN pg_namespace ns_parent ON ns_parent.oid = cls_parent.relnamespace
                WHERE con.contype = 'f'
                  AND ns_child.nspname = 'public'
                  AND ns_parent.nspname = 'public';
                """
            )
            fk_edges = [(r["child_table"], r["parent_table"]) for r in cur.fetchall()]
            tables = _topo_sort_tables(raw_tables, fk_edges)

            # Build DDL statements per table
            ddl_lines: list[str] = [
                "-- CustomCakeAI PostgreSQL Schema Export",
                f"-- Generated at: {dt.datetime.now(dt.timezone.utc).isoformat()}",
                f"-- Source: {pg_version}",
                "",
            ]
            for ext in extensions:
                ddl_lines.append(f'CREATE EXTENSION IF NOT EXISTS "{ext["extname"]}";')
            ddl_lines.append("")

            # Sequences (if any)
            cur.execute(
                """
                SELECT sequencename, data_type, start_value, min_value, max_value, increment_by, cycle
                FROM pg_sequences
                WHERE schemaname = 'public'
                ORDER BY sequencename;
                """
            )
            sequences = cur.fetchall()
            for seq in sequences:
                cycle_sql = "CYCLE" if seq["cycle"] else "NO CYCLE"
                ddl_lines.append(
                    f'CREATE SEQUENCE IF NOT EXISTS "{seq["sequencename"]}" '
                    f'AS {seq["data_type"]} INCREMENT BY {seq["increment_by"]} '
                    f'MINVALUE {seq["min_value"]} MAXVALUE {seq["max_value"]} '
                    f'START WITH {seq["start_value"]} {cycle_sql};'
                )
            if sequences:
                ddl_lines.append("")

            # Table definitions + constraints + indexes
            fk_alter_stmts: list[str] = []
            index_stmts: list[str] = []

            for table in tables:
                cur.execute(
                    """
                    SELECT
                        a.attname AS column_name,
                        pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type,
                        a.attnotnull AS not_null,
                        pg_get_expr(ad.adbin, ad.adrelid) AS default_expr
                    FROM pg_attribute a
                    JOIN pg_class c ON c.oid = a.attrelid
                    JOIN pg_namespace n ON n.oid = c.relnamespace
                    LEFT JOIN pg_attrdef ad ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
                    WHERE n.nspname = 'public'
                      AND c.relname = %s
                      AND a.attnum > 0
                      AND NOT a.attisdropped
                    ORDER BY a.attnum;
                    """,
                    (table,),
                )
                cols = cur.fetchall()

                cur.execute(
                    """
                    SELECT con.conname, con.contype, pg_get_constraintdef(con.oid, true) AS condef
                    FROM pg_constraint con
                    JOIN pg_class c ON c.oid = con.conrelid
                    JOIN pg_namespace n ON n.oid = c.relnamespace
                    WHERE n.nspname = 'public' AND c.relname = %s
                    ORDER BY
                        CASE con.contype WHEN 'p' THEN 1 WHEN 'u' THEN 2 WHEN 'c' THEN 3 WHEN 'f' THEN 4 ELSE 5 END,
                        con.conname;
                    """,
                    (table,),
                )
                constraints = cur.fetchall()

                col_defs: list[str] = []
                for col in cols:
                    parts = [f'"{col["column_name"]}"', col["data_type"]]
                    if col["default_expr"] is not None:
                        parts.append(f'DEFAULT {col["default_expr"]}')
                    if col["not_null"]:
                        parts.append("NOT NULL")
                    col_defs.append("    " + " ".join(parts))

                for con in constraints:
                    if con["contype"] in ("p", "u", "c"):
                        col_defs.append(f'    CONSTRAINT "{con["conname"]}" {con["condef"]}')
                    elif con["contype"] == "f":
                        fk_alter_stmts.append(
                            f'DO $$ BEGIN\n'
                            f'  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'{con["conname"]}\') THEN\n'
                            f'    ALTER TABLE "{table}" ADD CONSTRAINT "{con["conname"]}" {con["condef"]};\n'
                            f'  END IF;\n'
                            f'END $$;'
                        )

                ddl_lines.append(f'CREATE TABLE IF NOT EXISTS "{table}" (')
                ddl_lines.append(",\n".join(col_defs))
                ddl_lines.append(");\n")

                # Non-constraint indexes
                cur.execute(
                    """
                    SELECT i.indexname, i.indexdef
                    FROM pg_indexes i
                    WHERE i.schemaname = 'public'
                      AND i.tablename = %s
                      AND NOT EXISTS (
                          SELECT 1
                          FROM pg_constraint con
                          JOIN pg_class c ON c.oid = con.conrelid
                          JOIN pg_namespace n ON n.oid = c.relnamespace
                          WHERE n.nspname = 'public'
                            AND c.relname = i.tablename
                            AND con.conname = i.indexname
                      )
                    ORDER BY i.indexname;
                    """,
                    (table,),
                )
                for idx in cur.fetchall():
                    idx_def = idx["indexdef"]
                    if idx_def.startswith("CREATE UNIQUE INDEX "):
                        idx_def = idx_def.replace("CREATE UNIQUE INDEX ", "CREATE UNIQUE INDEX IF NOT EXISTS ", 1)
                    elif idx_def.startswith("CREATE INDEX "):
                        idx_def = idx_def.replace("CREATE INDEX ", "CREATE INDEX IF NOT EXISTS ", 1)
                    index_stmts.append(idx_def + ";")

            if fk_alter_stmts:
                ddl_lines.append("-- Foreign Keys")
                ddl_lines.extend(fk_alter_stmts)
                ddl_lines.append("")

            if index_stmts:
                ddl_lines.append("-- Indexes (including pgvector / GIN / btree)")
                ddl_lines.extend(index_stmts)
                ddl_lines.append("")

            # Views
            cur.execute(
                """
                SELECT table_name, pg_get_viewdef(('public.' || quote_ident(table_name))::regclass, true) AS viewdef
                FROM information_schema.views
                WHERE table_schema = 'public'
                ORDER BY table_name;
                """
            )
            views = cur.fetchall()
            if views:
                ddl_lines.append("-- Views")
                for v in views:
                    ddl_lines.append(f'CREATE OR REPLACE VIEW "{v["table_name"]}" AS\n{v["viewdef"].rstrip(";")};\n')

            (EXPORT_DIR / "schema.sql").write_text("\n".join(ddl_lines), encoding="utf-8")

            # Export table data
            table_payload: dict[str, dict[str, Any]] = {}
            counts: dict[str, int] = {}

            for table in tables:
                cur.execute(
                    """
                    SELECT
                        a.attname AS column_name,
                        pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type
                    FROM pg_attribute a
                    JOIN pg_class c ON c.oid = a.attrelid
                    JOIN pg_namespace n ON n.oid = c.relnamespace
                    WHERE n.nspname = 'public'
                      AND c.relname = %s
                      AND a.attnum > 0
                      AND NOT a.attisdropped
                    ORDER BY a.attnum;
                    """,
                    (table,),
                )
                col_meta = cur.fetchall()
                col_names = [c["column_name"] for c in col_meta]
                col_types = [c["data_type"] for c in col_meta]

                select_exprs = []
                for cname, ctype in zip(col_names, col_types):
                    if ctype.startswith("vector"):
                        select_exprs.append(f'"{cname}"::text AS "{cname}"')
                    else:
                        select_exprs.append(f'"{cname}"')

                cur.execute(f'SELECT {", ".join(select_exprs)} FROM "{table}";')
                rows = cur.fetchall()
                counts[table] = len(rows)
                table_payload[table] = {
                    "columns": col_names,
                    "types": col_types,
                    "rows": [[_json_safe(r[c]) for c in col_names] for r in rows],
                }

            # Sequence current values
            seq_values: dict[str, int] = {}
            for seq in sequences:
                sname = seq["sequencename"]
                cur.execute(f'SELECT last_value, is_called FROM "{sname}";')
                srow = cur.fetchone()
                seq_values[sname] = {
                    "last_value": int(srow["last_value"]),
                    "is_called": bool(srow["is_called"]),
                }

    with gzip.open(EXPORT_DIR / "data.json.gz", "wt", encoding="utf-8") as gz:
        json.dump(
            {
                "table_order": tables,
                "tables": table_payload,
                "sequences": seq_values,
            },
            gz,
            ensure_ascii=False,
        )

    manifest = {
        "exported_at": dt.datetime.now(dt.timezone.utc).isoformat(),
        "pg_version": pg_version,
        "extensions": [e["extname"] for e in extensions],
        "table_order": tables,
        "row_counts": counts,
        "views": [v["table_name"] for v in views],
        "total_rows": sum(counts.values()),
    }
    (EXPORT_DIR / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print(f"Exported {len(tables)} tables ({manifest['total_rows']} total rows) and {len(views)} view(s) to {EXPORT_DIR}")
    for t in tables:
        print(f"  - {t}: {counts[t]} rows")


if __name__ == "__main__":
    export_database()
