import math
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.core.database import get_db
from app.models.prompt import Category, Prompt, PromptTag, PromptVersion, PromptVisibility, Tag
from app.models.social import Bookmark, Like, PromptCopy
from app.models.user import User
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.prompt import (
    PromptCopyResponse,
    PromptCreateRequest,
    PromptDetailResponse,
    PromptResponse,
    PromptUpdateRequest,
)
from app.services.permission_service import (
    accessible_prompt_filter,
    can_view_prompt,
    get_accepted_connection_ids,
)
from app.services.serializers import create_notification, serialize_prompt_detail, serialize_prompts

router = APIRouter(prefix="/prompts", tags=["Prompts"])


def _prompt_load_options():
    return [
        selectinload(Prompt.owner),
        selectinload(Prompt.category),
        selectinload(Prompt.tag_links).selectinload(PromptTag.tag),
        selectinload(Prompt.remixed_from).selectinload(Prompt.owner),
    ]


def _get_prompt_or_404(db: Session, prompt_id: uuid.UUID, with_versions: bool = False) -> Prompt:
    opts = _prompt_load_options()
    if with_versions:
        opts.append(selectinload(Prompt.versions))
    prompt = db.scalar(select(Prompt).options(*opts).where(Prompt.id == prompt_id))
    if not prompt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
    return prompt


def _resolve_category_id(db: Session, category_id: Optional[uuid.UUID], category_slug: Optional[str]) -> Optional[uuid.UUID]:
    if category_id:
        cat = db.get(Category, category_id)
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        return cat.id
    if category_slug:
        cat = db.scalar(select(Category).where(Category.slug == category_slug.strip().lower()))
        if not cat:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
        return cat.id
    return None


def _sync_prompt_tags(db: Session, prompt: Prompt, tag_names: List[str]) -> None:
    db.query(PromptTag).filter(PromptTag.prompt_id == prompt.id).delete()
    db.flush()
    for name in tag_names:
        tag = db.scalar(select(Tag).where(Tag.name == name))
        if not tag:
            tag = Tag(name=name)
            db.add(tag)
            db.flush()
        db.add(PromptTag(prompt_id=prompt.id, tag_id=tag.id))


@router.post("", response_model=PromptDetailResponse, status_code=status.HTTP_201_CREATED)
def create_prompt(
    payload: PromptCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category_id = _resolve_category_id(db, payload.category_id, payload.category_slug)
    prompt = Prompt(
        title=payload.title.strip(),
        description=payload.description.strip(),
        content=payload.content,
        category_id=category_id,
        ai_tool=payload.ai_tool.strip(),
        visibility=payload.visibility,
        owner_id=current_user.id,
    )
    db.add(prompt)
    db.flush()

    db.add(
        PromptVersion(
            prompt_id=prompt.id,
            version_number=1,
            title=prompt.title,
            description=prompt.description,
            content=prompt.content,
        )
    )
    _sync_prompt_tags(db, prompt, payload.tags)
    db.commit()

    fresh = _get_prompt_or_404(db, prompt.id, with_versions=True)
    return serialize_prompt_detail(db, fresh, current_user.id)


@router.get("", response_model=PaginatedResponse[PromptResponse])
def list_prompts(
    scope: str = Query(default="discover", pattern="^(discover|mine|connections|all)$"),
    q: Optional[str] = Query(default=None, max_length=120),
    category: Optional[str] = Query(default=None, max_length=80),
    ai_tool: Optional[str] = Query(default=None, max_length=60),
    tag: Optional[str] = Query(default=None, max_length=50),
    visibility: Optional[PromptVisibility] = Query(default=None),
    sort: str = Query(default="newest", pattern="^(newest|oldest|trending|most_liked|most_copied)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    viewer_id = current_user.id if current_user else None

    if scope in ("mine", "connections") and not viewer_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required for this scope")

    conditions = []
    if scope == "discover":
        conditions.append(Prompt.visibility == PromptVisibility.PUBLIC)
    elif scope == "mine":
        conditions.append(Prompt.owner_id == viewer_id)
        if visibility:
            conditions.append(Prompt.visibility == visibility)
    elif scope == "connections":
        conn_ids = list(get_accepted_connection_ids(db, viewer_id))
        if not conn_ids:
            return PaginatedResponse(items=[], total=0, page=page, page_size=page_size, total_pages=1)
        conditions.append(Prompt.owner_id.in_(conn_ids))
        conditions.append(Prompt.visibility.in_([PromptVisibility.CONNECTIONS, PromptVisibility.PUBLIC]))
        if visibility:
            if visibility == PromptVisibility.PRIVATE:
                return PaginatedResponse(items=[], total=0, page=page, page_size=page_size, total_pages=1)
            conditions.append(Prompt.visibility == visibility)
    else:  # all accessible
        conditions.append(accessible_prompt_filter(db, viewer_id))
        if visibility:
            conditions.append(Prompt.visibility == visibility)

    if q and q.strip():
        term = f"%{q.strip()}%"
        tag_subq = (
            select(PromptTag.prompt_id)
            .join(Tag, Tag.id == PromptTag.tag_id)
            .where(Tag.name.ilike(term))
        )
        conditions.append(
            or_(
                Prompt.title.ilike(term),
                Prompt.description.ilike(term),
                Prompt.content.ilike(term),
                Prompt.ai_tool.ilike(term),
                Prompt.id.in_(tag_subq),
            )
        )

    if category and category.strip():
        cat_clean = category.strip()
        try:
            cat_uuid = uuid.UUID(cat_clean)
            conditions.append(Prompt.category_id == cat_uuid)
        except ValueError:
            cat_id = db.scalar(select(Category.id).where(Category.slug == cat_clean.lower()))
            if not cat_id:
                return PaginatedResponse(items=[], total=0, page=page, page_size=page_size, total_pages=1)
            conditions.append(Prompt.category_id == cat_id)

    if ai_tool and ai_tool.strip():
        conditions.append(func.lower(Prompt.ai_tool) == ai_tool.strip().lower())

    if tag and tag.strip():
        clean_tag = tag.strip().lower().lstrip("#")
        tag_prompt_ids = (
            select(PromptTag.prompt_id)
            .join(Tag, Tag.id == PromptTag.tag_id)
            .where(Tag.name == clean_tag)
        )
        conditions.append(Prompt.id.in_(tag_prompt_ids))

    where_clause = and_(*conditions)
    total = db.scalar(select(func.count(Prompt.id)).where(where_clause)) or 0

    order_by = Prompt.created_at.desc()
    if sort == "oldest":
        order_by = Prompt.created_at.asc()
    elif sort == "most_liked":
        order_by = (Prompt.like_count.desc(), Prompt.created_at.desc())
    elif sort == "most_copied":
        order_by = (Prompt.copy_count.desc(), Prompt.created_at.desc())
    elif sort == "trending":
        order_by = ((Prompt.like_count * 2 + Prompt.copy_count + Prompt.remix_count * 3).desc(), Prompt.created_at.desc())

    stmt = select(Prompt).options(*_prompt_load_options()).where(where_clause)
    if isinstance(order_by, tuple):
        stmt = stmt.order_by(*order_by)
    else:
        stmt = stmt.order_by(order_by)

    prompts = db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).all()

    return PaginatedResponse(
        items=serialize_prompts(db, prompts, viewer_id),
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)),
    )


