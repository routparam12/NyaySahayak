from __future__ import annotations

import os
import re
from typing import Any, Dict, List, Optional

from app.services.rules import LEGACY_SECTION_MAP, RULES_TABLE

# In-memory corpus indexed for hybrid retrieval when pgvector / DATABASE_URL is absent
STATUTORY_CHUNKS: List[Dict[str, Any]] = [
    {
        "collection": "statutes",
        "chunk_key": r["id"],
        "module_id": r["moduleId"],
        "act": r["act"],
        "section": r["section"],
        "legacy_section": r.get("legacySection", ""),
        "content": (
            f"{r['act']} {r['section']} ({r.get('legacySection', '')}): "
            f"{r['title']['en']} | {r['title']['hi']}. "
            f"{r.get('fineRangeInr', '')}"
        ).strip(),
        "source_url": r["sourceUrl"],
        "last_checked": r["lastChecked"],
        "verified": r["verified"],
    }
    for r in RULES_TABLE
] + [
    {
        "collection": "procedures",
        "chunk_key": f"legacy-{k.lower().replace(' ', '-')}",
        "module_id": "police-stop" if k.startswith("CrPC") else "traffic-challan",
        "act": "BNS / BNSS Crosswalk",
        "section": v,
        "legacy_section": k,
        "content": f"Legacy {k} maps to {v}",
        "source_url": "https://www.indiacode.nic.in/",
        "last_checked": "2026-10-15",
        "verified": True,
    }
    for k, v in LEGACY_SECTION_MAP.items()
]


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-zA-Z0-9\u0900-\u097F]+", (text or "").lower()))


def retrieve_grounding_chunks(
    query: str,
    *,
    module_id: Optional[str] = None,
    state_code: Optional[str] = None,
    limit: int = 5,
) -> List[Dict[str, Any]]:
    """
    Hybrid retrieval layer:
    1. Uses PostgreSQL + pgvector metadata-filtered search when DATABASE_URL is configured and reachable.
    2. Falls back deterministically to keyword/token overlap + legacy IPC/CrPC crosswalk over RULES_TABLE.
    """
    db_url = os.getenv("DATABASE_URL", "")
    if db_url:
        try:
            import psycopg  # type: ignore

            with psycopg.connect(db_url, connect_timeout=2) as conn:
                with conn.cursor() as cur:
                    sql = """
                        SELECT collection, chunk_key, content, act, section, module_id, source_url, last_checked
                        FROM vector_chunks
                        WHERE (%s::text IS NULL OR module_id = %s)
                          AND (%s::text IS NULL OR state_code IS NULL OR state_code = %s)
                        LIMIT %s
                    """
                    cur.execute(sql, (module_id, module_id, state_code, state_code, limit))
                    rows = cur.fetchall()
                    if rows:
                        return [
                            {
                                "collection": row[0],
                                "chunk_key": row[1],
                                "content": row[2],
                                "act": row[3],
                                "section": row[4],
                                "module_id": row[5],
                                "source_url": row[6],
                                "last_checked": str(row[7]) if row[7] else None,
                            }
                            for row in rows
                        ]
        except Exception:
            pass

    q_tokens = _tokenize(query)
    scored: List[tuple[int, Dict[str, Any]]] = []
    for chunk in STATUTORY_CHUNKS:
        if module_id and chunk["module_id"] != module_id:
            continue
        c_tokens = _tokenize(chunk["content"])
        overlap = len(q_tokens.intersection(c_tokens))
        boost = 2 if chunk.get("verified") else 0
        scored.append((overlap * 10 + boost, chunk))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [c for _, c in scored[:limit]]
