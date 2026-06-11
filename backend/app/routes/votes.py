from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db, get_current_user
from app.models.user import User
from app.services.vote_service import vote_question, vote_answer

router = APIRouter(tags=["Votes"])


from pydantic import BaseModel

class VoteRequest(BaseModel):
    value: int  # 1 for upvote, -1 for downvote

@router.post("/questions/{question_id}/vote")
def vote_on_question(
    question_id: int,
    data: VoteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.vote_service import vote_question
    if data.value not in [1, -1]:
        raise HTTPException(status_code=400, detail="Invalid vote value")
    count = vote_question(db, question_id, current_user.id, data.value)
    if count == -999:
        raise HTTPException(status_code=404, detail="Question not found")
    return {"likes_count": count}


@router.post("/answers/{answer_id}/vote")
def vote_on_answer(
    answer_id: int,
    data: VoteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.vote_service import vote_answer
    if data.value not in [1, -1]:
        raise HTTPException(status_code=400, detail="Invalid vote value")
    count = vote_answer(db, answer_id, current_user.id, data.value)
    if count == -999:
        raise HTTPException(status_code=404, detail="Answer not found")
    return {"likes_count": count}
