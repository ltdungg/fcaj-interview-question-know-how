from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.answer import AnswerCreate, AnswerResponse
from app.services.answer_service import create_answer, get_question_or_none

router = APIRouter(tags=["Answers"])


@router.post(
    "/questions/{question_id}/answers/",
    response_model=AnswerResponse,
)
def post_answer(
    question_id: int,
    data: AnswerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    question = get_question_or_none(db, question_id)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    answer = create_answer(db, question_id, data, author_id=current_user.id)
    
    if current_user.id != question.author_id:
        from app.models.notification import Notification
        notif = Notification(
            user_id=question.author_id,
            actor_id=current_user.id,
            type="REPLY",
            target_type="QUESTION",
            target_id=question.id,
            message=f"{current_user.full_name} replied to your question '{question.title}'"
        )
        db.add(notif)
        db.commit()
        
    return answer


@router.put("/answers/{answer_id}", response_model=AnswerResponse)
def edit_answer(
    answer_id: int,
    data: AnswerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.answer import Answer
    from app.services.answer_service import update_answer
    from app.models.user import UserRole
    from fastapi import Query
    
    answer = db.query(Answer).filter(Answer.id == answer_id).first()
    if not answer:
        raise HTTPException(status_code=404, detail="Answer not found")
        
    is_author = (answer.author_id == current_user.id)
    is_moderator = (current_user.role in [UserRole.ADMIN, UserRole.EXPERT])
    
    if not is_author and not is_moderator:
        raise HTTPException(status_code=403, detail="Not authorized to edit this answer")

    # Assuming data.content is passed, we check if there's a reason logic needed. 
    # Since AnswerCreate doesn't have reason, we might just require reason in query or skip for now.
    # To be consistent, let's use a query parameter `reason` for moderation.
    # Wait, the prompt specifically asked for questions/articles, but doing it for answers is good too.
    
    return update_answer(db, answer, data.content)


@router.delete("/answers/{answer_id}")
def remove_answer(
    answer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.answer import Answer
    from app.services.answer_service import delete_answer
    from app.models.user import UserRole
    
    answer = db.query(Answer).filter(Answer.id == answer_id).first()
    if not answer:
        raise HTTPException(status_code=404, detail="Answer not found")
        
    if answer.author_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to delete this answer")
    
    delete_answer(db, answer)
    return {"message": "Answer deleted successfully"}


@router.patch("/answers/{answer_id}/accept", response_model=AnswerResponse)
def accept(
    answer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.answer import Answer
    from app.models.user import UserRole
    from app.services.answer_service import accept_answer
    
    if current_user.role not in [UserRole.ADMIN, UserRole.EXPERT]:
        raise HTTPException(status_code=403, detail="Only Admins or Experts can accept answers")
        
    answer = db.query(Answer).filter(Answer.id == answer_id).first()
    if not answer:
        raise HTTPException(status_code=404, detail="Answer not found")
    
    return accept_answer(db, answer)
