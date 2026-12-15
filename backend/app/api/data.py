from fastapi import APIRouter, UploadFile, File, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import aiofiles
from pathlib import Path

from app.core.config import settings

router = APIRouter()


class LoadDataResponse(BaseModel):
    session_id: str
    n_obs: int
    n_vars: int
    message: str


@router.post("/upload/{session_id}")
async def upload_h5ad(
    session_id: str,
    file: UploadFile = File(...),
    request: Request = None,
):
    """Upload and load an .h5ad file into a session."""
    original_name = Path(file.filename or "dataset.h5ad").name
    if Path(original_name).suffix.lower() not in {".h5ad", ".h5"}:
        raise HTTPException(400, "Only .h5ad and .h5 files are supported")

    session_manager = request.app.state.session_manager
    session = await session_manager.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found")

    # Stream to disk and enforce the configured limit without buffering the full
    # upload in memory. A temporary suffix prevents partially uploaded files
    # from being mistaken for completed datasets.
    data_dir = Path(settings.data_dir) / session_id
    data_dir.mkdir(parents=True, exist_ok=True)
    file_path = data_dir / original_name
    temp_path = data_dir / f"{original_name}.uploading"
    from app.edition import EDITION, DEMO_MAX_UPLOAD_MB
    max_mb = min(settings.max_upload_size_mb, DEMO_MAX_UPLOAD_MB) if EDITION == "demo" else settings.max_upload_size_mb
    max_bytes = max_mb * 1024 * 1024
    total_bytes = 0

    try:
        async with aiofiles.open(temp_path, "wb") as output:
            while chunk := await file.read(8 * 1024 * 1024):
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise HTTPException(
                        413,
                        f"Dataset exceeds the {max_mb} MB upload limit for this edition",
                    )
                await output.write(chunk)
        temp_path.replace(file_path)

        from app.services.data_service import DataService
        data_service = DataService()
        adata_info = await data_service.load_h5ad(session_id, str(file_path))
    except HTTPException:
        temp_path.unlink(missing_ok=True)
        raise
    except Exception as exc:
        temp_path.unlink(missing_ok=True)
        file_path.unlink(missing_ok=True)
        raise HTTPException(422, f"Unable to read this AnnData file: {exc}") from exc
    finally:
        await file.close()

    from app.services.reproducibility import sha256_file
    digest = sha256_file(file_path)
    await session_manager.update(session_id, adata_path=str(file_path), metadata={"filename": original_name, "n_obs": adata_info["n_obs"], "n_vars": adata_info["n_vars"], "obs_keys": adata_info.get("obs_keys", []), "var_keys": adata_info.get("var_keys", []), "layers": adata_info.get("layers", []), "dataset_sha256": digest, "dataset_size_bytes": total_bytes})

    return LoadDataResponse(
        session_id=session_id,
        n_obs=adata_info["n_obs"],
        n_vars=adata_info["n_vars"],
        message=f"Loaded {file.filename} successfully",
    )
