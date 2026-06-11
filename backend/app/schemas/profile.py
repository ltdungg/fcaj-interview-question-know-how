from pydantic import BaseModel, ConfigDict

from app.schemas.article import ArticleListResponse
from app.schemas.answer import AnswerResponse
from app.schemas.question import QuestionResponse
from app.schemas.user import UserResponse


class UserProfileUpdate(BaseModel):
    full_name: str | None = None
    avatar_url: str | None = None


class UserProfileResponse(BaseModel):
    user: UserResponse
    questions: list[QuestionResponse]
    answers: list[AnswerResponse]
    articles: list[ArticleListResponse]

    model_config = ConfigDict(from_attributes=True)
