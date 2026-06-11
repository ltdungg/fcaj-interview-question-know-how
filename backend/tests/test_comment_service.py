"""
Property-based tests for comment_service.
Feature: interview-knowhow-features
"""

from datetime import datetime, timezone, timedelta

from hypothesis import given, settings
from hypothesis import strategies as st
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Import Base and all models so Base.metadata knows every table
from app.database import Base
from app.models.user import User
from app.models.article import Article
from app.models.article_comment import ArticleComment  # noqa: F401 — needed for Base.metadata
from app.models.vote import Vote  # noqa: F401 — needed for Base.metadata
from app.models.question import Question  # noqa: F401 — needed for Base.metadata
from app.models.answer import Answer  # noqa: F401 — needed for Base.metadata

from app.schemas.article_comment import ArticleCommentCreate
from app.services.comment_service import get_comments, create_comment, delete_comment


# ---------------------------------------------------------------------------
# In-memory SQLite session factory
# ---------------------------------------------------------------------------


def make_session():
    """Create a fresh in-memory SQLite engine and return a session."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return Session()


def make_user(db, email_suffix: str = "") -> User:
    """Helper: create and persist a User, return the refreshed instance."""
    user = User(
        email=f"user{email_suffix}@example.com",
        hashed_password="hashed",
        full_name="Test User",
        reputation_score=0,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def make_article(db, author_id: int) -> Article:
    """Helper: create and persist an Article, return the refreshed instance."""
    article = Article(
        title="Test Article Title For Comments",
        content="x" * 100,
        tags="tag1",
        author_id=author_id,
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    return article


# ---------------------------------------------------------------------------
# Property 21: Comments Sorted Oldest First
# Feature: interview-knowhow-features, Property 21: Comments Sorted Oldest First
# ---------------------------------------------------------------------------


@given(
    offsets=st.lists(
        st.integers(min_value=0, max_value=10_000_000),
        min_size=1,
        max_size=20,
    ),
)
@settings(max_examples=50)
def test_comments_sorted_oldest_first(offsets):
    # Feature: interview-knowhow-features, Property 21: Comments Sorted Oldest First
    """
    For any set of comments with random created_at values, get_comments()
    must return them in ascending created_at order (oldest first).

    Validates: Requirements 5.5
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix="_p21")
        article = make_article(db, author_id=user.id)

        base_time = datetime(2020, 1, 1, tzinfo=timezone.utc)

        for i, offset in enumerate(offsets):
            comment = ArticleComment(
                content=f"Comment number {i} with some content here",
                article_id=article.id,
                author_id=user.id,
                created_at=base_time + timedelta(seconds=offset),
            )
            db.add(comment)
        db.commit()

        results = get_comments(db, article.id)

        assert len(results) == len(offsets), (
            f"Expected {len(offsets)} comments, got {len(results)}"
        )

        for i in range(len(results) - 1):
            assert results[i].created_at <= results[i + 1].created_at, (
                f"Comments not sorted oldest first: "
                f"results[{i}].created_at={results[i].created_at} > "
                f"results[{i+1}].created_at={results[i+1].created_at}"
            )
    finally:
        db.close()