@router.get("/{prompt_id}", response_model=PromptDetailResponse)
def get_prompt(
    prompt_id: uuid.UUID,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    prompt = _get_prompt_or_404(db, prompt_id, with_versions=True)
    viewer_id = current_user.id if current_user else None
    if not can_view_prompt(db, prompt, viewer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to view this prompt")
    return serialize_prompt_detail(db, prompt, viewer_id)


@router.patch("/{prompt_id}", response_model=PromptDetailResponse)
def update_prompt(
    prompt_id: uuid.UUID,
    payload: PromptUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prompt = _get_prompt_or_404(db, prompt_id, with_versions=True)
    if prompt.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the prompt owner can edit this prompt")

    content_changed = False
    if payload.title is not None and payload.title.strip() != prompt.title:
        prompt.title = payload.title.strip()
        content_changed = True
    if payload.description is not None and payload.description.strip() != prompt.description:
        prompt.description = payload.description.strip()
        content_changed = True
    if payload.content is not None and payload.content != prompt.content:
        prompt.content = payload.content
        content_changed = True
    if payload.category_id is not None or payload.category_slug is not None:
        prompt.category_id = _resolve_category_id(db, payload.category_id, payload.category_slug)
    if payload.ai_tool is not None:
        prompt.ai_tool = payload.ai_tool.strip()
    if payload.visibility is not None:
        prompt.visibility = payload.visibility
    if payload.tags is not None:
        _sync_prompt_tags(db, prompt, payload.tags)

    if content_changed:
        max_ver = db.scalar(
            select(func.max(PromptVersion.version_number)).where(PromptVersion.prompt_id == prompt.id)
        ) or 0
        db.add(
            PromptVersion(
                prompt_id=prompt.id,
                version_number=max_ver + 1,
                title=prompt.title,
                description=prompt.description,
                content=prompt.content,
            )
        )

    db.commit()
    fresh = _get_prompt_or_404(db, prompt.id, with_versions=True)
    return serialize_prompt_detail(db, fresh, current_user.id)


@router.delete("/{prompt_id}", response_model=MessageResponse)
def delete_prompt(
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
    if prompt.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the prompt owner can delete this prompt")
    db.delete(prompt)
    db.commit()
    return MessageResponse(message="Prompt deleted successfully")


@router.post("/{prompt_id}/copy", response_model=PromptCopyResponse)
def copy_prompt(
    prompt_id: uuid.UUID,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
    viewer_id = current_user.id if current_user else None
    if not can_view_prompt(db, prompt, viewer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to copy this prompt")

    prompt.copy_count += 1
    db.add(PromptCopy(prompt_id=prompt.id, user_id=viewer_id))
    db.commit()
    db.refresh(prompt)
    return PromptCopyResponse(id=prompt.id, content=prompt.content, copy_count=prompt.copy_count)


@router.post("/{prompt_id}/remix", response_model=PromptDetailResponse, status_code=status.HTTP_201_CREATED)
def remix_prompt(
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    original = _get_prompt_or_404(db, prompt_id)
    if not can_view_prompt(db, original, current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to remix this prompt")

    is_own = original.owner_id == current_user.id
    remixed = Prompt(
        title=f"{original.title} ({'Copy' if is_own else 'Remix'})"[:180],
        description=original.description,
        content=original.content,
        category_id=original.category_id,
        ai_tool=original.ai_tool,
        visibility=PromptVisibility.PRIVATE,
        owner_id=current_user.id,
        remixed_from_id=None if is_own else original.id,
    )
    db.add(remixed)
    db.flush()

    db.add(
        PromptVersion(
            prompt_id=remixed.id,
            version_number=1,
            title=remixed.title,
            description=remixed.description,
            content=remixed.content,
        )
    )
    tag_names = [link.tag.name for link in original.tag_links if link.tag]
    _sync_prompt_tags(db, remixed, tag_names)

    if not is_own:
        original.remix_count += 1
        create_notification(
            db=db,
            user_id=original.owner_id,
            actor_id=current_user.id,
            notif_type="PROMPT_REMIXED",
            title="Prompt Remixed!",
            message=f"@{current_user.username} remixed your prompt \"{original.title}\"",
            link=f"/prompts/{remixed.id}",
            entity_id=original.id,
        )

    db.commit()
    fresh = _get_prompt_or_404(db, remixed.id, with_versions=True)
    return serialize_prompt_detail(db, fresh, current_user.id)


@router.post("/{prompt_id}/like", response_model=PromptResponse)
def like_prompt(
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prompt = _get_prompt_or_404(db, prompt_id)
    if not can_view_prompt(db, prompt, current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to like this prompt")

    existing = db.scalar(select(Like).where(Like.user_id == current_user.id, Like.prompt_id == prompt.id))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Prompt already liked")

    db.add(Like(user_id=current_user.id, prompt_id=prompt.id))
    prompt.like_count += 1

    if prompt.owner.notify_on_like:
        create_notification(
            db=db,
            user_id=prompt.owner_id,
            actor_id=current_user.id,
            notif_type="PROMPT_LIKED",
            title="New Like",
            message=f"@{current_user.username} liked your prompt \"{prompt.title}\"",
            link=f"/prompts/{prompt.id}",
            entity_id=prompt.id,
        )

    db.commit()
    fresh = _get_prompt_or_404(db, prompt.id)
    return serialize_prompts(db, [fresh], current_user.id)[0]


@router.delete("/{prompt_id}/like", response_model=PromptResponse)
def unlike_prompt(
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prompt = _get_prompt_or_404(db, prompt_id)
    existing = db.scalar(select(Like).where(Like.user_id == current_user.id, Like.prompt_id == prompt.id))
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Like not found")

    db.delete(existing)
    prompt.like_count = max(0, prompt.like_count - 1)
    db.commit()
    fresh = _get_prompt_or_404(db, prompt.id)
    return serialize_prompts(db, [fresh], current_user.id)[0]


@router.post("/{prompt_id}/bookmark", response_model=PromptResponse)
def bookmark_prompt(
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prompt = _get_prompt_or_404(db, prompt_id)
    if not can_view_prompt(db, prompt, current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to bookmark this prompt")

    existing = db.scalar(select(Bookmark).where(Bookmark.user_id == current_user.id, Bookmark.prompt_id == prompt.id))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Prompt already bookmarked")

    db.add(Bookmark(user_id=current_user.id, prompt_id=prompt.id))
    prompt.bookmark_count += 1

    if prompt.owner.notify_on_bookmark:
        create_notification(
            db=db,
            user_id=prompt.owner_id,
            actor_id=current_user.id,
            notif_type="PROMPT_BOOKMARKED",
            title="Prompt Bookmarked",
            message=f"@{current_user.username} bookmarked your prompt \"{prompt.title}\"",
            link=f"/prompts/{prompt.id}",
            entity_id=prompt.id,
        )

    db.commit()
    fresh = _get_prompt_or_404(db, prompt.id)
    return serialize_prompts(db, [fresh], current_user.id)[0]


@router.delete("/{prompt_id}/bookmark", response_model=PromptResponse)
def remove_bookmark(
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prompt = _get_prompt_or_404(db, prompt_id)
    existing = db.scalar(select(Bookmark).where(Bookmark.user_id == current_user.id, Bookmark.prompt_id == prompt.id))
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bookmark not found")

    db.delete(existing)
    prompt.bookmark_count = max(0, prompt.bookmark_count - 1)
    db.commit()
    fresh = _get_prompt_or_404(db, prompt.id)
    return serialize_prompts(db, [fresh], current_user.id)[0]
