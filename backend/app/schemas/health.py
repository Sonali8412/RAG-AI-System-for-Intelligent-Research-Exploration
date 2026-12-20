from datetime import datetime

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Health check payload returned by GET /api/health."""

    status: str
    service: str
    environment: str
    version: str
    timestamp: datetime
