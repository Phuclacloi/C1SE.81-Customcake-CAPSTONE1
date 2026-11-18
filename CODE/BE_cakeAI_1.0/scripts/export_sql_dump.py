"""
Generate a single, self-contained PostgreSQL .sql dump file
(customcakeai_full_database.sql) from the live database so teammates can
import it directly via pgAdmin, Navicat, DBeaver, psql, or Python psycopg.
"""

from __future__ import annotations

import datetime as dt
import decimal
import json
import sys
import uuid
from pathlib import Path
from typing import Any

BE_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = BE_ROOT.parents[1]
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db  # noqa: E402
from scripts.export_database import _topo_sort_tables  # noqa: E402

DEFAULT_SQL_OUT = REPO_ROOT / "customcakeai_full_database.sql"


def _sql_quote_str(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


def _format_sql_literal(val: Any, col_type: str) -> str:
    if val is None:
        return "NULL"
    if col_type in ("jsonb", "json"):
        raw_json = json.dumps(val, ensure_ascii=False)
        return f"{_sql_quote_str(raw_json)}::{col_type}"
    if col_type.startswith("vector"):
        return f"{_sql_quote_str(str(val))}::{col_type}"
    if col_type.endswith("[]"):
        if isinstance(val, list):
            if not val:
                return f"'{{}}'::{col_type}"
            elem_type = col_type[:-2]
            inner = ", ".join(_format_sql_literal(v, elem_type) for v in val)
            return f"ARRAY[{inner}]::{col_type}"
    if isinstance(val, bool):
        return "TRUE" if val else "FALSE"
    if isinstance(val, (int, float, decimal.Decimal)):
        return str(val)
    if isinstance(val, uuid.UUID):
        return f"{_sql_quote_str(str(val))}::uuid"
    if isinstance(val, (dt.datetime, dt.date, dt.time)):
        return _sql_quote_str(val.isoformat())
    if isinstance(val, (bytes, bytearray, memoryview)):
        return f"'\\x{bytes(val).hex()}'::bytea"
    return _sql_quote_str(str(val))


def export_full_sql(out_path: Path = DEFAULT_SQL_OUT) -> Path:
    lines: list[str] = []

    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT version() AS v;")
            pg_version = cur.fetchone()["v"]

            cur.execute(
                """
                SELECT extname
                FROM pg_extension
                WHERE extname != 'plpgsql'
                ORDER BY extname;
                """
            )
            extensions = [r["extname"] for r in cur.fetchall()]

            cur.execute(
                """
                SELECT tablename
                FROM pg_tables
                WHERE schemaname = 'public'
                ORDER BY tablename;
                """
            )
            raw_tables = [r["tablename"] for r in cur.fetchall()]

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

            cur.execute(
                """
                SELECT table_name, pg_get_viewdef(('public.' || quote_ident(table_name))::regclass, true) AS viewdef
                FROM information_schema.views
                WHERE table_schema = 'public'
                ORDER BY table_name;
                """
            )
            views = cur.fetchall()

            cur.execute(
                """
                SELECT sequencename, data_type, start_value, min_value, max_value, increment_by, cycle
                FROM pg_sequences
                WHERE schemaname = 'public'
                ORDER BY sequencename;
                """
            )
            sequences = cur.fetchall()

            lines.extend([
                "-- =============================================================================",
                "-- CustomCakeAI (C1SE.81) Full PostgreSQL + pgvector Database Dump",
                f"-- Generated at: {dt.datetime.now(dt.timezone.utc).isoformat()}",
                f"-- Source: {pg_version}",
                "-- Safe to import directly into Navicat, pgAdmin, DBeaver, or psql",
                "-- =============================================================================",
                "",
                "BEGIN;",
                "SET standard_conforming_strings = on;",
                "",
            ])

            for ext in extensions:
                lines.append(f'CREATE EXTENSION IF NOT EXISTS "{ext}";')
            lines.append("")

            # Clean reset of views and tables in reverse dependency order
            for v in reversed(views):
                lines.append(f'DROP VIEW IF EXISTS "{v["table_name"]}" CASCADE;')
            for t in reversed(tables):
                lines.append(f'DROP TABLE IF EXISTS "{t}" CASCADE;')
            for seq in sequences:
                lines.append(f'DROP SEQUENCE IF EXISTS "{seq["sequencename"]}" CASCADE;')
            lines.append("")

            for seq in sequences:
                cycle_sql = "CYCLE" if seq["cycle"] else "NO CYCLE"
                lines.append(
                    f'CREATE SEQUENCE "{seq["sequencename"]}" '
                    f'AS {seq["data_type"]} INCREMENT BY {seq["increment_by"]} '
                    f'MINVALUE {seq["min_value"]} MAXVALUE {seq["max_value"]} '
                    f'START WITH {seq["start_value"]} {cycle_sql};'
                )
            if sequences:
                lines.append("")

            fk_alter_stmts: list[str] = []
            index_stmts: list[str] = []
            total_rows = 0

            # 1. Create tables (PK, UNIQUE, CHECK)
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
                            f'ALTER TABLE "{table}" ADD CONSTRAINT "{con["conname"]}" {con["condef"]};'
                        )

                lines.append(f'CREATE TABLE "{table}" (')
                lines.append(",\n".join(col_defs))
                lines.append(");\n")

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
                    index_stmts.append(idx["indexdef"] + ";")

            # 2. Insert rows in parent-first topological order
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

                select_exprs = [
                    f'"{c}"::text AS "{c}"' if t.startswith("vector") else f'"{c}"'
                    for c, t in zip(col_names, col_types)
                ]
                cur.execute(f'SELECT {", ".join(select_exprs)} FROM "{table}";')
                rows = cur.fetchall()
                if not rows:
                    continue

                total_rows += len(rows)
                col_list = ", ".join(f'"{c}"' for c in col_names)
                lines.append(f"-- Data for {table} ({len(rows)} rows)")
                for r in rows:
                    vals = ", ".join(
                        _format_sql_literal(r[c], t)
                        for c, t in zip(col_names, col_types)
                    )
                    lines.append(f'INSERT INTO "{table}" ({col_list}) VALUES ({vals});')
                lines.append("")

            # 3. Foreign keys, indexes, sequences, views
            if fk_alter_stmts:
                lines.append("-- Foreign Keys")
                lines.extend(fk_alter_stmts)
                lines.append("")

            if index_stmts:
                lines.append("-- Indexes (pgvector HNSW / GIN / btree)")
                lines.extend(index_stmts)
                lines.append("")

            for seq in sequences:
                sname = seq["sequencename"]
                cur.execute(f'SELECT last_value, is_called FROM "{sname}";')
                srow = cur.fetchone()
                is_called = "true" if srow["is_called"] else "false"
                lines.append(f"SELECT setval({_sql_quote_str(sname)}, {int(srow['last_value'])}, {is_called});")

            if views:
                lines.append("-- Views")
                for v in views:
                    lines.append(f'CREATE OR REPLACE VIEW "{v["table_name"]}" AS\n{v["viewdef"].rstrip(";")};\n')

            lines.append("COMMIT;")
            lines.append("")

    out_path.write_text("\n".join(lines), encoding="utf-8")
    size_mb = out_path.stat().st_size / (1024 * 1024)
    print(f"SQL_DUMP_CREATED: {out_path} ({size_mb:.2f} MB, {len(tables)} tables, {total_rows} rows, {len(views)} view)")
    return out_path


if __name__ == "__main__":
    export_full_sql()
