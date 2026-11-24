"""Idempotent backfill script normalizing legacy ``design_blueprints.canvas_data->>'mode'``.

Maps legacy blueprint modes to canonical studio option modes:
- ``'PROMPT_VOICE'`` where ``ai_design_sessions.voice_stt IS NOT NULL`` (unless already ``'PROMPT_VOICE'`` or ``'SKETCH_CANVAS'``).
- ``'FORM_SPECS'`` where ``canvas_data->>'mode' = 'FORM_AI_GROUNDED'`` and ``voice_stt IS NULL``.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Dict, Optional, Sequence

BE_ROOT = Path(__file__).resolve().parent.parent
if str(BE_ROOT) not in sys.path:
    sys.path.insert(0, str(BE_ROOT))

from app.core.database import get_db

_COUNT_VOICE_SQL = """
SELECT COUNT(*) AS cnt
FROM design_blueprints b
JOIN ai_design_sessions s ON s.session_id = b.session_id
WHERE s.voice_stt IS NOT NULL
  AND COALESCE(b.canvas_data->>'mode', '') NOT IN ('PROMPT_VOICE', 'SKETCH_CANVAS');
"""

_COUNT_FORM_SQL = """
SELECT COUNT(*) AS cnt
FROM design_blueprints b
LEFT JOIN ai_design_sessions s ON s.session_id = b.session_id
WHERE b.canvas_data->>'mode' = 'FORM_AI_GROUNDED'
  AND s.voice_stt IS NULL;
"""

_UPDATE_VOICE_SQL = """
UPDATE design_blueprints b
SET canvas_data = jsonb_set(COALESCE(b.canvas_data, '{}'::jsonb), '{mode}', '"PROMPT_VOICE"'::jsonb, TRUE)
FROM ai_design_sessions s
WHERE b.session_id = s.session_id
  AND s.voice_stt IS NOT NULL
  AND COALESCE(b.canvas_data->>'mode', '') NOT IN ('PROMPT_VOICE', 'SKETCH_CANVAS');
"""

_UPDATE_FORM_SQL = """
UPDATE design_blueprints b
SET canvas_data = jsonb_set(b.canvas_data, '{mode}', '"FORM_SPECS"'::jsonb, TRUE)
FROM ai_design_sessions s
WHERE b.session_id = s.session_id
  AND b.canvas_data->>'mode' = 'FORM_AI_GROUNDED'
  AND s.voice_stt IS NULL;
"""

_UPDATE_ORPHAN_FORM_SQL = """
UPDATE design_blueprints b
SET canvas_data = jsonb_set(b.canvas_data, '{mode}', '"FORM_SPECS"'::jsonb, TRUE)
WHERE b.session_id IS NULL
  AND b.canvas_data->>'mode' = 'FORM_AI_GROUNDED';
"""


def run_backfill(dry_run: bool = False) -> Dict[str, int]:
    """Count or backfill legacy blueprint modes."""
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute(_COUNT_VOICE_SQL)
            voice_candidates = int(cur.fetchone()["cnt"] or 0)
            cur.execute(_COUNT_FORM_SQL)
            form_candidates = int(cur.fetchone()["cnt"] or 0)

            voice_updated = 0
            form_updated = 0
            if not dry_run:
                cur.execute(_UPDATE_VOICE_SQL)
                voice_updated = cur.rowcount or 0
                cur.execute(_UPDATE_FORM_SQL)
                form_updated = cur.rowcount or 0
                cur.execute(_UPDATE_ORPHAN_FORM_SQL)
                form_updated += cur.rowcount or 0

    return {
        "voice_candidates": voice_candidates,
        "form_candidates": form_candidates,
        "voice_updated": voice_updated,
        "form_updated": form_updated,
    }


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Backfill legacy design_blueprints canvas_data mode.")
    parser.add_argument("--dry-run", action="store_true", help="Report candidate counts without writing.")
    args = parser.parse_args(argv)

    res = run_backfill(dry_run=args.dry_run)
    mode_tag = "DRY-RUN" if args.dry_run else "EXECUTED"
    print(
        f"[{mode_tag}] voice_candidates={res['voice_candidates']}, form_candidates={res['form_candidates']}, "
        f"voice_updated={res['voice_updated']}, form_updated={res['form_updated']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
