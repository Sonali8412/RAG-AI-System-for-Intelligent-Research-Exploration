from datetime import datetime, timedelta, timezone
from functools import lru_cache
import hashlib
import hmac
import os
import secrets
import uuid

import jwt
from jwt import InvalidTokenError

from app.core.config import get_settings

PBKDF2_ITERATIONS = 310_000
_REVOKED_JTIS: set[str] = set()


@lru_cache
def _get_ephemeral_dev_secret() -> str:
    """Generate a per-process secret for local development when AUTH_JWT_SECRET is unset."""
    return secrets.token_urlsafe(48)


def get_jwt_secret() -> str:
    """Return configured JWT signing secret or a safe dev-only ephemeral secret."""
    settings = get_settings()
    if settings.auth_jwt_secret:
        return settings.auth_jwt_secret
    if settings.app_env.lower() == "production":
        raise RuntimeError(
            "AUTH_JWT_SECRET must be set in environment variables in production."
        )
    return _get_ephemeral_dev_secret()


def hash_password(password: str) -> str:
    """Hash a plaintext password using PBKDF2-HMAC-SHA256 with a random 16-byte salt."""
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    """Verify a plaintext password against a stored PBKDF2-HMAC-SHA256 hash."""
    if not stored_hash:
        return False
    try:
        algorithm, iter_str, salt_hex, expected_hex = stored_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(expected_hex)
    except ValueError:
        return False

    candidate = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
    )
    return hmac.compare_digest(candidate, expected)


def create_access_token(user_id: uuid.UUID, email: str, role: str) -> str:
    """Create a signed HS256 JWT access token for an authenticated user."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.auth_access_token_expire_minutes)
    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "type": "access",
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    return jwt.encode(
        payload,
        get_jwt_secret(),
        algorithm=settings.auth_jwt_algorithm,
    )


def create_password_reset_token(user_id: uuid.UUID, email: str) -> str:
    """Create a short-lived (15 min) signed token for password recovery."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=15)
    payload = {
        "sub": str(user_id),
        "email": email,
        "type": "reset",
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    return jwt.encode(
        payload,
        get_jwt_secret(),
        algorithm=settings.auth_jwt_algorithm,
    )


def decode_token(token: str, expected_type: str = "access") -> dict:
    """Decode and validate either a local RAISE JWT or a Supabase Auth JWT."""
    settings = get_settings()
    payload: dict | None = None

    # 1. Verify against local RAISE JWT secret
    try:
        payload = jwt.decode(
            token,
            get_jwt_secret(),
            algorithms=[settings.auth_jwt_algorithm],
        )
    except InvalidTokenError:
        # 2. Fallback: verify Supabase Auth JWT when SUPABASE_JWT_SECRET is configured
        if (
            expected_type == "access"
            and settings.auth_provider.strip().lower() != "local"
            and settings.supabase_jwt_secret
        ):
            payload = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
        else:
            raise

    token_type = payload.get("type", "access")
    if token_type != expected_type:
        raise InvalidTokenError("Unexpected token type.")

    jti = payload.get("jti")
    if jti and jti in _REVOKED_JTIS:
        raise InvalidTokenError("Token has been revoked.")

    return payload


def revoke_token(token: str) -> None:
    """Add a valid token's JTI to the revocation set on logout."""
    try:
        payload = decode_token(token, expected_type="access")
    except InvalidTokenError:
        return
    jti = payload.get("jti")
    if jti:
        _REVOKED_JTIS.add(str(jti))
