from datetime import datetime, timezone

from fastapi import APIRouter
from fastapi.responses import RedirectResponse

from app.core.config import get_settings
from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/", include_in_schema=False)
def root_redirect() -> RedirectResponse:
    """Redirect visits to the backend root to the interactive API docs."""
    return RedirectResponse(url="/docs")


@router.get("/api/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Verify the FastAPI service is running and responsive."""
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        environment=settings.app_env,
        version=settings.app_version,
        timestamp=datetime.now(timezone.utc),
    )
