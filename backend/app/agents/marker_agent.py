from typing import Dict, Any, Optional
import scanpy as sc
from loguru import logger
from app.agents.base import BaseAgent


class MarkerAgent(BaseAgent):
    name = "markers"
    display_name = "Marker Genes"
    description = "Differential expression / marker gene detection per cluster"

    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        params = params or {}
        adata = self.get_adata()

        groupby = params.get("groupby", "leiden")
        method = params.get("method", "wilcoxon")
        n_genes = params.get("n_genes", 20)

        if groupby not in adata.obs.columns:
            raise ValueError(f"Grouping key '{groupby}' not found. Run clustering first.")

        logger.info(f"Finding marker genes (groupby={groupby}, method={method})...")

        sc.tl.rank_genes_groups(
            adata,
            groupby=groupby,
            method=method,
            n_genes=n_genes,
            key_added="rank_genes_groups",
        )

        # Extract top markers for each cluster
        result = adata.uns["rank_genes_groups"]
        groups = result["names"].dtype.names

        top_markers = {}
        for group in groups:
            genes = result["names"][group][:10].tolist()
            scores = result["scores"][group][:10].tolist()
            top_markers[str(group)] = [
                {"gene": g, "score": float(s)} for g, s in zip(genes, scores)
            ]

        self.data_service._cache[self.session_id] = adata

        return {
            "message": f"Marker genes computed for {len(groups)} clusters.",
            "data": {
                "groupby": groupby,
                "method": method,
                "top_markers": top_markers,
            },
        }
