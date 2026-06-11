from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, Boolean
from sqlalchemy.orm import relationship

from app.database import Base


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))      # Recipient
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)     # Who performed the action (can be null for system)
    
    type = Column(String)                                  # e.g., 'MODERATION', 'REPLY'
    target_type = Column(String)                           # e.g., 'QUESTION', 'ARTICLE', 'ANSWER'
    target_id = Column(Integer, nullable=True)             # The ID of the related object
    message = Column(Text)                                 # Reason or content snippet
    
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", foreign_keys=[user_id], back_populates="notifications")
    actor = relationship("User", foreign_keys=[actor_id])
