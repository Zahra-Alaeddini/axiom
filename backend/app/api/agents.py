from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from fastapi.responses import StreamingResponse
import json
from datetime import datetime, timezone
import importlib.metadata as package_metadata
import platform
import uuid
from pathlib import Path

router = APIRouter()


class AgentRequest(BaseModel):
    session_id: str
    message: str
    # Optional: force a specific agent or workflow
    preferred_agent: Optional[str] = None


class AgentStep(BaseModel):
    agent: str
    status: str  # running | completed | failed
    message: str
    data: Optional[Dict[str, Any]] = None


@router.post("/run")
async def run_agent(req: AgentRequest, request: Request):
    """
    Main entry point for natural language agent interaction.
    Returns a streaming response of agent steps.
    """
    session_manager = request.app.state.session_manager
    session = await session_manager.get(req.session_id)
    if not session:
        raise HTTPException(404, "Session not found")

    from app.agents.orchestrator import Orchestrator
    from app.edition import EDITION
    allowed = {"qc", "normalize", "reduce", "cluster", "visualize"} if EDITION == "demo" else None
    orchestrator = Orchestrator(session_id=req.session_id, allowed_agents=allowed)

    async def event_stream():
        await session_manager.update(req.session_id, status="running")
        run_started = datetime.now(timezone.utc).isoformat()
        session_now = await session_manager.get(req.session_id)
        dataset_hash = (session_now.metadata or {}).get("dataset_sha256") if session_now else None
        if not dataset_hash and session_now and session_now.adata_path and Path(session_now.adata_path).exists():
            from app.services.reproducibility import sha256_file
            dataset_hash = sha256_file(session_now.adata_path)
        package_versions = {}
        for package in ["scanpy", "anndata", "numpy", "scipy", "pandas", "leidenalg", "igraph"]:
            try: package_versions[package] = package_metadata.version(package)
            except package_metadata.PackageNotFoundError: package_versions[package] = "not-installed"
        planned_agents = []
        step_input_hash = dataset_hash
        async for step in orchestrator.run(req.message):
            if step.get("agent") == "orchestrator" and step.get("status") == "planned":
                planned_agents = (step.get("data") or {}).get("plan", [])
            if step.get("status") == "running" and step.get("agent") not in {"orchestrator", "system"}:
                current_session = await session_manager.get(req.session_id)
                step_input_hash = (current_session.metadata or {}).get("dataset_sha256") if current_session else dataset_hash
            if step.get("status") == "completed" and step.get("agent") not in {"orchestrator", "system"}:
                from app.core.config import settings
                from app.services.data_service import DataService
                DataService.persist_adata(req.session_id, session_manager)
                step["run_manifest"] = {"run_id": str(uuid.uuid4()), "analysis_type": step.get("agent"), "request_text": req.message, "planned_agents": planned_agents, "random_seed": settings.random_state, "dataset_sha256": step_input_hash, "axiom_version": "0.4.1", "python_version": platform.python_version(), "platform": platform.platform(), "packages": package_versions, "planner_model": orchestrator.model, "started_at": run_started, "finished_at": datetime.now(timezone.utc).isoformat(), "status": "completed"}
            await session_manager.append_history(req.session_id, step)
            step_status = step.get("status")
            if step_status in {"running", "planning"}:
                await session_manager.update(req.session_id, status="running")
            elif step_status == "failed":
                await session_manager.update(req.session_id, status="error")
            elif step.get("agent") == "orchestrator" and step_status == "completed":
                await session_manager.update(req.session_id, status="idle")
            yield f"data: {json.dumps(step, default=str)}\n\n"
        yield "data: {\"status\": \"done\"}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.get("/status/{session_id}")
async def agent_status(session_id: str, request: Request):
    session_manager = request.app.state.session_manager
    session = await session_manager.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found")
    return {"session_id": session_id, "active_agents": session.active_agents}
