from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.user import UserResponse


class ArticleCommentCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class ArticleCommentResponse(BaseModel):
    id: int
    content: str
    created_at: datetime
    author: UserResponse

    model_config = ConfigDict(from_attributes=True)
