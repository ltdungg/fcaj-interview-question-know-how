from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.schemas.user import UserResponse


class AnswerBase(BaseModel):
    content: str


class AnswerCreate(AnswerBase):
    pass


class AnswerResponse(AnswerBase):
    id: int
    question_id: int
    likes_count: int
    is_accepted: bool
    created_at: datetime
    author: UserResponse
    model_config = ConfigDict(from_attributes=True)
