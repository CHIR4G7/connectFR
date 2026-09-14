from __future__ import annotations

import logging

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from api.core.config import settings

logger = logging.getLogger("api.security.auth")

bearer_scheme = HTTPBearer()


class AuthUser(BaseModel):
    id: str
    email: str | None = None


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> AuthUser:
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
            leeway=10,
            options={"require": ["exp", "iat", "sub"]},
        )
    except jwt.ExpiredSignatureError:
        logger.info("Rejected expired Supabase JWT")
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token expired")
    except jwt.PyJWTError:
        logger.info("Rejected invalid Supabase JWT")
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Could not validate credentials")

    return AuthUser(id=payload["sub"], email=payload.get("email"))
