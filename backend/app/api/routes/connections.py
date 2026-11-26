from typing import List
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.social import Connection, ConnectionStatus
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.social import ConnectionRequestsListResponse, ConnectionResponse
from app.services.serializers import create_notification, resolve_user, serialize_user_public

router = APIRouter(prefix="/connections", tags=["Connections"])


def _serialize_connection(db: Session, conn: Connection, viewer_id: uuid.UUID) -> ConnectionResponse:
    other = conn.addressee if conn.requester_id == viewer_id else conn.requester
    return ConnectionResponse(
        id=conn.id,
        requester_id=conn.requester_id,
        addressee_id=conn.addressee_id,
        status=conn.status,
        other_user=serialize_user_public(db, other, viewer_id=viewer_id),
        created_at=conn.created_at,
        updated_at=conn.updated_at,
    )


@router.post("/request/{user_id}", response_model=ConnectionResponse, status_code=status.HTTP_201_CREATED)
def send_connection_request(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target = resolve_user(db, user_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target user not found")

    if target.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot connect with yourself")

    existing = db.scalar(
        select(Connection).where(
            Connection.status.in_([ConnectionStatus.PENDING, ConnectionStatus.ACCEPTED]),
            or_(
                and_(Connection.requester_id == current_user.id, Connection.addressee_id == target.id),
                and_(Connection.requester_id == target.id, Connection.addressee_id == current_user.id),
            ),
        )
    )
    if existing:
        if existing.status == ConnectionStatus.ACCEPTED:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You are already connected")
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A pending connection request already exists")

    conn = Connection(
        requester_id=current_user.id,
        addressee_id=target.id,
        status=ConnectionStatus.PENDING,
    )
    db.add(conn)
    db.flush()

    create_notification(
        db=db,
        user_id=target.id,
        actor_id=current_user.id,
        notif_type="CONNECTION_REQUEST",
        title="New Connection Request",
        message=f"@{current_user.username} wants to connect with you on PROMPTPOP",
        link="/connections",
        entity_id=conn.id,
    )
    db.commit()

    loaded = db.scalar(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(Connection.id == conn.id)
    )
    return _serialize_connection(db, loaded, current_user.id)


@router.post("/accept/{request_id}", response_model=ConnectionResponse)
def accept_connection_request(
    request_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conn = db.scalar(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(Connection.id == request_id)
    )
    if not conn:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Connection request not found")
    if conn.addressee_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the recipient can accept this request")
    if conn.status != ConnectionStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Connection request is no longer pending")

    conn.status = ConnectionStatus.ACCEPTED
    create_notification(
        db=db,
        user_id=conn.requester_id,
        actor_id=current_user.id,
        notif_type="CONNECTION_ACCEPTED",
        title="Connection Accepted!",
        message=f"@{current_user.username} accepted your connection request",
        link=f"/profile/{current_user.username}",
        entity_id=conn.id,
    )
    db.commit()
    db.refresh(conn)
    return _serialize_connection(db, conn, current_user.id)


@router.post("/reject/{request_id}", response_model=ConnectionResponse)
def reject_connection_request(
    request_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conn = db.scalar(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(Connection.id == request_id)
    )
    if not conn:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Connection request not found")
    if conn.addressee_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the recipient can reject this request")
    if conn.status != ConnectionStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Connection request is no longer pending")

    conn.status = ConnectionStatus.REJECTED
    db.commit()
    db.refresh(conn)
    return _serialize_connection(db, conn, current_user.id)


@router.post("/cancel/{request_id}", response_model=ConnectionResponse)
def cancel_connection_request(
    request_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conn = db.scalar(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(Connection.id == request_id)
    )
    if not conn:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Connection request not found")
    if conn.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the sender can cancel this request")
    if conn.status != ConnectionStatus.PENDING:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Connection request is no longer pending")

    conn.status = ConnectionStatus.CANCELLED
    db.commit()
    db.refresh(conn)
    return _serialize_connection(db, conn, current_user.id)


@router.delete("/{user_id}", response_model=MessageResponse)
def remove_connection(
    user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    target = resolve_user(db, user_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    conns = db.scalars(
        select(Connection).where(
            Connection.status.in_([ConnectionStatus.ACCEPTED, ConnectionStatus.PENDING]),
            or_(
                and_(Connection.requester_id == current_user.id, Connection.addressee_id == target.id),
                and_(Connection.requester_id == target.id, Connection.addressee_id == current_user.id),
            ),
        )
    ).all()
    if not conns:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active connection not found")

    for c in conns:
        db.delete(c)
    db.commit()
    return MessageResponse(message="Connection removed")


@router.get("", response_model=List[ConnectionResponse])
def list_connections(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conns = db.scalars(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(
            Connection.status == ConnectionStatus.ACCEPTED,
            or_(Connection.requester_id == current_user.id, Connection.addressee_id == current_user.id),
        )
        .order_by(Connection.updated_at.desc())
    ).all()
    return [_serialize_connection(db, c, current_user.id) for c in conns]


@router.get("/requests", response_model=ConnectionRequestsListResponse)
def list_connection_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    incoming = db.scalars(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(Connection.addressee_id == current_user.id, Connection.status == ConnectionStatus.PENDING)
        .order_by(Connection.created_at.desc())
    ).all()
    outgoing = db.scalars(
        select(Connection)
        .options(selectinload(Connection.requester), selectinload(Connection.addressee))
        .where(Connection.requester_id == current_user.id, Connection.status == ConnectionStatus.PENDING)
        .order_by(Connection.created_at.desc())
    ).all()
    return ConnectionRequestsListResponse(
        incoming=[_serialize_connection(db, c, current_user.id) for c in incoming],
        outgoing=[_serialize_connection(db, c, current_user.id) for c in outgoing],
    )
