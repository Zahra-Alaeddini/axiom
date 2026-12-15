from typing import Dict, Any, Optional
import scanpy as sc
from loguru import logger
from app.agents.base import BaseAgent


class NormalizeAgent(BaseAgent):
    name = "normalize"
    display_name = "Normalization"
    description = "Total-count normalization, log1p, highly variable genes, scaling"

    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        params = params or {}
        adata = self.get_adata()

        target_sum = params.get("target_sum", 1e4)
        n_top_genes = params.get("n_top_genes", 2000)

        logger.info(f"Normalizing {adata.n_obs} cells...")

        # Store raw counts
        adata.layers["counts"] = adata.X.copy()

        sc.pp.normalize_total(adata, target_sum=target_sum)
        sc.pp.log1p(adata)

        # Highly variable genes
        sc.pp.highly_variable_genes(adata, n_top_genes=n_top_genes, subset=False)
        n_hvg = int(adata.var.highly_variable.sum())

        # Scale (optional but common)
        sc.pp.scale(adata, max_value=10)

        self.data_service._cache[self.session_id] = adata

        return {
            "message": f"Normalization complete. Identified {n_hvg} highly variable genes.",
            "data": {
                "n_highly_variable": n_hvg,
                "target_sum": target_sum,
            },
        }
