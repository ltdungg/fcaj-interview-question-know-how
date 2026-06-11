from sqlalchemy.orm import Session

from app.models.user import User

# Point constants for reputation events
QUESTION_POST = 5
ANSWER_POST = 10
ARTICLE_POST = 10
ARTICLE_DELETE = -10
QUESTION_UPVOTE = 3
ANSWER_UPVOTE = 5
ARTICLE_UPVOTE = 5
QUESTION_DOWNVOTE = -1
ANSWER_DOWNVOTE = -2
ARTICLE_DOWNVOTE = -2
ANSWER_ACCEPTED = 15


def add_points(db: Session, user_id: int, delta: int) -> int:
    """
    Add (or subtract) reputation points for a user.
    The score is floored at 0 — it can never go negative.

    Returns the actual delta applied (may differ from `delta` due to the floor).
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return 0

    old_score = user.reputation_score
    user.reputation_score = max(0, user.reputation_score + delta)
    actual_delta = user.reputation_score - old_score
    db.commit()
    db.refresh(user)
    return actual_delta
