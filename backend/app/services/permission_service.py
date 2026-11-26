from typing import List, Optional, Set
import uuid
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.models.prompt import Prompt, PromptVisibility
from app.models.social import Collection, CollectionVisibility, Connection, ConnectionStatus


def get_accepted_connection_ids(db: Session, user_id: uuid.UUID) -> Set[uuid.UUID]:
    """Return all user IDs with an ACCEPTED connection to user_id."""
    rows = db.execute(
        select(Connection.requester_id, Connection.addressee_id).where(
            Connection.status == ConnectionStatus.ACCEPTED,
            or_(
                Connection.requester_id == user_id,
                Connection.addressee_id == user_id,
            ),
        )
    ).all()
    ids: Set[uuid.UUID] = set()
    for req_id, addr_id in rows:
        ids.add(addr_id if req_id == user_id else req_id)
    return ids


def are_users_connected(db: Session, user_a_id: uuid.UUID, user_b_id: uuid.UUID) -> bool:
    if user_a_id == user_b_id:
        return True
    conn = db.scalar(
        select(Connection.id).where(
            Connection.status == ConnectionStatus.ACCEPTED,
            or_(
                and_(Connection.requester_id == user_a_id, Connection.addressee_id == user_b_id),
                and_(Connection.requester_id == user_b_id, Connection.addressee_id == user_a_id),
            ),
        )
    )
    return conn is not None


def can_view_prompt(db: Session, prompt: Prompt, viewer_id: Optional[uuid.UUID]) -> bool:
    """Strict backend enforcement of prompt visibility rules."""
    if prompt.visibility == PromptVisibility.PUBLIC:
        return True
    if viewer_id is None:
        return False
    if prompt.owner_id == viewer_id:
        return True
    if prompt.visibility == PromptVisibility.CONNECTIONS:
        return are_users_connected(db, prompt.owner_id, viewer_id)
    return False


def can_view_collection(db: Session, collection: Collection, viewer_id: Optional[uuid.UUID]) -> bool:
    if collection.visibility == CollectionVisibility.PUBLIC:
        return True
    if viewer_id is None:
        return False
    return collection.owner_id == viewer_id


def accessible_prompt_filter(db: Session, viewer_id: Optional[uuid.UUID]):
    """SQLAlchemy filter expression matching prompts visible to viewer_id."""
    if viewer_id is None:
        return Prompt.visibility == PromptVisibility.PUBLIC
    connected_ids: List[uuid.UUID] = list(get_accepted_connection_ids(db, viewer_id))
    conditions = [
        Prompt.visibility == PromptVisibility.PUBLIC,
        Prompt.owner_id == viewer_id,
    ]
    if connected_ids:
        conditions.append(
            and_(
                Prompt.visibility == PromptVisibility.CONNECTIONS,
                Prompt.owner_id.in_(connected_ids),
            )
        )
    return or_(*conditions)
