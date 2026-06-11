from sqlalchemy.orm import Session

from app.models.article import Article
from app.models.article_comment import ArticleComment
from app.schemas.article import ArticleCreate, ArticleUpdate
from app.services import reputation_service


def _populate_comments_count(db: Session, article: Article) -> Article:
    """Populate the transient comments_count attribute on an Article instance."""
    article.comments_count = (
        db.query(ArticleComment)
        .filter(ArticleComment.article_id == article.id)
        .count()
    )
    return article


def get_articles(
    db: Session,
    search: str | None = None,
    tag: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> list[Article]:
    """Return a paginated list of articles, newest first.

    Supports optional case-insensitive search on title/content and
    a substring tag filter. Each returned article has ``comments_count``
    populated.
    """
    query = db.query(Article)

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            Article.title.ilike(search_term) | Article.content.ilike(search_term)
        )

    if tag:
        tag_term = f"%{tag}%"
        query = query.filter(Article.tags.like(tag_term))

    offset = (page - 1) * page_size
    articles = (
        query.order_by(Article.created_at.desc())
        .offset(offset)
        .limit(page_size)
        .all()
    )

    for article in articles:
        _populate_comments_count(db, article)

    return articles


def get_article_by_id(db: Session, article_id: int) -> Article | None:
    """Return a single article with ``comments_count`` populated, or None."""
    article = db.query(Article).filter(Article.id == article_id).first()
    if article:
        _populate_comments_count(db, article)
    return article


def create_article(db: Session, data: ArticleCreate, author_id: int) -> Article:
    """Create a new article and award reputation points to the author."""
    db_article = Article(**data.model_dump(), author_id=author_id)
    db.add(db_article)
    db.commit()
    db.refresh(db_article)
    db_article.comments_count = 0

    reputation_service.add_points(db, author_id, reputation_service.ARTICLE_POST)

    return db_article


def update_article(db: Session, article: Article, data: ArticleUpdate) -> Article:
    """Update non-None fields from ``ArticleUpdate`` and persist the changes."""
    update_data = data.model_dump(exclude_none=True)
    for field, value in update_data.items():
        setattr(article, field, value)

    db.commit()
    db.refresh(article)
    _populate_comments_count(db, article)

    return article


def delete_article(db: Session, article: Article, author_id: int) -> None:
    """Delete an article (cascade removes comments and votes) and deduct reputation."""
    db.delete(article)
    db.commit()

    reputation_service.add_points(db, author_id, reputation_service.ARTICLE_DELETE)
