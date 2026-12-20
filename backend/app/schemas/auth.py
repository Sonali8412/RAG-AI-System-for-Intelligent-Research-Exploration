from datetime import datetime
import uuid

from pydantic import BaseModel, Field, field_validator


def _normalize_email(value: str) -> str:
    cleaned = value.strip().lower()
    if "@" not in cleaned or "." not in cleaned.split("@", 1)[1]:
        raise ValueError("Please enter a valid email address.")
    return cleaned


class RegisterRequest(BaseModel):
    """Payload to register a new researcher account."""

    name: str = Field(min_length=2, max_length=255)
    email: str = Field(min_length=5, max_length=320)
    password: str = Field(min_length=8, max_length=128)
    role: str = Field(default="Research Scholar", max_length=100)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _normalize_email(value)


class LoginRequest(BaseModel):
    """Payload to sign in with email and password."""

    email: str = Field(min_length=5, max_length=320)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _normalize_email(value)


class ForgotPasswordRequest(BaseModel):
    """Payload to request a password recovery token/link."""

    email: str = Field(min_length=5, max_length=320)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return _normalize_email(value)


class ResetPasswordRequest(BaseModel):
    """Payload to complete password recovery using a reset token."""

    token: str = Field(min_length=10)
    new_password: str = Field(min_length=8, max_length=128)


class UserPublic(BaseModel):
    """Publicly safe user profile returned by auth endpoints."""

    user_id: uuid.UUID
    name: str
    email: str
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthTokenResponse(BaseModel):
    """Session token and authenticated user profile."""

    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class ForgotPasswordResponse(BaseModel):
    """Non-enumerating password recovery acknowledgement."""

    message: str
    reset_token: str | None = None


class MessageResponse(BaseModel):
    """Generic status message response."""

    message: str
