import enum
from typing import List, Optional
from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
from app.models.base import TimestampUUIDMixin


class User(TimestampUUIDMixin, Base):
    __tablename__ = "users"

    username: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    profile_image: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    notify_on_bookmark: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notify_on_like: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    prompts: Mapped[List["Prompt"]] = relationship("Prompt", back_populates="owner", cascade="all, delete-orphan")
    collections: Mapped[List["Collection"]] = relationship(
        "Collection", back_populates="owner", cascade="all, delete-orphan"
    )
    notifications: Mapped[List["Notification"]] = relationship(
        "Notification",
        foreign_keys="Notification.user_id",
        back_populates="user",
        cascade="all, delete-orphan",
    )
