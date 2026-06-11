"""
Property-based tests for article_service.
Feature: interview-knowhow-features
"""

from datetime import datetime, timezone, timedelta

import pytest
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

from app.schemas.article import ArticleCreate
from app.services.article_service import (
    create_article,
    delete_article,
    get_article_by_id,
    get_articles,
)
from app.services import reputation_service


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


def make_user(db, email_suffix: str = "", initial_score: int = 0) -> User:
    """Helper: create and persist a User, return the refreshed instance."""
    user = User(
        email=f"user{email_suffix}@example.com",
        hashed_password="hashed",
        full_name="Test User",
        reputation_score=initial_score,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def make_article_create(title: str, content: str, tags: str) -> ArticleCreate:
    """Helper: build an ArticleCreate schema object."""
    return ArticleCreate(title=title, content=content, tags=tags)


# ---------------------------------------------------------------------------
# Property 7: Article List Sorted Newest First
# Feature: interview-knowhow-features, Property 7: Article List Sorted Newest First
# ---------------------------------------------------------------------------


@given(
    n=st.integers(min_value=1, max_value=20),
    offsets=st.lists(
        st.integers(min_value=0, max_value=10_000_000),
        min_size=1,
        max_size=20,
    ),
)
@settings(max_examples=50)
def test_article_list_sorted_newest_first(n, offsets):
    # Feature: interview-knowhow-features, Property 7: Article List Sorted Newest First
    """
    For any set of articles with random created_at values, get_articles()
    must return them in descending created_at order.

    Validates: Requirements 2.1
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix="_p7")

        base_time = datetime(2020, 1, 1, tzinfo=timezone.utc)
        # Use min(n, len(offsets)) articles to avoid index errors
        count = min(n, len(offsets))
        if count == 0:
            return

        for i in range(count):
            article = Article(
                title=f"Article Title Number {i} for ordering test",
                content="x" * 100,
                tags="tag1",
                author_id=user.id,
                created_at=base_time + timedelta(seconds=offsets[i]),
            )
            db.add(article)
        db.commit()

        results = get_articles(db)

        for i in range(len(results) - 1):
            assert results[i].created_at >= results[i + 1].created_at, (
                f"Articles not sorted newest first: "
                f"results[{i}].created_at={results[i].created_at} < "
                f"results[{i+1}].created_at={results[i+1].created_at}"
            )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 8: Search Returns Only Matching Articles
# Feature: interview-knowhow-features, Property 8: Search Returns Only Matching Articles
# ---------------------------------------------------------------------------

# Use only letters to avoid regex/SQL special characters in the search query
_alpha_text = st.text(
    min_size=1,
    max_size=20,
    alphabet=st.characters(whitelist_categories=("Ll", "Lu")),
)


@given(
    query=_alpha_text,
    n_matching=st.integers(min_value=0, max_value=5),
    n_non_matching=st.integers(min_value=0, max_value=5),
)
@settings(max_examples=50)
def test_search_returns_only_matching_articles(query, n_matching, n_non_matching):
    # Feature: interview-knowhow-features, Property 8: Search Returns Only Matching Articles
    """
    For any search query, get_articles(db, search=query) must return exactly
    the articles whose title or content contains the query (case-insensitive),
    and must not omit any matching article.

    Validates: Requirements 2.2
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix="_p8")

        matching_ids = set()
        non_matching_ids = set()

        # Insert matching articles — embed query in title
        for i in range(n_matching):
            # Build a title that definitely contains the query and is 10–200 chars
            raw_title = f"MATCH{i}{query}PADDING"
            if len(raw_title) < 10:
                raw_title = raw_title + "X" * (10 - len(raw_title))
            title = raw_title[:200]
            article = Article(
                title=title,
                content="1" * 100,  # digits only — won't interfere with alpha query
                tags="tag1",
                author_id=user.id,
            )
            db.add(article)
            db.flush()
            matching_ids.add(article.id)

        # Insert non-matching articles.
        # Use digit-only title and content so they can never contain an alpha query.
        # The query strategy only generates letters (Ll/Lu), so digits are safe.
        for i in range(n_non_matching):
            # Title: 10 digits + index, content: 100 digits
            title = str(i).zfill(10)  # e.g. "0000000000"
            content = "0" * 100
            # Double-check: if the query somehow appears (shouldn't with alpha-only query), skip
            if query.lower() in title.lower() or query.lower() in content.lower():
                continue
            article = Article(
                title=title,
                content=content,
                tags="tag1",
                author_id=user.id,
            )
            db.add(article)
            db.flush()
            non_matching_ids.add(article.id)

        db.commit()

        results = get_articles(db, search=query)
        result_ids = {a.id for a in results}

        # All returned articles must contain the query in title or content
        for article in results:
            assert (
                query.lower() in article.title.lower()
                or query.lower() in article.content.lower()
            ), (
                f"Returned article id={article.id} does not contain query '{query}' "
                f"in title='{article.title}' or content"
            )

        # All matching articles must be in the results
        for mid in matching_ids:
            assert mid in result_ids, (
                f"Matching article id={mid} was omitted from search results for query='{query}'"
            )

        # Non-matching articles must NOT be in the results
        for nid in non_matching_ids:
            assert nid not in result_ids, (
                f"Non-matching article id={nid} was incorrectly included in results for query='{query}'"
            )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 9: Tag Filter Returns Only Tagged Articles
