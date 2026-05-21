# app/modules/users/models.py
from datetime import datetime
import enum
from sqlalchemy import Integer, String, Enum as SAEnum, func
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql.sqltypes import DateTime
from core.base_model import BaseModel
from core.db import Base


class RoleEnum(int, enum.Enum):
    admin = 10
    user = 20
    guest = 100


class User(BaseModel):
    __tablename__ = "users"

    fullname: Mapped[str] = mapped_column(
        String(511), nullable=False)
    username: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=True, index=True)
    email: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[RoleEnum] = mapped_column(
        Integer, nullable=False, default=RoleEnum.user
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(
        timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
