import math
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.models.prompt import Prompt, PromptTag, PromptVisibility
from app.models.user import User
from app.core.database import get_db
from app.schemas.common import PaginatedResponse
from app.schemas.prompt import PromptResponse
from app.schemas.user import UserPrivate, UserPublic, UserUpdateRequest
from app.services.permission_service import are_users_connected
from app.services.serializers import (
    resolve_user,
    serialize_prompts,
    serialize_user_private,
    serialize_user_public,
)

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=PaginatedResponse[UserPublic])
def list_users(
    q: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    stmt = select(User)
    if q and q.strip():
        term = f"%{q.strip()}%"
        stmt = stmt.where(or_(User.username.ilike(term), User.full_name.ilike(term), User.bio.ilike(term)))

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    users = db.scalars(
        stmt.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()

    viewer_id = current_user.id if current_user else None
    items = [serialize_user_public(db, u, viewer_id=viewer_id) for u in users]
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)),
    )


@router.patch("/me", response_model=UserPrivate)
def update_my_profile(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.username and payload.username != current_user.username:
        taken = db.scalar(select(User).where(User.username == payload.username, User.id != current_user.id))
        if taken:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username is already taken")
        current_user.username = payload.username

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.bio is not None:
        current_user.bio = payload.bio.strip()
    if payload.profile_image is not None:
        current_user.profile_image = payload.profile_image.strip() or None
    if payload.notify_on_bookmark is not None:
        current_user.notify_on_bookmark = payload.notify_on_bookmark
    if payload.notify_on_like is not None:
        current_user.notify_on_like = payload.notify_on_like

    db.commit()
    db.refresh(current_user)
    return serialize_user_private(db, current_user)


@router.get("/{user_id}", response_model=UserPublic)
def get_user_profile(
    user_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    user = resolve_user(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    viewer_id = current_user.id if current_user else None
    return serialize_user_public(db, user, viewer_id=viewer_id)


@router.get("/{user_id}/prompts", response_model=PaginatedResponse[PromptResponse])
def get_user_prompts(
    user_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    target = resolve_user(db, user_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    viewer_id = current_user.id if current_user else None
    allowed_visibilities = [PromptVisibility.PUBLIC]
    if viewer_id == target.id:
        allowed_visibilities = [PromptVisibility.PUBLIC, PromptVisibility.CONNECTIONS, PromptVisibility.PRIVATE]
    elif viewer_id and are_users_connected(db, viewer_id, target.id):
        allowed_visibilities = [PromptVisibility.PUBLIC, PromptVisibility.CONNECTIONS]

    stmt = (
        select(Prompt)
        .options(
            selectinload(Prompt.owner),
            selectinload(Prompt.category),
            selectinload(Prompt.tag_links).selectinload(PromptTag.tag),
            selectinload(Prompt.remixed_from).selectinload(Prompt.owner),
        )
        .where(and_(Prompt.owner_id == target.id, Prompt.visibility.in_(allowed_visibilities)))
    )

    total = db.scalar(select(func.count(Prompt.id)).where(and_(Prompt.owner_id == target.id, Prompt.visibility.in_(allowed_visibilities)))) or 0
    prompts = db.scalars(
        stmt.order_by(Prompt.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()

    return PaginatedResponse(
        items=serialize_prompts(db, prompts, viewer_id),
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)),
    )
