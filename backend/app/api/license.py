from fastapi import APIRouter, Request, HTTPException
from app.edition import EDITION, DEMO_MAX_PROJECTS, DEMO_MAX_UPLOAD_MB, DEMO_MAX_WORKFLOW_STEPS

router = APIRouter()

@router.get("")
async def edition_info(request: Request):
    demo = EDITION == "demo"
    return {
        "edition": EDITION,
        "demo": demo,
        "limits": ({"projects": DEMO_MAX_PROJECTS, "upload_mb": DEMO_MAX_UPLOAD_MB, "workflow_steps": DEMO_MAX_WORKFLOW_STEPS} if demo else {"projects": None, "upload_mb": 8192, "workflow_steps": 20}),
        "features": {
            "reproducibility": True, "workflow_builder": True,
            "marker_discovery": not demo, "backup_restore": not demo,
            "pdf_export": True, "html_export": True,
        },
    }

@router.post("/guard/project")
async def guard_project(request: Request):
    if EDITION == "demo" and len(await request.app.state.session_manager.list()) >= DEMO_MAX_PROJECTS:
        raise HTTPException(403, "Demo edition allows one project. Upgrade to Axiom Full for unlimited projects.")
    return {"allowed": True}
