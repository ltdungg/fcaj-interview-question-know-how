from pydantic import BaseModel
from app.models.user import UserRole, UserLevel

class AdminStatsResponse(BaseModel):
    total_users: int
    total_questions: int
    total_answers: int
    total_articles: int

class UserRoleUpdateRequest(BaseModel):
    role: UserRole | None = None
    level: UserLevel | None = None
    is_verified: bool | None = None
