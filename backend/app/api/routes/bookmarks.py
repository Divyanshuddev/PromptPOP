import math
from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.prompt import Prompt, PromptTag
from app.models.social import Bookmark
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.prompt import PromptResponse
from app.services.permission_service import accessible_prompt_filter
from app.services.serializers import serialize_prompts

router = APIRouter(prefix="/bookmarks", tags=["Bookmarks"])


@router.get("", response_model=PaginatedResponse[PromptResponse])
def list_bookmarks(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    access_filter = accessible_prompt_filter(db, current_user.id)
    base_where = and_(Bookmark.user_id == current_user.id, access_filter)

    total = db.scalar(
        select(func.count(Bookmark.id)).join(Prompt, Prompt.id == Bookmark.prompt_id).where(base_where)
    ) or 0

    prompts = db.scalars(
        select(Prompt)
        .join(Bookmark, Bookmark.prompt_id == Prompt.id)
        .options(
            selectinload(Prompt.owner),
            selectinload(Prompt.category),
            selectinload(Prompt.tag_links).selectinload(PromptTag.tag),
            selectinload(Prompt.remixed_from).selectinload(Prompt.owner),
        )
        .where(base_where)
        .order_by(Bookmark.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return PaginatedResponse(
        items=serialize_prompts(db, prompts, current_user.id),
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)),
    )
