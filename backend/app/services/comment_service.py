from sqlalchemy.orm import Session

from app.models.article_comment import ArticleComment
from app.schemas.article_comment import ArticleCommentCreate


def get_comments(db: Session, article_id: int) -> list[ArticleComment]:
    """Return all comments for an article ordered by created_at ascending (oldest first)."""
    return (
        db.query(ArticleComment)
        .filter(ArticleComment.article_id == article_id)
        .order_by(ArticleComment.created_at.asc())
        .all()
    )


def create_comment(
    db: Session,
    article_id: int,
    data: ArticleCommentCreate,
    author_id: int,
) -> ArticleComment:
    """Create and persist a new ArticleComment, then return the refreshed instance."""
    comment = ArticleComment(
        content=data.content,
        article_id=article_id,
        author_id=author_id,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment


def delete_comment(db: Session, comment: ArticleComment) -> None:
    """Delete the given comment from the database."""
    db.delete(comment)
    db.commit()
