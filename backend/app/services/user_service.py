from sqlalchemy.orm import Session

from app.models.user import User, UserRole, UserLevel


def get_or_create_default_user(db: Session) -> User:
    """
    Temporary fake auth — returns the first user or creates a dummy expert.
    Replace with real JWT auth later.
    """
    user = db.query(User).first()
    if not user:
        user = User(
            email="expert@fcaj.com",
            hashed_password="fake",
            full_name="AWS Guru",
            role=UserRole.EXPERT,
            level=UserLevel.PRINCIPAL,
            is_verified=True,
            reputation_score=1500,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    return user
