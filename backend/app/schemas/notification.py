from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.schemas.user import UserResponse

class NotificationBase(BaseModel):
    type: str
    target_type: str
    target_id: Optional[int] = None
    message: str
    is_read: bool

class NotificationResponse(NotificationBase):
    id: int
    user_id: int
    actor_id: Optional[int] = None
    created_at: datetime
    actor: Optional[UserResponse] = None
    
    model_config = ConfigDict(from_attributes=True)
