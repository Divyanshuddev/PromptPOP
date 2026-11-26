from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.core.database import get_db
from app.models.prompt import Prompt, PromptTag
from app.models.social import Collection, CollectionPrompt, CollectionVisibility
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.prompt import PromptOwnerSummary
from app.schemas.social import (
    CollectionCreateRequest,
    CollectionDetailResponse,
    CollectionResponse,
    CollectionUpdateRequest,
)
from app.services.permission_service import can_view_collection, can_view_prompt
from app.services.serializers import resolve_user, serialize_prompts

router = APIRouter(prefix="/collections", tags=["Collections"])


def _serialize_collection(db: Session, col: Collection, viewer_id: Optional[uuid.UUID]) -> CollectionResponse:
    # Count only prompts visible to viewer inside this collection
    links = db.scalars(
        select(CollectionPrompt)
        .options(selectinload(CollectionPrompt.prompt))
        .where(CollectionPrompt.collection_id == col.id)
    ).all()
    visible_count = sum(1 for link in links if link.prompt and can_view_prompt(db, link.prompt, viewer_id))

    return CollectionResponse(
        id=col.id,
        name=col.name,
        description=col.description,
        visibility=col.visibility,
        cover_color=col.cover_color,
        owner_id=col.owner_id,
        owner=PromptOwnerSummary.model_validate(col.owner),
        prompt_count=visible_count,
        is_owner=viewer_id == col.owner_id if viewer_id else False,
        created_at=col.created_at,
        updated_at=col.updated_at,
    )


@router.post("", response_model=CollectionDetailResponse, status_code=status.HTTP_201_CREATED)
def create_collection(
    payload: CollectionCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = Collection(
        name=payload.name.strip(),
        description=payload.description.strip() if payload.description else None,
        visibility=payload.visibility,
        cover_color=payload.cover_color or "#8B5CF6",
        owner_id=current_user.id,
    )
    db.add(col)
    db.commit()
    loaded = db.scalar(select(Collection).options(selectinload(Collection.owner)).where(Collection.id == col.id))
    base = _serialize_collection(db, loaded, current_user.id)
    return CollectionDetailResponse(**base.model_dump(), prompts=[])


@router.get("", response_model=List[CollectionResponse])
def list_collections(
    scope: str = Query(default="mine", pattern="^(mine|public|user)$"),
    user_id: Optional[str] = Query(default=None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    viewer_id = current_user.id if current_user else None

    stmt = select(Collection).options(selectinload(Collection.owner))
    if scope == "mine":
        if not viewer_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
        stmt = stmt.where(Collection.owner_id == viewer_id)
    elif scope == "public":
        stmt = stmt.where(Collection.visibility == CollectionVisibility.PUBLIC)
    elif scope == "user":
        if not user_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="user_id is required for user scope")
        target = resolve_user(db, user_id)
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        if viewer_id == target.id:
            stmt = stmt.where(Collection.owner_id == target.id)
        else:
            stmt = stmt.where(
                Collection.owner_id == target.id,
                Collection.visibility == CollectionVisibility.PUBLIC,
            )

    cols = db.scalars(stmt.order_by(Collection.updated_at.desc())).all()
    return [_serialize_collection(db, c, viewer_id) for c in cols]


@router.get("/{collection_id}", response_model=CollectionDetailResponse)
def get_collection(
    collection_id: uuid.UUID,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    col = db.scalar(select(Collection).options(selectinload(Collection.owner)).where(Collection.id == collection_id))
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found")

    viewer_id = current_user.id if current_user else None
    if not can_view_collection(db, col, viewer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to view this collection")

    links = db.scalars(
        select(CollectionPrompt)
        .options(
            selectinload(CollectionPrompt.prompt).selectinload(Prompt.owner),
            selectinload(CollectionPrompt.prompt).selectinload(Prompt.category),
            selectinload(CollectionPrompt.prompt).selectinload(Prompt.tag_links).selectinload(PromptTag.tag),
            selectinload(CollectionPrompt.prompt).selectinload(Prompt.remixed_from).selectinload(Prompt.owner),
        )
        .where(CollectionPrompt.collection_id == col.id)
        .order_by(CollectionPrompt.created_at.desc())
    ).all()

    visible_prompts = [l.prompt for l in links if l.prompt and can_view_prompt(db, l.prompt, viewer_id)]
    serialized_prompts = serialize_prompts(db, visible_prompts, viewer_id)
    base = _serialize_collection(db, col, viewer_id)
    return CollectionDetailResponse(**base.model_dump(), prompts=serialized_prompts)


@router.patch("/{collection_id}", response_model=CollectionDetailResponse)
def update_collection(
    collection_id: uuid.UUID,
    payload: CollectionUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = db.scalar(select(Collection).options(selectinload(Collection.owner)).where(Collection.id == collection_id))
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found")
    if col.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the collection owner can edit it")

    if payload.name is not None:
        col.name = payload.name.strip()
    if payload.description is not None:
        col.description = payload.description.strip() or None
    if payload.visibility is not None:
        col.visibility = payload.visibility
    if payload.cover_color is not None:
        col.cover_color = payload.cover_color

    db.commit()
    return get_collection(collection_id, current_user, db)


@router.delete("/{collection_id}", response_model=MessageResponse)
def delete_collection(
    collection_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = db.get(Collection, collection_id)
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found")
    if col.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the collection owner can delete it")
    db.delete(col)
    db.commit()
    return MessageResponse(message="Collection deleted")


@router.post("/{collection_id}/prompts/{prompt_id}", response_model=MessageResponse)
def add_prompt_to_collection(
    collection_id: uuid.UUID,
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = db.get(Collection, collection_id)
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found")
    if col.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the collection owner can add prompts")

    prompt = db.get(Prompt, prompt_id)
    if not prompt:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not found")
    if not can_view_prompt(db, prompt, current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this prompt")

    existing = db.scalar(
        select(CollectionPrompt).where(
            CollectionPrompt.collection_id == col.id,
            CollectionPrompt.prompt_id == prompt.id,
        )
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Prompt is already in this collection")

    db.add(CollectionPrompt(collection_id=col.id, prompt_id=prompt.id, added_by_id=current_user.id))
    db.commit()
    return MessageResponse(message="Prompt added to collection")


@router.delete("/{collection_id}/prompts/{prompt_id}", response_model=MessageResponse)
def remove_prompt_from_collection(
    collection_id: uuid.UUID,
    prompt_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col = db.get(Collection, collection_id)
    if not col:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Collection not found")
    if col.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the collection owner can remove prompts")

    link = db.scalar(
        select(CollectionPrompt).where(
            CollectionPrompt.collection_id == col.id,
            CollectionPrompt.prompt_id == prompt_id,
        )
    )
    if not link:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Prompt not in collection")
    db.delete(link)
    db.commit()
    return MessageResponse(message="Prompt removed from collection")
