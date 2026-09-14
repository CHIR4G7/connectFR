from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "AI Backend Service Connect FR"
    version: str = "0.1.0"
    debug: bool = False

    # Local dev origins for the Vite frontend (matches supabase/config.toml's
    # site_url + additional_redirect_urls). To override for staging/prod, set
    # CORS_ORIGINS as a JSON array in .env, e.g. CORS_ORIGINS=["https://app.example.com"]
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # Shared HS256 secret Supabase signs session.access_token with.
    # Supabase dashboard -> Project Settings -> API -> JWT Settings.
    supabase_jwt_secret: str = ""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
