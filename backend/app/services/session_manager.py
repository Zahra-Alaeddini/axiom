"""SQLite-backed local project/session store for Axiom.

The database stores project metadata and analysis history; large AnnData files
remain on disk in the per-project data directory.
"""
from dataclasses import dataclass, field, asdict
from typing import Dict, Optional, List, Any
from pathlib import Path
import asyncio
import json
import sqlite3
from datetime import datetime, timezone
from loguru import logger


@dataclass
class Session:
    id: str
    name: str
    status: str = "idle"
    adata_path: Optional[str] = None
    metadata: Dict[str, Any] = field(default_factory=dict)
    active_agents: List[str] = field(default_factory=list)
    history: List[Dict[str, Any]] = field(default_factory=list)
    created_at: str = ""
    updated_at: str = ""

    def public(self) -> Dict[str, Any]:
        data = asdict(self)
        data.pop("active_agents", None)
        return data


class SessionManager:
    def __init__(self, database_path: Optional[str] = None):
        default_dir = Path(__file__).resolve().parents[2] / "data"
        self.database_path = Path(database_path or default_dir / "axiom_projects.sqlite3")
        self.data_dir = self.database_path.parent
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.database_path.parent.mkdir(parents=True, exist_ok=True)
        self._sessions: Dict[str, Session] = {}
        self._lock = asyncio.Lock()
        self._initialize()

    def _connect(self):
        conn = sqlite3.connect(self.database_path, timeout=30)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        return conn

    def _initialize(self):
        with self._connect() as db:
            db.execute("""CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL,
                adata_path TEXT, metadata_json TEXT NOT NULL DEFAULT '{}',
                history_json TEXT NOT NULL DEFAULT '[]', created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )""")
            db.execute("CREATE INDEX IF NOT EXISTS idx_projects_updated ON projects(updated_at DESC)")
            rows = db.execute("SELECT * FROM projects ORDER BY updated_at DESC").fetchall()
        for row in rows:
            self._sessions[row["id"]] = self._from_row(row)
        logger.info(f"Restored {len(self._sessions)} local Axiom projects")

    @staticmethod
    def _from_row(row) -> Session:
        return Session(
            id=row["id"], name=row["name"], status=row["status"],
            adata_path=row["adata_path"],
            metadata=json.loads(row["metadata_json"] or "{}"),
            history=json.loads(row["history_json"] or "[]"),
            created_at=row["created_at"], updated_at=row["updated_at"],
        )

    def _persist(self, session: Session):
        session.updated_at = datetime.now(timezone.utc).isoformat()
        with self._connect() as db:
            db.execute("""INSERT INTO projects
                (id,name,status,adata_path,metadata_json,history_json,created_at,updated_at)
                VALUES (?,?,?,?,?,?,?,?)
                ON CONFLICT(id) DO UPDATE SET name=excluded.name,status=excluded.status,
                adata_path=excluded.adata_path,metadata_json=excluded.metadata_json,
                history_json=excluded.history_json,updated_at=excluded.updated_at""",
                (session.id, session.name, session.status, session.adata_path,
                 json.dumps(session.metadata, ensure_ascii=False, default=str),
                 json.dumps(session.history, ensure_ascii=False, default=str),
                 session.created_at, session.updated_at))

    async def create(self, session_id: str, name: str) -> Session:
        async with self._lock:
            now = datetime.now(timezone.utc).isoformat()
            session = Session(id=session_id, name=name.strip() or "Untitled Analysis", created_at=now, updated_at=now)
            self._sessions[session_id] = session
            self._persist(session)
            logger.info(f"Created project {session_id}: {session.name}")
            return session

    async def get(self, session_id: str) -> Optional[Session]:
        return self._sessions.get(session_id)

    async def list(self) -> List[Session]:
        return sorted(self._sessions.values(), key=lambda s: s.updated_at, reverse=True)

    async def update(self, session_id: str, **kwargs):
        async with self._lock:
            session = self._sessions.get(session_id)
            if not session:
                return None
            for key, value in kwargs.items():
                if key in {"name", "status", "adata_path", "metadata", "active_agents", "history"}:
                    if key == "metadata" and isinstance(value, dict):
                        session.metadata = {**session.metadata, **value}
                    else:
                        setattr(session, key, value)
            self._persist(session)
            return session

    async def append_history(self, session_id: str, item: Dict[str, Any]):
        async with self._lock:
            session = self._sessions.get(session_id)
            if not session:
                return
            safe_item = {k: v for k, v in item.items() if k != "data"}
            data = item.get("data")
            if isinstance(data, dict):
                safe_item["data_summary"] = {"keys": list(data.keys())[:40]}
            session.history.append({**safe_item, "recorded_at": datetime.now(timezone.utc).isoformat()})
            session.history = session.history[-500:]
            self._persist(session)

    async def delete(self, session_id: str) -> bool:
        async with self._lock:
            session = self._sessions.pop(session_id, None)
            if not session:
                return False
            with self._connect() as db:
                db.execute("DELETE FROM projects WHERE id=?", (session_id,))
            return True

    async def add_run_record(self, session_id: str, record: Dict[str, Any]):
        await self.append_history(session_id, {"kind": "analysis_run", **record})

    async def save_workflow(self, session_id: str, workflow: Dict[str, Any]):
        async with self._lock:
            session = self._sessions.get(session_id)
            if not session:
                return None
            workflows = session.metadata.setdefault("workflows", [])
            existing = next((i for i, item in enumerate(workflows) if item.get("id") == workflow.get("id")), None)
            if existing is None:
                workflows.append(workflow)
            else:
                workflows[existing] = workflow
            self._persist(session)
            return workflow

    async def delete_workflow(self, session_id: str, workflow_id: str) -> bool:
        async with self._lock:
            session = self._sessions.get(session_id)
            if not session:
                return False
            workflows = session.metadata.setdefault("workflows", [])
            before = len(workflows)
            session.metadata["workflows"] = [w for w in workflows if w.get("id") != workflow_id]
            self._persist(session)
            return len(session.metadata["workflows"]) != before

    async def cleanup(self):
        # Projects intentionally survive application shutdown.
        logger.info("Axiom project store closed; local projects preserved")
