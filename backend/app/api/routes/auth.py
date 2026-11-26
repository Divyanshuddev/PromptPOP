from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.schemas.common import MessageResponse
from app.schemas.user import (
    AuthResponse,
    RefreshTokenRequest,
    UserLoginRequest,
    UserPrivate,
    UserRegisterRequest,
)
from app.services.serializers import serialize_user_private

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    secure = settings.effective_cookie_secure
    samesite = settings.effective_cookie_samesite
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        samesite=samesite,
        secure=secure,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        samesite=samesite,
        secure=secure,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/",
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegisterRequest, response: Response, db: Session = Depends(get_db)):
    email_lower = payload.email.strip().lower()
    existing_username = db.scalar(select(User).where(User.username == payload.username))
    if existing_username:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username is already taken")

    existing_email = db.scalar(select(User).where(User.email == email_lower))
    if existing_email:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    user = User(
        username=payload.username,
        full_name=payload.full_name.strip(),
        email=email_lower,
        password_hash=hash_password(payload.password),
        profile_image=payload.profile_image or f"https://api.dicebear.com/9.x/pixel-art/svg?seed={payload.username}",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    _set_auth_cookies(response, access_token, refresh_token)

    return AuthResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=serialize_user_private(db, user),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLoginRequest, response: Response, db: Session = Depends(get_db)):
    identifier = payload.email_or_username.strip().lower()
    user = db.scalar(
        select(User).where(or_(User.email == identifier, User.username == identifier))
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password",
        )

    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)
    _set_auth_cookies(response, access_token, refresh_token)

    return AuthResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=serialize_user_private(db, user),
    )


@router.post("/refresh", response_model=AuthResponse)
def refresh_tokens(
    response: Response,
    payload: RefreshTokenRequest | None = None,
    refresh_token_cookie: str | None = Cookie(default=None, alias="refresh_token"),
    db: Session = Depends(get_db),
):
    token = (payload.refresh_token if payload and payload.refresh_token else None) or refresh_token_cookie
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token missing")

    decoded = decode_refresh_token(token)
    if not decoded or not decoded.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")

    import uuid
    try:
        user_id = uuid.UUID(decoded["sub"])
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    access_token = create_access_token(user.id)
    new_refresh_token = create_refresh_token(user.id)
    _set_auth_cookies(response, access_token, new_refresh_token)

    return AuthResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        user=serialize_user_private(db, user),
    )


@router.post("/logout", response_model=MessageResponse)
def logout(response: Response):
    secure = settings.effective_cookie_secure
    samesite = settings.effective_cookie_samesite
    response.delete_cookie("access_token", path="/", samesite=samesite, secure=secure)
    response.delete_cookie("refresh_token", path="/", samesite=samesite, secure=secure)
    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserPrivate)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_user_private(db, current_user)
