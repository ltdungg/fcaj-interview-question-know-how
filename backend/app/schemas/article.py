from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, computed_field, field_validator

from app.schemas.user import UserResponse


class ArticleCreate(BaseModel):
    title: str
    content: str
    tags: str

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        if len(v) < 10:
            raise ValueError("Title must be at least 10 characters long")
        if len(v) > 200:
            raise ValueError("Title must be at most 200 characters long")
        return v

    @field_validator("content")
    @classmethod
    def validate_content(cls, v: str) -> str:
        if len(v) < 100:
            raise ValueError("Content must be at least 100 characters long")
        return v

    @field_validator("tags")
    @classmethod
    def validate_tags(cls, v: str) -> str:
        tag_list = [t.strip() for t in v.split(",") if t.strip()]
        if len(tag_list) < 1:
            raise ValueError("Must have at least 1 tag")
        if len(tag_list) > 10:
            raise ValueError("Cannot have more than 10 tags")
        return v


class ArticleUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    tags: Optional[str] = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if len(v) < 10:
            raise ValueError("Title must be at least 10 characters long")
        if len(v) > 200:
            raise ValueError("Title must be at most 200 characters long")
        return v

    @field_validator("content")
    @classmethod
    def validate_content(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if len(v) < 100:
            raise ValueError("Content must be at least 100 characters long")
        return v

    @field_validator("tags")
    @classmethod
    def validate_tags(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        tag_list = [t.strip() for t in v.split(",") if t.strip()]
        if len(tag_list) > 10:
            raise ValueError("Cannot have more than 10 tags")
        return v


class ArticleResponse(BaseModel):
    id: int
    title: str
    content: str
    tags: Optional[str] = None
    likes_count: int
    comments_count: int = 0
    created_at: datetime
    updated_at: datetime
    author: UserResponse
    model_config = ConfigDict(from_attributes=True)


class ArticleListResponse(ArticleResponse):
    @computed_field  # type: ignore[prop-decorator]
    @property
    def summary(self) -> str:
        return self.content[:200]
