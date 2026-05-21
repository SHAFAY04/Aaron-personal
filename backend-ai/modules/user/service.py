# app/modules/users/service.py
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from core.security import get_password_hash
from modules.user.model import User, RoleEnum
from modules.user.repository import UserRepository


class UserService:
    def __init__(self, db: AsyncSession):
        self.repo = UserRepository(db)
        self.db = db

    async def create_user(
        self,
        fullname: str,
        email: str,
        password: str,
        username: str | None = None,
        role: RoleEnum = RoleEnum.user,
    ) -> User:
        if username and await self.repo.get_by_username(username):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Username already taken"
            )
        if await self.repo.get_by_email(email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Email already in use"
            )

        user = User(
            fullname=fullname,
            username=username,
            email=email,
            password_hash=get_password_hash(password),
            role=role,
        )
        await self.repo.create(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update_user(self, user_id: int, values: dict) -> User:
        if "password" in values and values["password"]:
            values["password_hash"] = get_password_hash(values.pop("password"))

        if "email" in values and values["email"]:
            existing = await self.repo.get_by_email(values["email"])
            if existing and str(existing.id) != str(user_id):
                raise HTTPException(
                    status_code=400, detail="Email already in use")

        updated = await self.repo.update(user_id, values)
        if not updated:
            raise HTTPException(status_code=404, detail="User not found")
        await self.db.commit()
        return updated

    async def delete_user(self, user_id: int) -> None:
        ok = await self.repo.delete(user_id)
        await self.db.commit()
        if not ok:
            raise HTTPException(status_code=404, detail="User not found")
