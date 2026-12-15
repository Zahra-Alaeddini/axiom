from typing import Dict, Any
from loguru import logger
from app.agents.qc_agent import QCAgent
from app.agents.normalize_agent import NormalizeAgent
from app.agents.reduce_agent import DimReduceAgent
from app.agents.cluster_agent import ClusterAgent
from app.agents.marker_agent import MarkerAgent
from app.agents.viz_agent import VizAgent


class AnalysisService:
    """Deterministic (non-LLM) analysis pipelines for speed and reproducibility."""

    AGENTS = {
        "qc": QCAgent,
        "normalize": NormalizeAgent,
        "reduce": DimReduceAgent,
        "cluster": ClusterAgent,
        "markers": MarkerAgent,
        "visualize": VizAgent,
    }

    async def run(self, session_id: str, analysis_type: str, params: Dict[str, Any]) -> Dict[str, Any]:
        if analysis_type not in self.AGENTS:
            raise ValueError(f"Unknown analysis type: {analysis_type}")

        agent_cls = self.AGENTS[analysis_type]
        agent = agent_cls(session_id=session_id)
        result = await agent.run(params=params)
        return result
