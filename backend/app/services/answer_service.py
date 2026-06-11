from sqlalchemy.orm import Session

from app.models.question import Question
from app.models.answer import Answer
from app.schemas.answer import AnswerCreate


def create_answer(
    db: Session, question_id: int, data: AnswerCreate, author_id: int
) -> Answer:
    """Create and return a new answer for a given question."""
    db_answer = Answer(**data.model_dump(), question_id=question_id, author_id=author_id)
    db.add(db_answer)
    db.commit()
    db.refresh(db_answer)
    return db_answer


def get_question_or_none(db: Session, question_id: int) -> Question | None:
    """Helper — returns a Question or None."""
    return db.query(Question).filter(Question.id == question_id).first()


def update_answer(db: Session, answer: Answer, content: str) -> Answer:
    answer.content = content
    db.commit()
    db.refresh(answer)
    return answer


def delete_answer(db: Session, answer: Answer):
    db.delete(answer)
    db.commit()


def accept_answer(db: Session, answer: Answer) -> Answer:
    answer.is_accepted = True
    db.commit()
    db.refresh(answer)
    return answer
