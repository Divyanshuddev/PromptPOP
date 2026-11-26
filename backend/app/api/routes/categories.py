from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.prompt import Category, Prompt, PromptTag, PromptVisibility, Tag
from app.schemas.prompt import CategoryResponse, TagResponse

router = APIRouter(tags=["Taxonomy"])


@router.get("/categories", response_model=List[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    cats = db.scalars(select(Category).order_by(Category.name.asc())).all()
    counts = dict(
        db.execute(
            select(Prompt.category_id, func.count(Prompt.id))
            .where(Prompt.visibility == PromptVisibility.PUBLIC, Prompt.category_id.is_not(None))
            .group_by(Prompt.category_id)
        ).all()
    )
    return [
        CategoryResponse(
            id=c.id,
            name=c.name,
            slug=c.slug,
            description=c.description,
            color=c.color,
            icon=c.icon,
            prompt_count=counts.get(c.id, 0),
        )
        for c in cats
    ]


@router.get("/tags", response_model=List[TagResponse])
def list_popular_tags(
    limit: int = Query(default=24, ge=1, le=60),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        select(Tag, func.count(PromptTag.id).label("cnt"))
        .join(PromptTag, PromptTag.tag_id == Tag.id)
        .join(Prompt, Prompt.id == PromptTag.prompt_id)
        .where(Prompt.visibility == PromptVisibility.PUBLIC)
        .group_by(Tag.id)
        .order_by(func.count(PromptTag.id).desc(), Tag.name.asc())
        .limit(limit)
    ).all()
    return [TagResponse(id=tag.id, name=tag.name, prompt_count=cnt) for tag, cnt in rows]
