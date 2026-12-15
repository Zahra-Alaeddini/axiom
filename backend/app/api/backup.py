from fastapi import APIRouter, Request, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pathlib import Path, PurePosixPath
import json, zipfile, uuid, hashlib, shutil, tempfile
from datetime import datetime, timezone

router = APIRouter()

@router.get("/{session_id}")
async def backup_project(session_id: str, request: Request):
    from app.edition import EDITION
    if EDITION == "demo": raise HTTPException(403, "Project backup is available in Axiom Full.")
    session = await request.app.state.session_manager.get(session_id)
    if not session: raise HTTPException(404, "Project not found")
    tmp = tempfile.NamedTemporaryFile(prefix="axiom-backup-", suffix=".zip", delete=False)
    tmp_path = Path(tmp.name); tmp.close(); files = []
    try:
        if session.adata_path and Path(session.adata_path).is_file():
            source = Path(session.adata_path)
            digest = hashlib.sha256()
            with source.open("rb") as stream:
                for chunk in iter(lambda: stream.read(1024 * 1024), b""): digest.update(chunk)
            files.append({"archive_path": f"dataset/{source.name}", "sha256": digest.hexdigest(), "size": source.stat().st_size})
        manifest = {"format": "axiom-project-backup", "format_version": 1, "created_at": datetime.now(timezone.utc).isoformat(), "project": session.public(), "files": files}
        with zipfile.ZipFile(tmp_path, "w", zipfile.ZIP_DEFLATED, compresslevel=3) as z:
            z.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2))
            for item in files: z.write(session.adata_path, item["archive_path"])
        return FileResponse(tmp_path, media_type="application/zip", filename=f"axiom-{session.id[:8]}-backup.zip", background=BackgroundTask(lambda: tmp_path.unlink(missing_ok=True)))
    except Exception:
        tmp_path.unlink(missing_ok=True); raise

@router.post("/restore")
async def restore_project(request: Request, file: UploadFile = File(...)):
    from app.edition import EDITION
    if EDITION == "demo": raise HTTPException(403, "Project restore is available in Axiom Full.")
    temp_dir = None
    try:
        file.file.seek(0, 2); size = file.file.tell(); file.file.seek(0)
        if size > 10 * 1024 * 1024 * 1024: raise HTTPException(413, "Backup exceeds 10 GB")
        with zipfile.ZipFile(file.file) as z:
            names = z.namelist()
            if "manifest.json" not in names or any(PurePosixPath(n).is_absolute() or ".." in PurePosixPath(n).parts for n in names): raise ValueError("Invalid archive paths or missing manifest")
            expanded_size = sum(info.file_size for info in z.infolist())
            if expanded_size > 12 * 1024 * 1024 * 1024:
                raise ValueError("Expanded backup exceeds the 12 GB safety limit")
            manifest = json.loads(z.read("manifest.json"))
            if manifest.get("format") != "axiom-project-backup" or manifest.get("format_version") != 1: raise ValueError("Unsupported Axiom backup format")
            project = manifest["project"]
            if not isinstance(project, dict): raise ValueError("Invalid project metadata")
            manager = request.app.state.session_manager
            new_id = str(uuid.uuid4())
            target_dir = Path(manager.data_dir) / new_id
            target_dir.mkdir(parents=True, exist_ok=False); temp_dir = target_dir
            new_data_path = None
            for item in manifest.get("files", []):
                archive_name = item.get("archive_path", "")
                if archive_name not in names or not archive_name.startswith("dataset/") or Path(archive_name).name in {"", ".", ".."}: raise ValueError("Dataset entry is missing or unsafe")
                target = target_dir / Path(archive_name).name
                digest = hashlib.sha256()
                with z.open(archive_name) as source, target.open("wb") as output:
                    for chunk in iter(lambda: source.read(1024 * 1024), b""):
                        digest.update(chunk); output.write(chunk)
                if digest.hexdigest() != item.get("sha256"): raise ValueError("Dataset checksum mismatch")
                new_data_path = str(target)
            session = await manager.create(new_id, f"{project.get('name','Restored project')} (Restored)")
            metadata = project.get("metadata") or {}; history = project.get("history") or []
            await manager.update(new_id, metadata=metadata, history=history, adata_path=new_data_path)
            return {"restored": True, "id": new_id, "name": session.name, "dataset_restored": bool(new_data_path)}
    except HTTPException:
        if temp_dir: shutil.rmtree(temp_dir, ignore_errors=True)
        raise
    except (zipfile.BadZipFile, KeyError, ValueError, json.JSONDecodeError) as exc:
        if temp_dir: shutil.rmtree(temp_dir, ignore_errors=True)
        raise HTTPException(400, f"Invalid Axiom backup: {exc}") from exc
    except Exception:
        if temp_dir: shutil.rmtree(temp_dir, ignore_errors=True)
        raise
    finally:
        await file.close()
