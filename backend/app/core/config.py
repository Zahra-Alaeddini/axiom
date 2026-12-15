from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path


class Settings(BaseSettings):
    app_name: str = "Axiom"
    debug: bool = True
    host: str = "127.0.0.1"
    port: int = 8741

    # Ollama
    ollama_base_url: str = "http://127.0.0.1:11434"
    default_model: str = "qwen2.5:7b"  # Safe for 16GB RAM

    # Paths
    data_dir: str = str(Path(__file__).resolve().parents[2] / "data")
    cache_dir: str = str(Path(__file__).resolve().parents[2] / "cache")
    max_upload_size_mb: int = 4096
    database_path: str = str(Path(__file__).resolve().parents[2] / "data" / "axiom_projects.sqlite3")

    # Compute
    n_jobs: int = 4
    random_state: int = 42

    class Config:
        env_file = ".env"
        env_prefix = "AXIOM_"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

# Ensure dirs exist
Path(settings.data_dir).mkdir(parents=True, exist_ok=True)
Path(settings.cache_dir).mkdir(parents=True, exist_ok=True)
