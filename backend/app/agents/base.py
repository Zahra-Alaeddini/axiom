from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from app.services.data_service import DataService


class BaseAgent(ABC):
    """Base class for all computational agents."""

    name: str = "base"
    display_name: str = "Base Agent"
    description: str = ""

    def __init__(self, session_id: str):
        self.session_id = session_id
        self.data_service = DataService()

    def get_adata(self):
        return self.data_service.get_adata(self.session_id)

    @abstractmethod
    async def run(self, user_message: str = "", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Execute the agent.
        Returns:
            {
                "message": str,          # human-readable summary
                "data": dict | None,     # structured results for frontend
            }
        """
        pass
