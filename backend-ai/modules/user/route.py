from fastapi import Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from common.dependency import get_db
from common.pagination import Page, PageParams, to_offset_limit
from common.public import public
from common.smart_router import SmartAPIRouter
from modules.user.schema import UserCreate, UserUpdate, UserOut
from modules.user.service import UserService
from modules.user.repository import UserRepository

router = SmartAPIRouter(prefix="/user", tags=["User"])


@router.get("list-users", response_model=Page[UserOut])
async def list_users(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    repo = UserRepository(db)
    offset, limit = to_offset_limit(PageParams(page=page, size=size))
    items, total = await repo.list_paginated(offset, limit)
    return Page[UserOut](items=items, total=total, page=page, size=size)


@router.get("get-user/{user_id}", response_model=UserOut)
async def get_user(user_id: int, db: AsyncSession = Depends(get_db)):
    repo = UserRepository(db)
    user = await repo.get_by_id(user_id)
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("create-user", response_model=UserOut, status_code=201)
@public
async def create_user(payload: UserCreate, db: AsyncSession = Depends(get_db)):
    service = UserService(db)
    user = await service.create_user(
        fullname=payload.fullname,
        username=payload.username,
        email=payload.email,
        password=payload.password,
        role=payload.role,
    )
    return user


@router.patch("update-user/{user_id}", response_model=UserOut)
async def update_user(user_id: int, payload: UserUpdate, db: AsyncSession = Depends(get_db)):
    service = UserService(db)
    values = payload.model_dump(exclude_unset=True)
    user = await service.update_user(user_id, values)
    return user


@router.delete("delete-user/{user_id}", status_code=204)
async def delete_user(user_id: int, db: AsyncSession = Depends(get_db)):
    service = UserService(db)
    await service.delete_user(user_id)
    return None
