from __future__ import annotations

from fastapi import APIRouter, Depends

from api.security.auth import AuthUser, get_current_user

router = APIRouter(tags=["Auth"])


@router.get("/me")
async def read_me(user: AuthUser = Depends(get_current_user)) -> AuthUser:
    return user
