import enum
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, Enum as SQLEnum
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.user import UserLevel


class RoleCategory(str, enum.Enum):
    DATA_ENGINEER = "Data Engineer"
    AI_ENGINEER = "AI Engineer"
    SOFTWARE_ENGINEER = "Software Engineer"
    CLOUD_ENGINEER = "Cloud Engineer"
    FULL_STACK = "Full-Stack"
    FRONTEND = "Frontend"
    BACKEND = "Backend"
    MOBILE = "Mobile"
    DEVOPS = "DevOps"
    SECURITY = "Security"
    INFRASTRUCTURE = "Infrastructure"


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    content = Column(Text)                       # Markdown supported
    role_category = Column(SQLEnum(RoleCategory))
    level = Column(SQLEnum(UserLevel), default=UserLevel.JUNIOR)
    tags = Column(String)                        # Comma-separated
    likes_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    author_id = Column(Integer, ForeignKey("users.id"))
    author = relationship("User", back_populates="questions")
    answers = relationship("Answer", back_populates="question", cascade="all, delete-orphan")
    votes = relationship("Vote", back_populates="question", cascade="all, delete-orphan")
