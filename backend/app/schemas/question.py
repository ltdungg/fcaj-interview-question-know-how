from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict

from app.models.question import RoleCategory
from app.schemas.user import UserResponse
from app.schemas.answer import AnswerResponse


from app.models.user import UserLevel

class QuestionBase(BaseModel):
    title: str
    content: str
    role_category: RoleCategory
    level: UserLevel
    tags: Optional[str] = None


class QuestionCreate(QuestionBase):
    pass

class QuestionUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    role_category: Optional[RoleCategory] = None
    level: Optional[UserLevel] = None
    tags: Optional[str] = None
    reason: Optional[str] = None



class QuestionResponse(QuestionBase):
    id: int
    likes_count: int
    created_at: datetime
    author: UserResponse
    answers_count: Optional[int] = 0
    model_config = ConfigDict(from_attributes=True)


class QuestionDetailResponse(QuestionResponse):
    answers: List[AnswerResponse] = []
