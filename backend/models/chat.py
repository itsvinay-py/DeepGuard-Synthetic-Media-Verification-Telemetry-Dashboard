from typing import Any

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    session_id: str = Field(default="dashboard-session", max_length=120)
    dashboard_context: dict[str, Any] = Field(default_factory=dict)


class ChatResponse(BaseModel):
    message: str
    mode: str
    model: str
