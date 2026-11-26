import enum
import uuid
from typing import List, Optional
from sqlalchemy import Enum, ForeignKey, Index, Integer, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
from app.models.base import TimestampUUIDMixin


class PromptVisibility(str, enum.Enum):
    PRIVATE = "PRIVATE"
    CONNECTIONS = "CONNECTIONS"
    PUBLIC = "PUBLIC"


class Category(TimestampUUIDMixin, Base):
    __tablename__ = "categories"

    name: Mapped[str] = mapped_column(String(80), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    color: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    icon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    prompts: Mapped[List["Prompt"]] = relationship("Prompt", back_populates="category")


class Tag(TimestampUUIDMixin, Base):
    __tablename__ = "tags"

    name: Mapped[str] = mapped_column(String(50), unique=True, index=True, nullable=False)

    prompt_links: Mapped[List["PromptTag"]] = relationship(
        "PromptTag", back_populates="tag", cascade="all, delete-orphan"
    )


class PromptTag(TimestampUUIDMixin, Base):
    __tablename__ = "prompt_tags"
    __table_args__ = (UniqueConstraint("prompt_id", "tag_id", name="uq_prompt_tags_prompt_tag"),)

    prompt_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="CASCADE"), index=True, nullable=False
    )
    tag_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("tags.id", ondelete="CASCADE"), index=True, nullable=False
    )

    prompt: Mapped["Prompt"] = relationship("Prompt", back_populates="tag_links")
    tag: Mapped["Tag"] = relationship("Tag", back_populates="prompt_links")


class Prompt(TimestampUUIDMixin, Base):
    __tablename__ = "prompts"
    __table_args__ = (
        Index("ix_prompts_visibility_created", "visibility", "created_at"),
        Index("ix_prompts_owner_visibility", "owner_id", "visibility"),
        Index("ix_prompts_visibility_likes", "visibility", "like_count"),
        Index("ix_prompts_category_visibility", "category_id", "visibility"),
        Index("ix_prompts_tool_visibility", "ai_tool", "visibility"),
    )

    title: Mapped[str] = mapped_column(String(180), index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    category_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), index=True, nullable=True
    )
    ai_tool: Mapped[str] = mapped_column(String(60), index=True, nullable=False)
    visibility: Mapped[PromptVisibility] = mapped_column(
        Enum(PromptVisibility, name="prompt_visibility"),
        default=PromptVisibility.PRIVATE,
        index=True,
        nullable=False,
    )
    owner_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    remixed_from_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="SET NULL"), index=True, nullable=True
    )

    like_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    copy_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    bookmark_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    remix_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    owner: Mapped["User"] = relationship("User", back_populates="prompts")
    category: Mapped[Optional["Category"]] = relationship("Category", back_populates="prompts")
    remixed_from: Mapped[Optional["Prompt"]] = relationship("Prompt", remote_side="Prompt.id")
    tag_links: Mapped[List["PromptTag"]] = relationship(
        "PromptTag", back_populates="prompt", cascade="all, delete-orphan"
    )
    versions: Mapped[List["PromptVersion"]] = relationship(
        "PromptVersion", back_populates="prompt", cascade="all, delete-orphan", order_by="PromptVersion.version_number.desc()"
    )
    likes: Mapped[List["Like"]] = relationship("Like", back_populates="prompt", cascade="all, delete-orphan")
    bookmarks: Mapped[List["Bookmark"]] = relationship("Bookmark", back_populates="prompt", cascade="all, delete-orphan")
    copies: Mapped[List["PromptCopy"]] = relationship("PromptCopy", back_populates="prompt", cascade="all, delete-orphan")
    collection_links: Mapped[List["CollectionPrompt"]] = relationship(
        "CollectionPrompt", back_populates="prompt", cascade="all, delete-orphan"
    )


class PromptVersion(TimestampUUIDMixin, Base):
    __tablename__ = "prompt_versions"
    __table_args__ = (UniqueConstraint("prompt_id", "version_number", name="uq_prompt_versions_prompt_ver"),)

    prompt_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("prompts.id", ondelete="CASCADE"), index=True, nullable=False
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    prompt: Mapped["Prompt"] = relationship("Prompt", back_populates="versions")
