from sqlalchemy.orm import Session

from app.models.answer import Answer
from app.models.article import Article
from app.models.article_comment import ArticleComment
from app.models.question import Question
from app.models.user import User


def _populate_question_counts(db: Session, questions: list[Question]) -> None:
    for question in questions:
        question.answers_count = db.query(Answer).filter(Answer.question_id == question.id).count()


def _populate_article_counts(db: Session, articles: list[Article]) -> None:
    for article in articles:
        article.comments_count = db.query(ArticleComment).filter(ArticleComment.article_id == article.id).count()


def get_user_profile(db: Session, user_id: int) -> dict | None:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return None

    questions = (
        db.query(Question)
        .filter(Question.author_id == user_id)
        .order_by(Question.created_at.desc())
        .all()
    )
    _populate_question_counts(db, questions)

    answers = (
        db.query(Answer)
        .filter(Answer.author_id == user_id)
        .order_by(Answer.created_at.desc())
        .all()
    )

    articles = (
        db.query(Article)
        .filter(Article.author_id == user_id)
        .order_by(Article.created_at.desc())
        .all()
    )
    _populate_article_counts(db, articles)

    return {
        "user": user,
        "questions": questions,
        "answers": answers,
        "articles": articles,
    }


def update_user_profile(db: Session, user: User, full_name: str | None, avatar_url: str | None) -> User:
    if full_name is not None:
        user.full_name = full_name.strip() or user.full_name
    if avatar_url is not None:
        user.avatar_url = avatar_url.strip() or None
    db.commit()
    db.refresh(user)
    return user
