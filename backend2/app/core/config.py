# ...existing code...
from dataclasses import dataclass
from functools import lru_cache
import os
from dotenv import load_dotenv

load_dotenv(".env")


def _env(name, default, typ=str):
    val = os.getenv(name)
    if val is None:
        return default
    try:
        if typ is bool:
            return val.lower() in ("1", "true", "yes", "y", "on")
        return typ(val)
    except Exception:
        return default


@dataclass
class Settings:
    # App
    APP_NAME: str = "EventIQ API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Database - SQLite for MVP
    DATABASE_URL: str = "sqlite+aiosqlite:///./eventiq.db"
    DATABASE_URL_SYNC: str = "sqlite:///./eventiq.db"

    # LLM provider
    LLM_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-pro"
    GEMINI_EMBEDDING_MODEL: str = "gemini-embedding-2-flash"
    EMBEDDING_MODEL: str = ""  # unified embedding model to use (can be set via .env)
    EMBEDDING_DIMENSIONS: int = 1536
    CHROMA_PERSIST_DIR: str = "./vector_store"
    UPLOADS_DIR: str = "./uploads"
    BACKUP_TEXT_DIR: str = "./extracted_markdown"

    # Redis (for Celery)
    REDIS_URL: str = "redis://localhost:6379/0"

    # AI Processing
    CHUNK_SIZE_TRANSCRIPT: int = 500
    CHUNK_OVERLAP_TRANSCRIPT: int = 100
    CHUNK_SIZE_PPT: int = 300
    CHUNK_OVERLAP_PPT: int = 50
    TOP_K_RETRIEVAL: int = 5
    SIMILARITY_THRESHOLD: float = 0.75
    MAX_CONTEXT_TOKENS: int = 3000

    # Rate Limits
    RATE_LIMIT_EVENT_CREATE: int = 20
    RATE_LIMIT_QUESTIONS: int = 100
    RATE_LIMIT_AI_OPS: int = 50


@lru_cache()
def get_settings() -> Settings:
    # read envs first
    llm_provider = _env("LLM_PROVIDER", "gemini", str)
    gemini_model = _env("GEMINI_MODEL", "gemini-1.5-pro", str)
    gemini_embedding = _env("GEMINI_EMBEDDING_MODEL", "models/gemini-embedding-2", str)
    env_embedding = _env("EMBEDDING_MODEL", "", str)

    # determine final embedding model: explicit EMBEDDING_MODEL env wins,
    # otherwise use provider-specific default
    if env_embedding:
        final_embedding = env_embedding
    else:
        if llm_provider.lower() == "gemini":
            final_embedding = gemini_embedding
        else:
            # fallback: if you use OpenAI, set EMBEDDING_MODEL in .env (e.g. text-embedding-3-small)
            final_embedding = ""

    return Settings(
        APP_NAME=_env("APP_NAME", "EventIQ API", str),
        APP_VERSION=_env("APP_VERSION", "1.0.0", str),
        DEBUG=_env("DEBUG", True, bool),
        DATABASE_URL=_env("DATABASE_URL", "sqlite+aiosqlite:///./eventiq.db", str),
        DATABASE_URL_SYNC=_env("DATABASE_URL_SYNC", "sqlite:///./eventiq.db", str),
        LLM_PROVIDER=llm_provider,
        GEMINI_API_KEY=_env("GEMINI_API_KEY", "", str),
        GEMINI_MODEL=gemini_model,
        GEMINI_EMBEDDING_MODEL=gemini_embedding,
        EMBEDDING_MODEL=final_embedding,
        EMBEDDING_DIMENSIONS=_env("EMBEDDING_DIMENSIONS", 1536, int),
        CHROMA_PERSIST_DIR=_env("CHROMA_PERSIST_DIR", "./vector_store", str),
        UPLOADS_DIR=_env("UPLOADS_DIR", "./uploads", str),
        BACKUP_TEXT_DIR=_env("BACKUP_TEXT_DIR", "./extracted_markdown", str),
        REDIS_URL=_env("REDIS_URL", "redis://localhost:6379/0", str),
        CHUNK_SIZE_TRANSCRIPT=_env("CHUNK_SIZE_TRANSCRIPT", 500, int),
        CHUNK_OVERLAP_TRANSCRIPT=_env("CHUNK_OVERLAP_TRANSCRIPT", 100, int),
        CHUNK_SIZE_PPT=_env("CHUNK_SIZE_PPT", 300, int),
        CHUNK_OVERLAP_PPT=_env("CHUNK_OVERLAP_PPT", 50, int),
        TOP_K_RETRIEVAL=_env("TOP_K_RETRIEVAL", 5, int),
        SIMILARITY_THRESHOLD=_env("SIMILARITY_THRESHOLD", 0.75, float),
        MAX_CONTEXT_TOKENS=_env("MAX_CONTEXT_TOKENS", 3000, int),
        RATE_LIMIT_EVENT_CREATE=_env("RATE_LIMIT_EVENT_CREATE", 20, int),
        RATE_LIMIT_QUESTIONS=_env("RATE_LIMIT_QUESTIONS", 100, int),
        RATE_LIMIT_AI_OPS=_env("RATE_LIMIT_AI_OPS", 50, int),
    )


settings = get_settings()
# ...existing code...
