from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, Field
from typing import Any, Dict, List
import uuid
from datetime import datetime, timezone

router = APIRouter()
ALLOWED = {"qc", "normalize", "reduce", "cluster", "markers", "visualize"}

class WorkflowStep(BaseModel):
    analysis_type: str
    params: Dict[str, Any] = Field(default_factory=dict)

class WorkflowPayload(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default="", max_length=500)
    steps: List[WorkflowStep] = Field(min_length=1, max_length=20)

@router.get("/{session_id}")
async def list_workflows(session_id: str, request: Request):
    session = await request.app.state.session_manager.get(session_id)
    if not session: raise HTTPException(404, "Project not found")
    return session.metadata.get("workflows", [])

@router.post("/{session_id}")
async def save_workflow(session_id: str, payload: WorkflowPayload, request: Request):
    from app.edition import EDITION, DEMO_MAX_WORKFLOW_STEPS
    if EDITION == "demo" and len(payload.steps) > DEMO_MAX_WORKFLOW_STEPS:
        raise HTTPException(403, f"Demo edition supports up to {DEMO_MAX_WORKFLOW_STEPS} workflow steps")
    invalid = [s.analysis_type for s in payload.steps if s.analysis_type not in ALLOWED]
    if invalid: raise HTTPException(400, f"Unsupported workflow step: {invalid[0]}")
    if EDITION == "demo" and any(s.analysis_type == "markers" for s in payload.steps):
        raise HTTPException(403, "Marker discovery is available in Axiom Full.")
    manager = request.app.state.session_manager
    session = await manager.get(session_id)
    if not session: raise HTTPException(404, "Project not found")
    existing = next((w for w in session.metadata.get("workflows", []) if w.get("name") == payload.name), None)
    workflow = {"id": existing["id"] if existing else str(uuid.uuid4()), "name": payload.name, "description": payload.description, "steps": [s.model_dump() for s in payload.steps], "updated_at": datetime.now(timezone.utc).isoformat()}
    await manager.save_workflow(session_id, workflow)
    return workflow

@router.delete("/{session_id}/{workflow_id}")
async def remove_workflow(session_id: str, workflow_id: str, request: Request):
    if not await request.app.state.session_manager.delete_workflow(session_id, workflow_id):
        raise HTTPException(404, "Workflow not found")
    return {"deleted": True}

@router.post("/{session_id}/{workflow_id}/run")
async def run_workflow(session_id: str, workflow_id: str, request: Request):
    from app.services.analysis_service import AnalysisService
    manager = request.app.state.session_manager
    session = await manager.get(session_id)
    if not session: raise HTTPException(404, "Project not found")
    workflow = next((w for w in session.metadata.get("workflows", []) if w.get("id") == workflow_id), None)
    if not workflow: raise HTTPException(404, "Workflow not found")
    from app.edition import EDITION, DEMO_MAX_WORKFLOW_STEPS
    if EDITION == "demo" and len(workflow["steps"]) > DEMO_MAX_WORKFLOW_STEPS:
        raise HTTPException(403, "This workflow exceeds the Demo edition limit")
    if EDITION == "demo" and any(step.get("analysis_type") == "markers" for step in workflow["steps"]):
        raise HTTPException(403, "Marker discovery is available in Axiom Full.")
    service = AnalysisService(); results = []
    import importlib.metadata as package_metadata, platform, uuid
    from pathlib import Path
    from app.core.config import settings
    dataset_hash = (session.metadata or {}).get("dataset_sha256")
    if not dataset_hash and session.adata_path and Path(session.adata_path).exists():
        from app.services.reproducibility import sha256_file
        dataset_hash = sha256_file(session.adata_path)
    package_versions = {}
    for package in ["scanpy", "anndata", "numpy", "scipy", "pandas", "leidenalg", "igraph"]:
        try: package_versions[package] = package_metadata.version(package)
        except package_metadata.PackageNotFoundError: package_versions[package] = "not-installed"
    for index, step in enumerate(workflow["steps"], 1):
        params = step.get("params") or {}
        started = datetime.now(timezone.utc).isoformat()
        input_dataset_hash = dataset_hash
        result = await service.run(session_id, step["analysis_type"], params)
        from app.services.data_service import DataService
        updated_dataset_hash = DataService.persist_adata(session_id, manager)
        manifest = {"run_id": str(uuid.uuid4()), "edition": EDITION, "workflow_id": workflow_id, "workflow_name": workflow["name"], "step": index, "analysis_type": step["analysis_type"], "parameters": params, "random_seed": settings.random_state, "dataset_sha256": input_dataset_hash, "axiom_version": "0.4.1", "python_version": platform.python_version(), "platform": platform.platform(), "packages": package_versions, "started_at": started, "finished_at": datetime.now(timezone.utc).isoformat(), "status": "completed"}
        results.append({"step": index, "analysis_type": step["analysis_type"], "message": result.get("message", "Completed"), "reproducibility": manifest})
        if updated_dataset_hash: dataset_hash = updated_dataset_hash
    await manager.add_run_record(session_id, {"agent": "workflow", "workflow_id": workflow_id, "workflow_name": workflow["name"], "status": "completed", "message": f"Completed {len(results)} workflow steps", "steps": results})
    return {"workflow_id": workflow_id, "results": results}
