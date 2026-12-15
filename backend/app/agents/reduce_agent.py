from typing import Dict, Any, Optional
import scanpy as sc
from loguru import logger
from app.agents.base import BaseAgent
from app.core.config import settings


class DimReduceAgent(BaseAgent):
    name = "reduce"
    display_name = "Dimensionality Reduction"
    description = "PCA → Neighbors → UMAP (and optionally t-SNE)"

    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        params = params or {}
        adata = self.get_adata()

        n_pcs = params.get("n_pcs", 40)
        n_neighbors = params.get("n_neighbors", 15)
        use_hvg = params.get("use_hvg", True)

        logger.info("Running PCA + UMAP...")

        # Use HVGs if available
        if use_hvg and "highly_variable" in adata.var.columns:
            sc.tl.pca(adata, n_comps=n_pcs, use_highly_variable=True)
        else:
            sc.tl.pca(adata, n_comps=n_pcs)

        sc.pp.neighbors(adata, n_neighbors=n_neighbors, n_pcs=n_pcs, random_state=settings.random_state)
        sc.tl.umap(adata, random_state=settings.random_state)

        self.data_service._cache[self.session_id] = adata

        return {
            "message": f"Dimensionality reduction complete (PCA {n_pcs} → UMAP).",
            "data": {
                "n_pcs": n_pcs,
                "n_neighbors": n_neighbors,
                "has_umap": "X_umap" in adata.obsm,
            },
        }