# Feature: interview-knowhow-features, Property 9: Tag Filter Returns Only Tagged Articles
# ---------------------------------------------------------------------------

_tag_text = st.text(
    min_size=3,
    max_size=15,
    alphabet="abcdefghijklmnopqrstuvwxyz",
)


@given(
    filter_tag=_tag_text,
    n_tagged=st.integers(min_value=0, max_value=5),
    n_untagged=st.integers(min_value=0, max_value=5),
)
@settings(max_examples=50)
def test_tag_filter_returns_only_tagged_articles(filter_tag, n_tagged, n_untagged):
    # Feature: interview-knowhow-features, Property 9: Tag Filter Returns Only Tagged Articles
    """
    For any tag filter, get_articles(db, tag=filter_tag) must return exactly
    the articles whose tags field contains filter_tag, and must not omit any.

    Validates: Requirements 2.3
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix="_p9")

        tagged_ids = set()
        untagged_ids = set()

        # Insert tagged articles
        for i in range(n_tagged):
            article = Article(
                title=f"Tagged article number {i} with filter tag",
                content="c" * 100,
                tags=f"{filter_tag},othertag",
                author_id=user.id,
            )
            db.add(article)
            db.flush()
            tagged_ids.add(article.id)

        # Insert untagged articles — use a tag that cannot contain filter_tag
        # Use "zzz" as a safe tag that won't match any lowercase alpha filter_tag
        # unless filter_tag happens to be "zzz" — handle that edge case
        safe_tag = "unrelated"
        if filter_tag == safe_tag:
            safe_tag = "differenttag"

        for i in range(n_untagged):
            if filter_tag not in safe_tag:
                article = Article(
                    title=f"Untagged article number {i} without filter tag",
                    content="c" * 100,
                    tags=safe_tag,
                    author_id=user.id,
                )
                db.add(article)
                db.flush()
                untagged_ids.add(article.id)

        db.commit()

        results = get_articles(db, tag=filter_tag)
        result_ids = {a.id for a in results}

        # All returned articles must contain the filter_tag in their tags
        for article in results:
            assert filter_tag in (article.tags or ""), (
                f"Returned article id={article.id} tags='{article.tags}' "
                f"does not contain filter_tag='{filter_tag}'"
            )

        # All tagged articles must be in the results
        for tid in tagged_ids:
            assert tid in result_ids, (
                f"Tagged article id={tid} was omitted from tag filter results for tag='{filter_tag}'"
            )

        # Untagged articles must NOT be in the results
        for uid in untagged_ids:
            assert uid not in result_ids, (
                f"Untagged article id={uid} was incorrectly included in results for tag='{filter_tag}'"
            )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 10: Pagination Respects page_size
# Feature: interview-knowhow-features, Property 10: Pagination Respects page_size
# ---------------------------------------------------------------------------


@given(
    page_size=st.integers(min_value=1, max_value=100),
    n_articles=st.integers(min_value=0, max_value=50),
)
@settings(max_examples=50)
def test_pagination_respects_page_size(page_size, n_articles):
    # Feature: interview-knowhow-features, Property 10: Pagination Respects page_size
    """
    For any page_size in [1, 100] and any number of articles, the first page
    of results must contain at most page_size articles.

    Validates: Requirements 2.4
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix="_p10")

        for i in range(n_articles):
            article = Article(
                title=f"Pagination test article number {i} here",
                content="c" * 100,
                tags="tag1",
                author_id=user.id,
            )
            db.add(article)
        db.commit()

        results = get_articles(db, page=1, page_size=page_size)

        assert len(results) <= page_size, (
            f"Expected at most {page_size} results, got {len(results)}"
        )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 6: Reputation Score on Article Create/Delete
