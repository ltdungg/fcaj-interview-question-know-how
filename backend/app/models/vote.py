from sqlalchemy import Column, ForeignKey, Integer
from sqlalchemy.orm import relationship

from app.database import Base


class Vote(Base):
    __tablename__ = "votes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=True)
    answer_id = Column(Integer, ForeignKey("answers.id"), nullable=True)
    article_id = Column(Integer, ForeignKey("articles.id"), nullable=True)
    vote_type = Column(Integer)  # 1 for upvote, -1 for downvote
    reputation_delta = Column(Integer, nullable=True, default=None)  # actual delta applied to author

    user = relationship("User", back_populates="votes")
    question = relationship("Question", back_populates="votes")
    answer = relationship("Answer", back_populates="votes")
    article = relationship("Article", back_populates="votes")
