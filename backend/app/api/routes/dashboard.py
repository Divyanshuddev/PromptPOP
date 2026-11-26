from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.core.database import get_db
from app.models.prompt import Category, Prompt, PromptTag, PromptVisibility, Tag
from app.models.social import Bookmark, Collection, Connection, ConnectionStatus, Notification
from app.models.user import User
from app.schemas.prompt import CategoryResponse, TagResponse
from app.schemas.social import DashboardResponse, DashboardStats, GlobalSearchResponse
from app.services.permission_service import accessible_prompt_filter
from app.services.serializers import serialize_prompts, serialize_user_public

router = APIRouter(tags=["Dashboard & Search"])


def _prompt_opts():
    return [
        selectinload(Prompt.owner),
        selectinload(Prompt.category),
        selectinload(Prompt.tag_links).selectinload(PromptTag.tag),
        selectinload(Prompt.remixed_from).selectinload(Prompt.owner),
    ]


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    total_saved = db.scalar(select(func.count(Prompt.id)).where(Prompt.owner_id == current_user.id)) or 0
    public_cnt = (
        db.scalar(
            select(func.count(Prompt.id)).where(
                Prompt.owner_id == current_user.id, Prompt.visibility == PromptVisibility.PUBLIC
            )
        )
        or 0
    )
    private_cnt = (
        db.scalar(
            select(func.count(Prompt.id)).where(
                Prompt.owner_id == current_user.id, Prompt.visibility == PromptVisibility.PRIVATE
            )
        )
        or 0
    )
    connections_prompt_cnt = (
        db.scalar(
            select(func.count(Prompt.id)).where(
                Prompt.owner_id == current_user.id, Prompt.visibility == PromptVisibility.CONNECTIONS
            )
        )
        or 0
    )
    connections_cnt = (
        db.scalar(
            select(func.count(Connection.id)).where(
                Connection.status == ConnectionStatus.ACCEPTED,
                or_(Connection.requester_id == current_user.id, Connection.addressee_id == current_user.id),
            )
        )
        or 0
    )
    bookmarks_cnt = (
        db.scalar(select(func.count(Bookmark.id)).where(Bookmark.user_id == current_user.id)) or 0
    )
    collections_cnt = (
        db.scalar(select(func.count(Collection.id)).where(Collection.owner_id == current_user.id)) or 0
    )
    unread_notifs = (
        db.scalar(
            select(func.count(Notification.id)).where(
                Notification.user_id == current_user.id, Notification.is_read.is_(False)
            )
        )
        or 0
    )

    recent_prompts = db.scalars(
        select(Prompt)
        .options(*_prompt_opts())
        .where(Prompt.owner_id == current_user.id)
        .order_by(Prompt.updated_at.desc())
        .limit(4)
    ).all()

    access_filter = accessible_prompt_filter(db, current_user.id)
    recent_bookmarks = db.scalars(
        select(Prompt)
        .join(Bookmark, Bookmark.prompt_id == Prompt.id)
        .options(*_prompt_opts())
        .where(and_(Bookmark.user_id == current_user.id, access_filter))
        .order_by(Bookmark.created_at.desc())
        .limit(4)
    ).all()

    trending_prompts = db.scalars(
        select(Prompt)
        .options(*_prompt_opts())
        .where(Prompt.visibility == PromptVisibility.PUBLIC)
        .order_by((Prompt.like_count * 2 + Prompt.copy_count + Prompt.remix_count * 3).desc())
        .limit(4)
    ).all()

    return DashboardResponse(
        stats=DashboardStats(
            total_saved_prompts=total_saved,
            public_prompts=public_cnt,
            private_prompts=private_cnt,
            connections_prompts=connections_prompt_cnt,
            connections_count=connections_cnt,
            bookmarks_count=bookmarks_cnt,
            collections_count=collections_cnt,
            unread_notifications=unread_notifs,
        ),
        recent_prompts=serialize_prompts(db, recent_prompts, current_user.id),
        recent_bookmarks=serialize_prompts(db, recent_bookmarks, current_user.id),
        trending_prompts=serialize_prompts(db, trending_prompts, current_user.id),
    )


@router.get("/search", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(..., min_length=1, max_length=120),
    category: Optional[str] = Query(default=None),
    ai_tool: Optional[str] = Query(default=None),
    sort: str = Query(default="newest", pattern="^(newest|popular)$"),
    limit: int = Query(default=10, ge=1, le=30),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    viewer_id = current_user.id if current_user else None
    term = f"%{q.strip()}%"

    tag_prompt_ids = (
        select(PromptTag.prompt_id)
        .join(Tag, Tag.id == PromptTag.tag_id)
        .where(Tag.name.ilike(term))
    )
    conditions = [
        accessible_prompt_filter(db, viewer_id),
        or_(
            Prompt.title.ilike(term),
            Prompt.description.ilike(term),
            Prompt.content.ilike(term),
            Prompt.ai_tool.ilike(term),
            Prompt.id.in_(tag_prompt_ids),
        ),
    ]
    if category:
        cat_id = db.scalar(select(Category.id).where(Category.slug == category.strip().lower()))
        if cat_id:
            conditions.append(Prompt.category_id == cat_id)
    if ai_tool:
        conditions.append(func.lower(Prompt.ai_tool) == ai_tool.strip().lower())

    order = (
        (Prompt.like_count * 2 + Prompt.copy_count).desc()
        if sort == "popular"
        else Prompt.created_at.desc()
    )
    prompts = db.scalars(
        select(Prompt).options(*_prompt_opts()).where(and_(*conditions)).order_by(order).limit(limit)
    ).all()

    users = db.scalars(
        select(User)
        .where(or_(User.username.ilike(term), User.full_name.ilike(term)))
        .limit(6)
    ).all()

    cats = db.scalars(
        select(Category).where(or_(Category.name.ilike(term), Category.description.ilike(term))).limit(6)
    ).all()

    tags = db.scalars(select(Tag).where(Tag.name.ilike(term)).limit(8)).all()

    return GlobalSearchResponse(
        prompts=serialize_prompts(db, prompts, viewer_id),
        users=[serialize_user_public(db, u, viewer_id=viewer_id) for u in users],
        categories=[CategoryResponse.model_validate(c) for c in cats],
        tags=[TagResponse(id=t.id, name=t.name) for t in tags],
    )
