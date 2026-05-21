from datetime import datetime
import uuid
from sqlalchemy import UUID, Integer, func
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql.sqltypes import DateTime
from core.db import Base


class BaseModel(Base):
    __abstract__ = True  # prevents table creation for this class

    # UUID PK
    # id: Mapped[uuid.UUID] = mapped_column(
    #     UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    # Auto-Int PK
    id: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
