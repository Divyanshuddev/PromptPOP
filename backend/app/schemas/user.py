from datetime import datetime
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
import re


class UserRegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=32)
    full_name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    profile_image: Optional[str] = None

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not re.match(r"^[a-z0-9_.-]+$", cleaned):
            raise ValueError("Username may only contain letters, numbers, underscores, dots, and hyphens")
        return cleaned


class UserLoginRequest(BaseModel):
    email_or_username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)


class RefreshTokenRequest(BaseModel):
    refresh_token: Optional[str] = None


class UserUpdateRequest(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=32)
    full_name: Optional[str] = Field(None, min_length=1, max_length=120)
    bio: Optional[str] = Field(None, max_length=500)
    profile_image: Optional[str] = None
    notify_on_bookmark: Optional[bool] = None
    notify_on_like: Optional[bool] = None

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip().lower()
        if not re.match(r"^[a-z0-9_.-]+$", cleaned):
            raise ValueError("Username may only contain letters, numbers, underscores, dots, and hyphens")
        return cleaned


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    username: str
    full_name: str
    profile_image: Optional[str] = None
    bio: Optional[str] = None
    created_at: datetime
    connections_count: int = 0
    public_prompts_count: int = 0
    connection_status: Optional[str] = None  # NONE, PENDING_SENT, PENDING_RECEIVED, ACCEPTED
    connection_request_id: Optional[uuid.UUID] = None


class UserPrivate(UserPublic):
    email: EmailStr
    notify_on_bookmark: bool = True
    notify_on_like: bool = True
    updated_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserPrivate
