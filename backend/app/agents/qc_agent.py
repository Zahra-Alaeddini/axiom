from typing import Dict, Any, Optional
import scanpy as sc
from loguru import logger
from app.agents.base import BaseAgent
from app.core.config import settings


class QCAgent(BaseAgent):
    name = "qc"
    display_name = "Quality Control"
    description = "Filters cells and genes, calculates QC metrics (mito%, n_genes, etc.)"

    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        params = params or {}
        adata = self.get_adata()

        # Default thresholds (can be overridden)
        min_genes = params.get("min_genes", 200)
        max_genes = params.get("max_genes", 5000)
        max_mito = params.get("max_mito", 20.0)  # percent

        logger.info(f"QC starting: {adata.n_obs} cells × {adata.n_vars} genes")

        # Calculate QC metrics
        adata.var["mt"] = adata.var_names.str.startswith(("MT-", "mt-"))
        sc.pp.calculate_qc_metrics(adata, qc_vars=["mt"], percent_top=None, log1p=False, inplace=True)

        n_before = adata.n_obs

        # Filter cells
        sc.pp.filter_cells(adata, min_genes=min_genes)
        sc.pp.filter_genes(adata, min_cells=3)

        # Mito filter
        adata = adata[adata.obs.pct_counts_mt < max_mito, :].copy()

        n_after = adata.n_obs
        filtered = n_before - n_after

        # Update cache
        self.data_service._cache[self.session_id] = adata

        summary = {
            "cells_before": n_before,
            "cells_after": n_after,
            "cells_filtered": filtered,
            "genes_remaining": adata.n_vars,
            "median_genes": float(adata.obs.n_genes_by_counts.median()),
            "median_mito": float(adata.obs.pct_counts_mt.median()),
        }

        return {
            "message": f"QC complete. Filtered {filtered} cells. Remaining: {n_after} cells × {adata.n_vars} genes.",
            "data": summary,
        }
