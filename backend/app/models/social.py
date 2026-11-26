import enum
import uuid
from typing import List, Optional
from sqlalchemy import Boolean, Enum, ForeignKey, Index, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
from app.models.base import TimestampUUIDMixin


class ConnectionStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class CollectionVisibility(str, enum.Enum):
    PRIVATE = "PRIVATE"
    PUBLIC = "PUBLIC"


class Connection(TimestampUUIDMixin, Base):
    __tablename__ = "connections"
    __table_args__ = (
        Index("ix_connections_pair_status", "requester_id", "addressee_id", "status"),
    )

    requester_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    addressee_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    status: Mapped[ConnectionStatus] = mapped_column(
        Enum(ConnectionStatus, name="connection_status"),
        default=ConnectionStatus.PENDING,
        index=True,
        nullable=False,
    )

    requester: Mapped["User"] = relationship("User", foreign_keys=[requester_id])
    addressee: Mapped["User"] = relationship("User", foreign_keys=[addressee_id])


class Like(TimestampUUIDMixin, Base):
    __tablename__ = "likes"
    __table_args__ = (UniqueConstraint("user_id", "prompt_id", name="uq_likes_user_prompt"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    prompt_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="CASCADE"), index=True, nullable=False
    )

    user: Mapped["User"] = relationship("User")
    prompt: Mapped["Prompt"] = relationship("Prompt", back_populates="likes")


class Bookmark(TimestampUUIDMixin, Base):
    __tablename__ = "bookmarks"
    __table_args__ = (UniqueConstraint("user_id", "prompt_id", name="uq_bookmarks_user_prompt"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    prompt_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="CASCADE"), index=True, nullable=False
    )

    user: Mapped["User"] = relationship("User")
    prompt: Mapped["Prompt"] = relationship("Prompt", back_populates="bookmarks")


class PromptCopy(TimestampUUIDMixin, Base):
    __tablename__ = "prompt_copies"

    prompt_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="CASCADE"), index=True, nullable=False
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), index=True, nullable=True
    )

    prompt: Mapped["Prompt"] = relationship("Prompt", back_populates="copies")
    user: Mapped[Optional["User"]] = relationship("User")


class Collection(TimestampUUIDMixin, Base):
    __tablename__ = "collections"
    __table_args__ = (Index("ix_collections_owner_visibility", "owner_id", "visibility"),)

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    visibility: Mapped[CollectionVisibility] = mapped_column(
        Enum(CollectionVisibility, name="collection_visibility"),
        default=CollectionVisibility.PRIVATE,
        index=True,
        nullable=False,
    )
    cover_color: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    owner_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )

    owner: Mapped["User"] = relationship("User", back_populates="collections")
    prompt_links: Mapped[List["CollectionPrompt"]] = relationship(
        "CollectionPrompt", back_populates="collection", cascade="all, delete-orphan"
    )


class CollectionPrompt(TimestampUUIDMixin, Base):
    __tablename__ = "collection_prompts"
    __table_args__ = (UniqueConstraint("collection_id", "prompt_id", name="uq_collection_prompts_col_prompt"),)

    collection_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("collections.id", ondelete="CASCADE"), index=True, nullable=False
    )
    prompt_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="CASCADE"), index=True, nullable=False
    )
    added_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    collection: Mapped["Collection"] = relationship("Collection", back_populates="prompt_links")
    prompt: Mapped["Prompt"] = relationship("Prompt", back_populates="collection_links")


class Notification(TimestampUUIDMixin, Base):
    __tablename__ = "notifications"
    __table_args__ = (Index("ix_notifications_user_read_created", "user_id", "is_read", "created_at"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    actor_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    link: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    entity_id: Mapped[Optional[uuid.UUID]] = mapped_column(Uuid(as_uuid=True), nullable=True)

    user: Mapped["User"] = relationship("User", foreign_keys=[user_id], back_populates="notifications")
    actor: Mapped[Optional["User"]] = relationship("User", foreign_keys=[actor_id])
