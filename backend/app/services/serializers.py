from typing import Iterable, List, Optional, Set
import uuid
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session

from app.models.prompt import Category, Prompt, PromptVisibility
from app.models.social import Bookmark, Connection, ConnectionStatus, Like, Notification
from app.models.user import User
from app.schemas.prompt import (
    CategoryResponse,
    PromptDetailResponse,
    PromptOwnerSummary,
    PromptRemixedFromSummary,
    PromptResponse,
    PromptVersionResponse,
)
from app.schemas.user import UserPrivate, UserPublic


def resolve_user(db: Session, user_identifier: str) -> Optional[User]:
    """Lookup user by UUID or lowercase username."""
    try:
        uid = uuid.UUID(user_identifier)
        user = db.get(User, uid)
        if user:
            return user
    except ValueError:
        pass
    return db.scalar(select(User).where(User.username == user_identifier.strip().lower()))


def get_connection_state(
    db: Session, viewer_id: Optional[uuid.UUID], target_user_id: uuid.UUID
) -> tuple[Optional[str], Optional[uuid.UUID]]:
    if not viewer_id or viewer_id == target_user_id:
        return None, None
    conn = db.scalar(
        select(Connection)
        .where(
            Connection.status.in_([ConnectionStatus.PENDING, ConnectionStatus.ACCEPTED]),
            or_(
                and_(Connection.requester_id == viewer_id, Connection.addressee_id == target_user_id),
                and_(Connection.requester_id == target_user_id, Connection.addressee_id == viewer_id),
            ),
        )
        .order_by(Connection.created_at.desc())
    )
    if not conn:
        return "NONE", None
    if conn.status == ConnectionStatus.ACCEPTED:
        return "ACCEPTED", conn.id
    if conn.requester_id == viewer_id:
        return "PENDING_SENT", conn.id
    return "PENDING_RECEIVED", conn.id


def serialize_user_public(db: Session, user: User, viewer_id: Optional[uuid.UUID] = None) -> UserPublic:
    connections_count = db.scalar(
        select(func.count(Connection.id)).where(
            Connection.status == ConnectionStatus.ACCEPTED,
            or_(Connection.requester_id == user.id, Connection.addressee_id == user.id),
        )
    ) or 0
    public_prompts_count = db.scalar(
        select(func.count(Prompt.id)).where(
            Prompt.owner_id == user.id,
            Prompt.visibility == PromptVisibility.PUBLIC,
        )
    ) or 0
    conn_status, conn_id = get_connection_state(db, viewer_id, user.id)
    return UserPublic(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        profile_image=user.profile_image,
        bio=user.bio,
        created_at=user.created_at,
        connections_count=connections_count,
        public_prompts_count=public_prompts_count,
        connection_status=conn_status,
        connection_request_id=conn_id,
    )


def serialize_user_private(db: Session, user: User) -> UserPrivate:
    pub = serialize_user_public(db, user, viewer_id=user.id)
    return UserPrivate(
        **pub.model_dump(),
        email=user.email,
        notify_on_bookmark=user.notify_on_bookmark,
        notify_on_like=user.notify_on_like,
        updated_at=user.updated_at,
    )


def serialize_prompts(
    db: Session, prompts: Iterable[Prompt], viewer_id: Optional[uuid.UUID]
) -> List[PromptResponse]:
    prompt_list = list(prompts)
    if not prompt_list:
        return []

    prompt_ids = [p.id for p in prompt_list]
    liked_ids: Set[uuid.UUID] = set()
    bookmarked_ids: Set[uuid.UUID] = set()
    if viewer_id:
        liked_ids = set(
            db.scalars(
                select(Like.prompt_id).where(Like.user_id == viewer_id, Like.prompt_id.in_(prompt_ids))
            ).all()
        )
        bookmarked_ids = set(
            db.scalars(
                select(Bookmark.prompt_id).where(Bookmark.user_id == viewer_id, Bookmark.prompt_id.in_(prompt_ids))
            ).all()
        )

    results: List[PromptResponse] = []
    for p in prompt_list:
        cat_resp = None
        if p.category:
            cat_resp = CategoryResponse(
                id=p.category.id,
                name=p.category.name,
                slug=p.category.slug,
                description=p.category.description,
                color=p.category.color,
                icon=p.category.icon,
            )
        remixed_summary = None
        if p.remixed_from:
            remixed_summary = PromptRemixedFromSummary(
                id=p.remixed_from.id,
                title=p.remixed_from.title,
                owner_username=p.remixed_from.owner.username if p.remixed_from.owner else None,
            )
        results.append(
            PromptResponse(
                id=p.id,
                title=p.title,
                description=p.description,
                content=p.content,
                category=cat_resp,
                ai_tool=p.ai_tool,
                visibility=p.visibility,
                owner_id=p.owner_id,
                owner=PromptOwnerSummary.model_validate(p.owner),
                tags=[link.tag.name for link in p.tag_links if link.tag],
                remixed_from_id=p.remixed_from_id,
                remixed_from=remixed_summary,
                like_count=p.like_count,
                copy_count=p.copy_count,
                bookmark_count=p.bookmark_count,
                remix_count=p.remix_count,
                is_liked=p.id in liked_ids,
                is_bookmarked=p.id in bookmarked_ids,
                is_owner=viewer_id == p.owner_id if viewer_id else False,
                created_at=p.created_at,
                updated_at=p.updated_at,
            )
        )
    return results


def serialize_prompt_detail(
    db: Session, prompt: Prompt, viewer_id: Optional[uuid.UUID]
) -> PromptDetailResponse:
    base = serialize_prompts(db, [prompt], viewer_id)[0]
    versions = [PromptVersionResponse.model_validate(v) for v in prompt.versions]
    return PromptDetailResponse(**base.model_dump(), versions=versions)


def create_notification(
    db: Session,
    user_id: uuid.UUID,
    actor_id: Optional[uuid.UUID],
    notif_type: str,
    title: str,
    message: str,
    link: Optional[str] = None,
    entity_id: Optional[uuid.UUID] = None,
) -> Optional[Notification]:
    if actor_id and actor_id == user_id:
        return None
    notif = Notification(
        user_id=user_id,
        actor_id=actor_id,
        type=notif_type,
        title=title,
        message=message,
        link=link,
        entity_id=entity_id,
    )
    db.add(notif)
    return notif
