from typing import Dict, Any, Optional
import scanpy as sc
import plotly.express as px
import plotly.graph_objects as go
from loguru import logger
from app.agents.base import BaseAgent
import json


class VizAgent(BaseAgent):
    name = "visualize"
    display_name = "Visualization"
    description = "Generates interactive plots (UMAP, violin, etc.) as Plotly JSON"

    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        params = params or {}
        adata = self.get_adata()

        color_by = params.get("color_by", "leiden" if "leiden" in adata.obs.columns else None)

        plots = {}

        # UMAP
        if "X_umap" in adata.obsm:
            logger.info("Generating UMAP plot...")
            umap_df = sc.get.obs_df(adata, keys=[color_by] if color_by else [])
            umap_df["UMAP1"] = adata.obsm["X_umap"][:, 0]
            umap_df["UMAP2"] = adata.obsm["X_umap"][:, 1]

            fig = px.scatter(
                umap_df,
                x="UMAP1",
                y="UMAP2",
                color=color_by,
                opacity=0.7,
                width=800,
                height=600,
                template="plotly_dark",
            )
            fig.update_layout(
                margin=dict(l=20, r=20, t=40, b=20),
                paper_bgcolor="rgba(0,0,0,0)",
                plot_bgcolor="rgba(0,0,0,0)",
            )
            plots["umap"] = json.loads(fig.to_json())

        return {
            "message": f"Generated {len(plots)} visualization(s).",
            "data": {
                "plots": plots,
            },
        }
