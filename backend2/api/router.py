from __future__ import annotations

from fastapi import APIRouter

from api.routes.health import router as health_router
from api.routes.me import router as me_router

router = APIRouter()
router.include_router(health_router)
router.include_router(me_router)
