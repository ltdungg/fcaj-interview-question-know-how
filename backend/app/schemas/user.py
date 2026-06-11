from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.user import UserRole, UserLevel


class UserBase(BaseModel):
    email: str
    full_name: str
    job_title: str | None = None
    avatar_url: str | None = None


class UserCreate(UserBase):
    password: str
    role: UserRole | None = None


class UserResponse(UserBase):
    id: int
    role: UserRole
    level: UserLevel
    is_verified: bool
    reputation_score: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
