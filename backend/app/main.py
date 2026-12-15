"""
Axiom Backend — FastAPI entry point
Runs as a sidecar process managed by Tauri.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from app.core.config import settings
from app.api.router import api_router
from app.services.session_manager import SessionManager


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Axiom backend starting...")
    app.state.session_manager = SessionManager(settings.database_path)
    yield
    logger.info("Axiom backend shutting down...")
    await app.state.session_manager.cleanup()


app = FastAPI(
    title="Axiom",
    description="Agent-based Single-Cell Analysis Workstation",
    version="0.4.1",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:1420",
        "http://127.0.0.1:1420",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "tauri://localhost",
        "https://tauri.localhost",
        "http://tauri.localhost",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "axiom-backend"}
