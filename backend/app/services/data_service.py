from pathlib import Path
from typing import Dict, Any
import anndata as ad
from loguru import logger
from app.core.config import settings


class DataService:
    """Handles loading and basic management of AnnData objects."""

    # In-memory cache of loaded AnnData (session_id -> adata)
    # For production with large datasets, consider disk-backed or memory-mapped
    _cache: Dict[str, ad.AnnData] = {}

    async def load_h5ad(self, session_id: str, file_path: str) -> Dict[str, Any]:
        logger.info(f"Loading {file_path} for session {session_id}")
        try:
            adata = ad.read_h5ad(file_path)
            self._cache[session_id] = adata
            info = {
                "n_obs": adata.n_obs,
                "n_vars": adata.n_vars,
                "obs_keys": list(adata.obs.columns),
                "var_keys": list(adata.var.columns),
                "layers": list(adata.layers.keys()) if adata.layers else [],
            }
            logger.info(f"Loaded: {info['n_obs']} cells × {info['n_vars']} genes")
            return info
        except Exception as e:
            logger.error(f"Failed to load h5ad: {e}")
            raise

    def get_adata(self, session_id: str) -> ad.AnnData:
        if session_id not in self._cache:
            # Restore the AnnData object lazily from the persistent project path.
            from app.main import app
            manager = getattr(app.state, "session_manager", None)
            session = manager._sessions.get(session_id) if manager else None
            if not session or not session.adata_path or not Path(session.adata_path).exists():
                raise ValueError(f"No dataset is available for project {session_id}")
            self._cache[session_id] = ad.read_h5ad(session.adata_path)
        return self._cache[session_id]

    def clear(self, session_id: str):
        if session_id in self._cache:
            del self._cache[session_id]

    @classmethod
    def persist_adata(cls, session_id: str, session_manager) -> str | None:
        """Atomically persist the current in-memory AnnData state to its project file."""
        adata = cls._cache.get(session_id)
        if adata is None:
            return None
        session = session_manager._sessions.get(session_id)
        if not session or not session.adata_path:
            return None
        target = Path(session.adata_path)
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.with_name(target.stem + ".axiom-tmp" + target.suffix)
        try:
            adata.write_h5ad(temporary)
            temporary.replace(target)
        except Exception:
            temporary.unlink(missing_ok=True)
            raise
        from app.services.reproducibility import sha256_file
        digest = sha256_file(target)
        session.metadata["dataset_sha256"] = digest
        session.metadata["dataset_size_bytes"] = target.stat().st_size
        session_manager._persist(session)
        return digest
