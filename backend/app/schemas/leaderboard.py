from typing import List, Optional

from pydantic import BaseModel, ConfigDict

from app.models.user import UserRole, UserLevel


class LeaderboardEntry(BaseModel):
    rank: int
    id: int
    full_name: str
    avatar_url: Optional[str]
    reputation_score: int
    total_upvotes: int
    role: UserRole
    job_title: Optional[str] = None
    level: UserLevel
    questions_count: int
    answers_count: int
    articles_count: int

    model_config = ConfigDict(from_attributes=True)


class LeaderboardResponse(BaseModel):
    entries: List[LeaderboardEntry]
    period: str
