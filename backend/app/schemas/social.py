from datetime import datetime
from typing import List, Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field
from app.models.social import CollectionVisibility, ConnectionStatus
from app.schemas.prompt import CategoryResponse, PromptOwnerSummary, PromptResponse, TagResponse
from app.schemas.user import UserPublic


class ConnectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    requester_id: uuid.UUID
    addressee_id: uuid.UUID
    status: ConnectionStatus
    other_user: UserPublic
    created_at: datetime
    updated_at: datetime


class ConnectionRequestsListResponse(BaseModel):
    incoming: List[ConnectionResponse]
    outgoing: List[ConnectionResponse]


class CollectionCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = Field(None, max_length=600)
    visibility: CollectionVisibility = CollectionVisibility.PRIVATE
    cover_color: Optional[str] = Field("#8B5CF6", max_length=30)


class CollectionUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=120)
    description: Optional[str] = Field(None, max_length=600)
    visibility: Optional[CollectionVisibility] = None
    cover_color: Optional[str] = Field(None, max_length=30)


class CollectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: Optional[str] = None
    visibility: CollectionVisibility
    cover_color: Optional[str] = None
    owner_id: uuid.UUID
    owner: PromptOwnerSummary
    prompt_count: int = 0
    is_owner: bool = False
    created_at: datetime
    updated_at: datetime


class CollectionDetailResponse(CollectionResponse):
    prompts: List[PromptResponse] = Field(default_factory=list)


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool
    entity_id: Optional[uuid.UUID] = None
    actor: Optional[PromptOwnerSummary] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    unread_count: int
    total: int


class DashboardStats(BaseModel):
    total_saved_prompts: int
    public_prompts: int
    private_prompts: int
    connections_prompts: int
    connections_count: int
    bookmarks_count: int
    collections_count: int
    unread_notifications: int


class DashboardResponse(BaseModel):
    stats: DashboardStats
    recent_prompts: List[PromptResponse]
    recent_bookmarks: List[PromptResponse]
    trending_prompts: List[PromptResponse]


class GlobalSearchResponse(BaseModel):
    prompts: List[PromptResponse]
    users: List[UserPublic]
    categories: List[CategoryResponse]
    tags: List[TagResponse]