# Feature: interview-knowhow-features, Property 6: Reputation Score on Article Create/Delete
# ---------------------------------------------------------------------------


@given(
    initial_score=st.integers(min_value=0, max_value=1000),
)
@settings(max_examples=50)
def test_reputation_score_on_article_create_delete(initial_score):
    # Feature: interview-knowhow-features, Property 6: Reputation Score on Article Create/Delete
    """
    For any user with any initial reputation score:
    - Creating an article increases their score by exactly 10.
    - Deleting that article decreases their score by 10 (floor at 0),
      returning to max(0, initial_score).

    Validates: Requirements 1.7, 3.5
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix=f"_p6_{initial_score}", initial_score=initial_score)
        user_id = user.id

        # Create article
        data = ArticleCreate(
            title="Reputation test article title here",
            content="c" * 100,
            tags="tag1",
        )
        article = create_article(db, data, user_id)

        db.refresh(user)
        expected_after_create = initial_score + reputation_service.ARTICLE_POST
        assert user.reputation_score == expected_after_create, (
            f"After create: expected {expected_after_create}, got {user.reputation_score}"
        )

        # Delete article
        delete_article(db, article, user_id)

        db.refresh(user)
        expected_after_delete = max(0, initial_score)
        assert user.reputation_score == expected_after_delete, (
            f"After delete: expected {expected_after_delete}, got {user.reputation_score}"
        )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 1: Article Creation Round-Trip
# Feature: interview-knowhow-features, Property 1: Article Creation Round-Trip
# ---------------------------------------------------------------------------

_title_strategy = st.text(min_size=10, max_size=200)
_content_strategy = st.text(min_size=100)
_tag_name_strategy = st.text(
    min_size=1,
    max_size=15,
    alphabet="abcdefghijklmnopqrstuvwxyz0123456789",
)


@given(
    title=_title_strategy,
    content=_content_strategy,
    n_tags=st.integers(min_value=1, max_value=10),
    tag_names=st.lists(
        _tag_name_strategy,
        min_size=10,
        max_size=10,
    ),
)
@settings(max_examples=50)
def test_article_creation_round_trip(title, content, n_tags, tag_names):
    # Feature: interview-knowhow-features, Property 1: Article Creation Round-Trip
    """
    For any valid article payload, creating an article and then retrieving it
    by ID must return an article with identical title, content, and tags.

    Validates: Requirements 1.1, 1.8
    """
    db = make_session()
    try:
        user = make_user(db, email_suffix="_p1")

        # Build comma-separated tags string from n_tags unique names
        selected_tags = tag_names[:n_tags]
        # Ensure no empty tags after stripping
        selected_tags = [t for t in selected_tags if t.strip()] or ["defaulttag"]
        tags_str = ",".join(selected_tags[:10])

        data = ArticleCreate(title=title, content=content, tags=tags_str)
        created = create_article(db, data, user.id)

        retrieved = get_article_by_id(db, created.id)

        assert retrieved is not None, "get_article_by_id returned None for a just-created article"
        assert retrieved.title == title, (
            f"Title mismatch: expected '{title}', got '{retrieved.title}'"
        )
        assert retrieved.content == content, "Content mismatch after round-trip"
        assert retrieved.tags == tags_str, (
            f"Tags mismatch: expected '{tags_str}', got '{retrieved.tags}'"
        )
    finally:
        db.close()
