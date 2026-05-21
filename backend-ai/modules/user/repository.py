# app/modules/users/repository.py
from typing import Sequence, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update, delete
from modules.user.model import User


class UserRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, user_id) -> Optional[User]:
        res = await self.db.execute(select(User).where(User.id == user_id))
        return res.scalar_one_or_none()

    async def get_by_username(self, username: str) -> Optional[User]:
        res = await self.db.execute(select(User).where(User.username == username))
        return res.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[User]:
        res = await self.db.execute(select(User).where(User.email == email))
        return res.scalar_one_or_none()

    async def list_paginated(self, offset: int, limit: int) -> tuple[Sequence[User], int]:
        items_res = await self.db.execute(
            select(User).order_by(User.created_at.desc()
                                  ).offset(offset).limit(limit)
        )
        items = items_res.scalars().all()
        total_res = await self.db.execute(select(func.count()).select_from(User))
        total = total_res.scalar_one()
        return items, total

    async def create(self, user: User) -> User:
        self.db.add(user)
        await self.db.flush()  # get PK
        return user

    async def update(self, user_id, values: dict) -> Optional[User]:
        stmt = (
            update(User)
            .where(User.id == user_id)
            .values(**values)
            .returning(User)
        )
        res = await self.db.execute(stmt)
        updated = res.fetchone()
        return updated[0] if updated else None

    async def delete(self, user_id) -> bool:
        res = await self.db.execute(delete(User).where(User.id == user_id))
        return res.rowcount > 0
