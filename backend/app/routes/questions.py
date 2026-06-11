from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_user
from app.models.question import Question, RoleCategory
from app.models.user import User, UserLevel, UserRole
from app.models.notification import Notification
from app.schemas.question import QuestionCreate, QuestionResponse, QuestionDetailResponse, QuestionUpdate

router = APIRouter(prefix="/questions", tags=["Questions"])


@router.get("/", response_model=list[QuestionResponse])
def list_questions(
    search: str | None = None,
    role_category: RoleCategory | None = None,
    level: UserLevel | None = None,
    tag: str | None = None,
    author_id: int | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    from app.services.question_service import get_questions

    skip = (page - 1) * page_size
    return get_questions(
        db,
        skip=skip,
        limit=page_size,
        search=search,
        role_category=role_category,
        level=level,
        tag=tag,
        author_id=author_id,
    )

@router.get("/{question_id}", response_model=QuestionDetailResponse)
def read_question(question_id: int, db: Session = Depends(get_db)):
    from app.services.question_service import get_question_by_id
    question = get_question_by_id(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return question


@router.post("/", response_model=QuestionResponse)
def create_question(
    data: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.question_service import create_question as svc_create
    return svc_create(db, data, author_id=current_user.id)


@router.put("/{question_id}", response_model=QuestionResponse)
def update_question(
    question_id: int,
    data: QuestionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    is_author = (current_user.id == question.author_id)
    is_moderator = (current_user.role in [UserRole.ADMIN, UserRole.EXPERT])

    if not is_author and not is_moderator:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    if not is_author and is_moderator and not data.reason:
        raise HTTPException(status_code=400, detail="A reason must be provided when editing someone else's post")

    # Update fields
    if data.title is not None:
        question.title = data.title
    if data.content is not None:
        question.content = data.content
    if data.role_category is not None:
        question.role_category = data.role_category
    if data.level is not None:
        question.level = data.level
    if data.tags is not None:
        question.tags = data.tags

    # Create notification if modified by moderator
    if not is_author and is_moderator:
        notif = Notification(
            user_id=question.author_id,
            actor_id=current_user.id,
            type="MODERATION",
            target_type="QUESTION",
            target_id=question.id,
            message=f"Your question '{question.title}' was edited. Reason: {data.reason}"
        )
        db.add(notif)

    db.commit()
    db.refresh(question)
    
    # We need to populate answers_count for the response
    from app.models.answer import Answer
    question.answers_count = db.query(Answer).filter(Answer.question_id == question.id).count()
    
    return question


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    question_id: int,
    reason: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    is_author = (current_user.id == question.author_id)
    is_moderator = (current_user.role in [UserRole.ADMIN, UserRole.EXPERT])

    if not is_author and not is_moderator:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    if not is_author and is_moderator and not reason:
        raise HTTPException(status_code=400, detail="A reason must be provided when deleting someone else's post")

    # Create notification if deleted by moderator
    if not is_author and is_moderator:
        notif = Notification(
            user_id=question.author_id,
            actor_id=current_user.id,
            type="MODERATION",
            target_type="QUESTION",
            target_id=None, # It's deleted, so no target ID
            message=f"Your question '{question.title}' was deleted. Reason: {reason}"
        )
        db.add(notif)

    db.delete(question)
    db.commit()
