from fastapi import APIRouter
from app.api import data, agents, sessions, analysis, reports, workflows, backup, license

api_router = APIRouter()

api_router.include_router(sessions.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(data.router, prefix="/data", tags=["data"])
api_router.include_router(agents.router, prefix="/agents", tags=["agents"])
api_router.include_router(analysis.router, prefix="/analysis", tags=["analysis"])
api_router.include_router(reports.router, prefix="/reports", tags=["reports"])

api_router.include_router(workflows.router, prefix="/workflows", tags=["workflows"])
api_router.include_router(backup.router, prefix="/backup", tags=["backup"])
api_router.include_router(license.router, prefix="/edition", tags=["edition"])
