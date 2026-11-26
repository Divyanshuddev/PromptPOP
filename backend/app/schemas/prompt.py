from datetime import datetime
from typing import List, Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.models.prompt import PromptVisibility


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    description: Optional[str] = None
    color: Optional[str] = None
    icon: Optional[str] = None
    prompt_count: int = 0


class TagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    prompt_count: int = 0


class PromptOwnerSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    username: str
    full_name: str
    profile_image: Optional[str] = None


class PromptRemixedFromSummary(BaseModel):
    id: uuid.UUID
    title: str
    owner_username: Optional[str] = None


class PromptVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    version_number: int
    title: str
    description: str
    content: str
    created_at: datetime


class PromptCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=180)
    description: str = Field(..., min_length=4, max_length=1000)
    content: str = Field(..., min_length=5, max_length=20000)
    category_id: Optional[uuid.UUID] = None
    category_slug: Optional[str] = None
    ai_tool: str = Field(..., min_length=1, max_length=60)
    visibility: PromptVisibility = PromptVisibility.PRIVATE
    tags: List[str] = Field(default_factory=list, max_length=12)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, tags: List[str]) -> List[str]:
        seen = set()
        cleaned = []
        for t in tags:
            tag = t.strip().lower().lstrip("#")
            if tag and len(tag) <= 40 and tag not in seen:
                seen.add(tag)
                cleaned.append(tag)
        return cleaned


class PromptUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=180)
    description: Optional[str] = Field(None, min_length=4, max_length=1000)
    content: Optional[str] = Field(None, min_length=5, max_length=20000)
    category_id: Optional[uuid.UUID] = None
    category_slug: Optional[str] = None
    ai_tool: Optional[str] = Field(None, min_length=1, max_length=60)
    visibility: Optional[PromptVisibility] = None
    tags: Optional[List[str]] = Field(None, max_length=12)

    @field_validator("tags")
    @classmethod
    def clean_tags(cls, tags: Optional[List[str]]) -> Optional[List[str]]:
        if tags is None:
            return None
        seen = set()
        cleaned = []
        for t in tags:
            tag = t.strip().lower().lstrip("#")
            if tag and len(tag) <= 40 and tag not in seen:
                seen.add(tag)
                cleaned.append(tag)
        return cleaned


class PromptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str
    content: str
    category: Optional[CategoryResponse] = None
    ai_tool: str
    visibility: PromptVisibility
    owner_id: uuid.UUID
    owner: PromptOwnerSummary
    tags: List[str] = Field(default_factory=list)
    remixed_from_id: Optional[uuid.UUID] = None
    remixed_from: Optional[PromptRemixedFromSummary] = None
    like_count: int = 0
    copy_count: int = 0
    bookmark_count: int = 0
    remix_count: int = 0
    is_liked: bool = False
    is_bookmarked: bool = False
    is_owner: bool = False
    created_at: datetime
    updated_at: datetime


class PromptDetailResponse(PromptResponse):
    versions: List[PromptVersionResponse] = Field(default_factory=list)


class PromptCopyResponse(BaseModel):
    id: uuid.UUID
    content: str
    copy_count: int
