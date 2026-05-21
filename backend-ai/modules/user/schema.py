# app/modules/users/schemas.py
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from modules.user.model import RoleEnum


class UserBase(BaseModel):
    fullname: str = Field(min_length=1, max_length=511)
    username: Optional[str] = Field(default=None, min_length=3, max_length=50)
    email: EmailStr
    role: RoleEnum = RoleEnum.user


class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=128)


class UserUpdate(BaseModel):
    fullname: Optional[str] = Field(default=None, min_length=1, max_length=511)
    username: Optional[str] = Field(default=None, min_length=3, max_length=50)
    email: Optional[EmailStr] = None
    role: Optional[RoleEnum] = None
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    fullname: str
    username: Optional[str]
    email: EmailStr
    role: RoleEnum

    class Config:
        from_attributes = True  # SQLAlchemy -> Pydantic v2
