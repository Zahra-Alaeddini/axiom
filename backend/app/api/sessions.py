from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Any, Dict, List
import uuid
from pathlib import Path

router = APIRouter()

class CreateSessionRequest(BaseModel):
    name: Optional[str] = Field(default="Untitled Analysis", max_length=120)

class RenameSessionRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)

class SessionResponse(BaseModel):
    id: str
    name: str
    status: str
    adata_path: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    history: List[Dict[str, Any]] = Field(default_factory=list)
    created_at: str = ""
    updated_at: str = ""

@router.post("", response_model=SessionResponse)
async def create_session(req: CreateSessionRequest, request: Request):
    from app.edition import EDITION, DEMO_MAX_PROJECTS
    manager = request.app.state.session_manager
    if EDITION == "demo" and len(await manager.list()) >= DEMO_MAX_PROJECTS:
        raise HTTPException(403, "Demo edition allows one project. Upgrade to Axiom Full for unlimited projects.")
    session = await manager.create(str(uuid.uuid4()), req.name or "Untitled Analysis")
    return session.public()

@router.get("", response_model=List[SessionResponse])
async def list_sessions(request: Request):
    return [s.public() for s in await request.app.state.session_manager.list()]

@router.get("/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str, request: Request):
    session = await request.app.state.session_manager.get(session_id)
    if not session:
        raise HTTPException(404, "Project not found")
    return session.public()

@router.patch("/{session_id}", response_model=SessionResponse)
async def rename_session(session_id: str, req: RenameSessionRequest, request: Request):
    session = await request.app.state.session_manager.update(session_id, name=req.name.strip())
    if not session:
        raise HTTPException(404, "Project not found")
    return session.public()

@router.delete("/{session_id}")
async def delete_session(session_id: str, request: Request, delete_data: bool = False):
    manager = request.app.state.session_manager
    session = await manager.get(session_id)
    if not session:
        raise HTTPException(404, "Project not found")
    data_path = Path(session.adata_path).parent if session.adata_path else None
    await manager.delete(session_id)
    if delete_data and data_path and data_path.exists():
        import shutil
        shutil.rmtree(data_path, ignore_errors=True)
    return {"deleted": True, "data_deleted": bool(delete_data)}
