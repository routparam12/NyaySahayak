from __future__ import annotations

import json
import os
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

DEFAULT_TTL_SECONDS = int(os.getenv("SESSION_TTL_SECONDS", "2700"))  # 45 minutes


class SessionStore:
    """
    Ephemeral session store backed by Redis when REDIS_URL is reachable,
    with automatic in-memory TTL dictionary fallback for local/test runs.
    Stores minimal structured state only; wiped on TTL expiry or DELETE /session/{id}.
    """

    def __init__(self, redis_url: Optional[str] = None, ttl_seconds: int = DEFAULT_TTL_SECONDS) -> None:
        self.ttl_seconds = ttl_seconds
        self._memory: Dict[str, Dict[str, Any]] = {}
        self._redis = None

        target_url = redis_url if redis_url is not None else os.getenv("REDIS_URL", "")
        if target_url:
            try:
                import redis  # type: ignore

                client = redis.Redis.from_url(target_url, decode_responses=True)
                client.ping()
                self._redis = client
            except Exception:
                self._redis = None

    def _prune_memory(self) -> None:
        now = time.time()
        expired = [k for k, v in self._memory.items() if v.get("_expires_ts", 0) <= now]
        for k in expired:
            del self._memory[k]

    def create_session(self, language: str = "en") -> Dict[str, Any]:
        session_id = str(uuid.uuid4())
        now_dt = datetime.now(timezone.utc)
        expires_dt = now_dt + timedelta(seconds=self.ttl_seconds)
        record: Dict[str, Any] = {
            "id": session_id,
            "language": "hi" if language == "hi" else "en",
            "moduleId": None,
            "answers": {},
            "proctorRedOverride": False,
            "createdAt": now_dt.isoformat(),
            "expiresAt": expires_dt.isoformat(),
        }
        if self._redis is not None:
            self._redis.setex(f"nyay:session:{session_id}", self.ttl_seconds, json.dumps(record))
        else:
            self._prune_memory()
            self._memory[session_id] = {**record, "_expires_ts": time.time() + self.ttl_seconds}
        return record

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        if not session_id:
            return None
        if self._redis is not None:
            raw = self._redis.get(f"nyay:session:{session_id}")
            if not raw:
                return None
            return json.loads(raw)
        self._prune_memory()
        rec = self._memory.get(session_id)
        if not rec:
            return None
        return {k: v for k, v in rec.items() if k != "_expires_ts"}

    def update_session(
        self,
        session_id: str,
        *,
        module_id: Optional[str] = None,
        answers: Optional[Dict[str, Any]] = None,
        proctor_red_override: Optional[bool] = None,
    ) -> Optional[Dict[str, Any]]:
        rec = self.get_session(session_id)
        if rec is None:
            return None
        if module_id is not None:
            rec["moduleId"] = module_id
        if answers is not None:
            rec["answers"] = answers
        if proctor_red_override:
            rec["proctorRedOverride"] = True

        expires_dt = datetime.now(timezone.utc) + timedelta(seconds=self.ttl_seconds)
        rec["expiresAt"] = expires_dt.isoformat()

        if self._redis is not None:
            self._redis.setex(f"nyay:session:{session_id}", self.ttl_seconds, json.dumps(rec))
        else:
            self._memory[session_id] = {**rec, "_expires_ts": time.time() + self.ttl_seconds}
        return rec

    def delete_session(self, session_id: str) -> bool:
        if self._redis is not None:
            return bool(self._redis.delete(f"nyay:session:{session_id}"))
        return self._memory.pop(session_id, None) is not None


session_store = SessionStore()
