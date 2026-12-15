from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

router = APIRouter()


class RunAnalysisRequest(BaseModel):
    session_id: str
    analysis_type: str  # qc | normalize | reduce | cluster | markers | custom
    params: Optional[Dict[str, Any]] = None


@router.post("/run")
async def run_analysis(req: RunAnalysisRequest, request: Request):
    """
    Direct (non-agent) analysis endpoints for predefined workflows.
    Useful when you want deterministic, fast pipelines without LLM.
    """
    session_manager = request.app.state.session_manager
    session = await session_manager.get(req.session_id)
    if not session:
        raise HTTPException(404, "Session not found")

    from app.services.analysis_service import AnalysisService
    service = AnalysisService()

    from app.edition import EDITION
    if EDITION == "demo" and req.analysis_type not in {"qc", "normalize", "reduce", "cluster", "visualize"}:
        raise HTTPException(403, "This analysis step is available in Axiom Full.")
    import importlib.metadata as package_metadata, platform, uuid
    from datetime import datetime, timezone
    from app.core.config import settings
    dataset_hash = (session.metadata or {}).get("dataset_sha256")
    if not dataset_hash and session.adata_path:
        from pathlib import Path
        path = Path(session.adata_path)
        if path.exists():
            from app.services.reproducibility import sha256_file
            dataset_hash = sha256_file(path)
    packages = {}
    for package in ["scanpy", "anndata", "numpy", "scipy", "pandas", "leidenalg", "igraph"]:
        try: packages[package] = package_metadata.version(package)
        except package_metadata.PackageNotFoundError: packages[package] = "not-installed"
    run_id = str(uuid.uuid4())
    params = req.params or {}
    run_manifest = {"run_id": run_id, "analysis_type": req.analysis_type, "parameters": params, "random_seed": settings.random_state, "dataset_sha256": dataset_hash, "dataset_filename": (session.metadata or {}).get("filename"), "dataset_n_obs": (session.metadata or {}).get("n_obs"), "dataset_n_vars": (session.metadata or {}).get("n_vars"), "axiom_version": "0.4.1", "python_version": platform.python_version(), "platform": platform.platform(), "packages": packages, "started_at": datetime.now(timezone.utc).isoformat(), "edition": EDITION}
    result = await service.run(req.session_id, req.analysis_type, params)
    from app.services.data_service import DataService
    DataService.persist_adata(req.session_id, session_manager)
    run_manifest["finished_at"] = datetime.now(timezone.utc).isoformat()
    run_manifest["status"] = "completed"
    await session_manager.append_history(req.session_id, {"agent": req.analysis_type, "status": "completed", "message": result.get("message", "Analysis completed"), "run_manifest": run_manifest, "data": {"result_keys": list((result.get("data") or {}).keys())}})
    result["reproducibility"] = run_manifest
    return result
