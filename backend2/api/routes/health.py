from __future__ import annotations

from fastapi import APIRouter

from api.core.config import settings
from api.schemas.health import HealthResponse

router = APIRouter(tags=["meta"])


@router.get("/")
async def root() -> dict[str, str]:
    return {"message": f"Welcome to {settings.app_name}"}


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(version=settings.version)
