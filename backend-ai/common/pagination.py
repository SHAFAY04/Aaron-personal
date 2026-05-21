# app/common/pagination.py
from pydantic import BaseModel, Field
from typing import Generic, TypeVar, List, Optional

T = TypeVar("T")


class PageParams(BaseModel):
    page: int = Field(default=1, ge=1)
    size: int = Field(default=20, ge=1, le=100)


class Page(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    size: int


def to_offset_limit(params: PageParams) -> tuple[int, int]:
    offset = (params.page - 1) * params.size
    limit = params.size
    return offset, limit
