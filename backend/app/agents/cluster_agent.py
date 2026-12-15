from typing import Dict, Any, Optional
import scanpy as sc
from loguru import logger
from app.agents.base import BaseAgent
from app.core.config import settings


class ClusterAgent(BaseAgent):
    name = "cluster"
    display_name = "Clustering"
    description = "Leiden (or Louvain) community detection"

    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        params = params or {}
        adata = self.get_adata()

        resolution = params.get("resolution", 0.8)
        key_added = params.get("key_added", "leiden")

        if "neighbors" not in adata.uns:
            raise ValueError("Neighbors graph not found. Run dimensionality reduction first.")

        logger.info(f"Running Leiden clustering (resolution={resolution})...")

        sc.tl.leiden(
            adata,
            resolution=resolution,
            key_added=key_added,
            random_state=settings.random_state,
        )

        n_clusters = adata.obs[key_added].nunique()
        self.data_service._cache[self.session_id] = adata

        # Cluster sizes
        sizes = adata.obs[key_added].value_counts().to_dict()

        return {
            "message": f"Clustering complete. Found {n_clusters} clusters (resolution={resolution}).",
            "data": {
                "n_clusters": n_clusters,
                "resolution": resolution,
                "cluster_sizes": {str(k): int(v) for k, v in sizes.items()},
                "key": key_added,
            },
        }
