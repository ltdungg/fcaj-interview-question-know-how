import enum
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, Integer, String, Enum as SQLEnum
from sqlalchemy.orm import relationship

from app.database import Base


class UserRole(str, enum.Enum):
    MEMBER = "MEMBER"
    EXPERT = "EXPERT"
    ADMIN = "ADMIN"


class UserLevel(str, enum.Enum):
    INTERN = "INTERN"
    FRESHER = "FRESHER"
    JUNIOR = "JUNIOR"
    MID = "MID"
    SENIOR = "SENIOR"
    PRINCIPAL = "PRINCIPAL"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String)
    job_title = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)

    role = Column(SQLEnum(UserRole), default=UserRole.MEMBER)
    level = Column(SQLEnum(UserLevel), default=UserLevel.JUNIOR)
    is_verified = Column(Boolean, default=False)       # The "tick xanh"
    reputation_score = Column(Integer, default=0)      # For gamification
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    questions = relationship("Question", back_populates="author")
    answers = relationship("Answer", back_populates="author")
    votes = relationship("Vote", back_populates="user")
    articles = relationship("Article", back_populates="author")
    article_comments = relationship("ArticleComment", back_populates="author")
    notifications = relationship("Notification", back_populates="user", foreign_keys="Notification.user_id", cascade="all, delete-orphan")
