from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_admin_user
from app.models.user import User
from app.models.question import Question
from app.models.article import Article
from app.models.answer import Answer
from app.schemas.user import UserResponse
from app.schemas.admin import AdminStatsResponse, UserRoleUpdateRequest

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_current_admin_user)])


@router.get("/stats", response_model=AdminStatsResponse)
def get_admin_stats(db: Session = Depends(get_db)):
    total_users = db.query(User).count()
    total_questions = db.query(Question).count()
    total_articles = db.query(Article).count()
    total_answers = db.query(Answer).count()

    return AdminStatsResponse(
        total_users=total_users,
        total_questions=total_questions,
        total_articles=total_articles,
        total_answers=total_answers,
    )


@router.get("/users", response_model=list[UserResponse])
def get_all_users(search: str | None = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    query = db.query(User)
    if search:
        search_filter = f"%{search}%"
        query = query.filter((User.full_name.ilike(search_filter)) | (User.email.ilike(search_filter)))
    users = query.order_by(User.id.desc()).offset(skip).limit(limit).all()
    return users


@router.put("/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    data: UserRoleUpdateRequest,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if data.role is not None:
        user.role = data.role
    if data.level is not None:
        user.level = data.level
    if data.is_verified is not None:
        user.is_verified = data.is_verified

    db.commit()
    db.refresh(user)
    return user


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(question_id: int, db: Session = Depends(get_db)):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    
    db.delete(question)
    db.commit()


@router.delete("/articles/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_article(article_id: int, db: Session = Depends(get_db)):
    article = db.query(Article).filter(Article.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    db.delete(article)
    db.commit()
