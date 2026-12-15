"""
Axiom Agent Orchestrator
Uses a local LLM (via Ollama) to plan agent sequences.
Falls back to keyword planning if Ollama is unavailable.
"""

from typing import AsyncGenerator, Dict, Any, List, Optional
from loguru import logger
import json
import httpx

from app.core.config import settings
from app.agents.base import BaseAgent
from app.agents.qc_agent import QCAgent
from app.agents.normalize_agent import NormalizeAgent
from app.agents.reduce_agent import DimReduceAgent
from app.agents.cluster_agent import ClusterAgent
from app.agents.marker_agent import MarkerAgent
from app.agents.viz_agent import VizAgent


AGENT_REGISTRY = {
    "qc": QCAgent,
    "normalize": NormalizeAgent,
    "reduce": DimReduceAgent,
    "cluster": ClusterAgent,
    "markers": MarkerAgent,
    "visualize": VizAgent,
}

AVAILABLE_AGENTS_DESC = """
Available agents (use only these exact names):
- qc: Quality control — filter cells/genes, mitochondrial %, QC metrics
- normalize: Normalization, log1p, highly variable genes, scaling
- reduce: PCA → Neighbors → UMAP
- cluster: Leiden clustering
- markers: Marker gene / differential expression analysis
- visualize: Generate UMAP and other plots
"""


class Orchestrator:
    def __init__(self, session_id: str, allowed_agents=None):
        self.session_id = session_id
        self.allowed_agents = set(allowed_agents) if allowed_agents else set(AGENT_REGISTRY)
        self.model = settings.default_model
        self.ollama_url = settings.ollama_base_url

    async def run(self, user_message: str) -> AsyncGenerator[Dict[str, Any], None]:
        yield {
            "agent": "orchestrator",
            "status": "planning",
            "message": "Analyzing your request with local LLM...",
        }

        plan = await self._plan_with_llm(user_message)
        plan = [name for name in plan if name in self.allowed_agents]
        if not plan:
            plan = ["qc"] if "qc" in self.allowed_agents else [next(iter(self.allowed_agents))]

        yield {
            "agent": "orchestrator",
            "status": "planned",
            "message": f"Plan: {' → '.join(plan)}",
            "data": {"plan": plan},
        }

        for agent_name in plan:
            if agent_name not in AGENT_REGISTRY:
                yield {
                    "agent": "orchestrator",
                    "status": "error",
                    "message": f"Unknown agent: {agent_name}",
                }
                continue

            agent_cls = AGENT_REGISTRY[agent_name]
            agent: BaseAgent = agent_cls(session_id=self.session_id)

            yield {
                "agent": agent_name,
                "status": "running",
                "message": f"Running {agent.display_name}...",
            }

            try:
                result = await agent.run(user_message)
                yield {
                    "agent": agent_name,
                    "status": "completed",
                    "message": result.get("message", "Done"),
                    "data": result.get("data"),
                }
            except Exception as e:
                logger.exception(f"Agent {agent_name} failed")
                yield {
                    "agent": agent_name,
                    "status": "failed",
                    "message": str(e),
                }
                break

        yield {
            "agent": "orchestrator",
            "status": "completed",
            "message": "All steps finished.",
        }

    async def _plan_with_llm(self, user_message: str) -> List[str]:
        """Try LLM planning first, fall back to keywords."""
        try:
            plan = await self._call_ollama(user_message)
            if plan:
                return plan
        except Exception as e:
            logger.warning(f"Ollama planning failed, using keyword fallback: {e}")

        return self._keyword_plan(user_message)

    async def _call_ollama(self, user_message: str) -> Optional[List[str]]:
        system_prompt = f"""You are the planning brain of Axiom, a single-cell analysis workstation.
Given a user request, output ONLY a JSON array of agent names in the order they should run.
Do not explain. Do not add any other text. Only the JSON array.

{AVAILABLE_AGENTS_DESC}

Examples:
User: "Run full analysis"
["qc", "normalize", "reduce", "cluster", "markers", "visualize"]

User: "Just do quality control and clustering"
["qc", "cluster"]

User: "Show me UMAP"
["visualize"]

User: "Find marker genes"
["markers"]
"""

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            "stream": False,
            "options": {
                "temperature": 0.1,
                "num_predict": 80,
            },
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{self.ollama_url}/api/chat",
                json=payload,
            )
            resp.raise_for_status()
            data = resp.json()
            content = data.get("message", {}).get("content", "").strip()

            # Extract JSON array even if model wraps it
            start = content.find("[")
            end = content.rfind("]") + 1
            if start == -1 or end == 0:
                return None

            plan = json.loads(content[start:end])
            # Validate
            valid = [a for a in plan if a in AGENT_REGISTRY]
            return valid if valid else None

    def _keyword_plan(self, user_message: str) -> List[str]:
        msg = user_message.lower()

        if any(k in msg for k in [
            "full analysis", "complete pipeline", "start from scratch",
            "analyze everything", "run everything", "full pipeline",
            "تحلیل کامل", "همه چیز"
        ]):
            return ["qc", "normalize", "reduce", "cluster", "markers", "visualize"]

        plan = []
        if any(k in msg for k in ["qc", "quality", "filter", "mitochondrial", "doublet", "کنترل کیفیت"]):
            plan.append("qc")
        if any(k in msg for k in ["normalize", "normalization", "scale", "log", "نرمال"]):
            plan.append("normalize")
        if any(k in msg for k in ["umap", "pca", "tsne", "dimensionality", "reduce", "کاهش ابعاد"]):
            plan.append("reduce")
        if any(k in msg for k in ["cluster", "leiden", "louvain", "clustering", "خوشه"]):
            plan.append("cluster")
        if any(k in msg for k in ["marker", "differential", "deg", "gene expression", "مارکر"]):
            plan.append("markers")
        if any(k in msg for k in ["plot", "visualize", "umap plot", "heatmap", "violin", "نمایش", "ویژوال"]):
            plan.append("visualize")

        return plan if plan else ["qc"]
