from sqlalchemy.orm import Session

from app.models.question import Question, RoleCategory
from app.models.answer import Answer
from app.models.user import UserLevel
from app.schemas.question import QuestionCreate


def get_questions(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    search: str | None = None,
    role_category: RoleCategory | None = None,
    level: UserLevel | None = None,
    tag: str | None = None,
    author_id: int | None = None,
) -> list[Question]:
    """Return a filtered, paginated list of questions with answers_count populated."""
    query = db.query(Question)
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Question.title.ilike(search_term)) |
            (Question.content.ilike(search_term)) |
            (Question.tags.ilike(search_term))
        )

    if role_category:
        query = query.filter(Question.role_category == role_category)

    if level:
        query = query.filter(Question.level == level)

    if tag:
        query = query.filter(Question.tags.ilike(f"%{tag}%"))

    if author_id:
        query = query.filter(Question.author_id == author_id)

    questions = query.order_by(Question.created_at.desc()).offset(skip).limit(limit).all()
    for q in questions:
        q.answers_count = (
            db.query(Answer).filter(Answer.question_id == q.id).count()
        )
    return questions

def get_question_by_id(db: Session, question_id: int) -> Question | None:
    """Return a single question or None."""
    question = db.query(Question).filter(Question.id == question_id).first()
    if question:
        question.answers_count = (
            db.query(Answer).filter(Answer.question_id == question.id).count()
        )
    return question


def create_question(db: Session, data: QuestionCreate, author_id: int) -> Question:
    """Create and return a new question."""
    db_question = Question(**data.model_dump(), author_id=author_id)
    db.add(db_question)
    db.commit()
    db.refresh(db_question)
    db_question.answers_count = 0
    return db_question
