# app/modules/auth/routes.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from common.dependency import get_db
from common.public import public
from common.smart_router import SmartAPIRouter
from core.security import verify_password
from core.jwt import create_access_token, create_refresh_token, verify_token
from modules.auth.schema import LoginRequest, RefreshRequest, Token
from modules.user.repository import UserRepository

router = SmartAPIRouter(prefix="/auth", tags=["Auth"])


@router.post("login", response_model=Token)
@public
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    repo = UserRepository(db)
    user = await repo.get_by_email(payload.email)
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    claims = {"sub": str(user.id), "role": user.role}
    access_token = create_access_token(claims)
    refresh_token = create_refresh_token(claims)
    return Token(access_token=access_token, refresh_token=refresh_token)


@router.post("refresh", response_model=Token)
async def refresh(payload: RefreshRequest):
    try:
        decoded = verify_token(payload.refresh_token)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))

    if decoded.get("type") != "refresh":
        raise HTTPException(status_code=400, detail="Invalid refresh token")

    claims = {"sub": decoded["sub"], "role": decoded["role"]}
    access_token = create_access_token(claims)
    refresh_token = create_refresh_token(claims)
    return Token(access_token=access_token, refresh_token=refresh_token)
