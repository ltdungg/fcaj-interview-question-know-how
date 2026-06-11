from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.profile import UserProfileResponse, UserProfileUpdate
from app.schemas.user import UserResponse
from app.services import profile_service

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/top", response_model=list[UserResponse])
def get_top_users(limit: int = 5, db: Session = Depends(get_db)):
    return db.query(User).order_by(User.reputation_score.desc()).limit(limit).all()


@router.get("/me/profile", response_model=UserProfileResponse)
def get_my_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = profile_service.get_user_profile(db, current_user.id)
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")
    return profile


@router.put("/me/profile", response_model=UserResponse)
def update_my_profile(
    data: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return profile_service.update_user_profile(db, current_user, data.full_name, data.avatar_url)


@router.get("/{user_id}/profile", response_model=UserProfileResponse)
def get_public_profile(user_id: int, db: Session = Depends(get_db)):
    profile = profile_service.get_user_profile(db, user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")
    return profile
