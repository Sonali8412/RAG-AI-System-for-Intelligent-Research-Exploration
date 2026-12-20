from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_password_reset_token,
    decode_token,
    hash_password,
    revoke_token,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import (
    AuthTokenResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserPublic,
)
from jwt import InvalidTokenError
import uuid


def register_user(db: Session, payload: RegisterRequest) -> AuthTokenResponse:
    """Create a new researcher user and return an active session token."""
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=payload.email,
        role=payload.role.strip() or "Research Scholar",
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.user_id, user.email, user.role)
    return AuthTokenResponse(
        access_token=token,
        user=UserPublic.model_validate(user),
    )


def authenticate_user(db: Session, payload: LoginRequest) -> AuthTokenResponse:
    """Verify credentials and issue a signed access token."""
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.user_id, user.email, user.role)
    return AuthTokenResponse(
        access_token=token,
        user=UserPublic.model_validate(user),
    )


def request_password_recovery(
    db: Session, payload: ForgotPasswordRequest
) -> ForgotPasswordResponse:
    """Generate a password recovery token without disclosing account existence."""
    settings = get_settings()
    user = db.scalar(select(User).where(User.email == payload.email))

    reset_token: str | None = None
    if user is not None:
        generated = create_password_reset_token(user.user_id, user.email)
        if settings.app_env.lower() != "production":
            reset_token = generated

    return ForgotPasswordResponse(
        message="If an account matches that email, a password recovery link has been sent.",
        reset_token=reset_token,
    )


def reset_user_password(db: Session, payload: ResetPasswordRequest) -> None:
    """Validate a password recovery token and update the user's password hash."""
    try:
        claims = decode_token(payload.token, expected_type="reset")
        user_uuid = uuid.UUID(str(claims["sub"]))
    except (InvalidTokenError, KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password recovery token.",
        ) from exc

    user = db.get(User, user_uuid)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found.",
        )

    user.password_hash = hash_password(payload.new_password)
    db.commit()
    revoke_token(payload.token)
