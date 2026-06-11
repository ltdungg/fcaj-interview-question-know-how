"""
Property-based tests for Pydantic schema validation.
Feature: interview-knowhow-features
"""

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st
from pydantic import ValidationError

from app.schemas.article import ArticleCreate
from app.schemas.article_comment import ArticleCommentCreate

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

VALID_CONTENT = "A" * 100  # exactly 100 chars — minimum valid content
VALID_TITLE = "Valid Title Here"  # 16 chars — within 10–200
VALID_TAGS = "python,fastapi"  # 2 tags — within 1–10


def _make_tags_string(n: int) -> str:
    """Build a comma-separated tag string with exactly n non-empty tags."""
    return ",".join(f"tag{i}" for i in range(n))


# ---------------------------------------------------------------------------
# Property 2: Article Title Length Validation
# Feature: interview-knowhow-features, Property 2: Article Title Length Validation
# ---------------------------------------------------------------------------


@given(title=st.text(min_size=10, max_size=200))
@settings(max_examples=100)
def test_article_create_accepts_valid_title(title):
    # Feature: interview-knowhow-features, Property 2: Article Title Length Validation
    """ArticleCreate must accept any title whose length is between 10 and 200 chars."""
    article = ArticleCreate(title=title, content=VALID_CONTENT, tags=VALID_TAGS)
    assert article.title == title


@given(title=st.text(max_size=9))
@settings(max_examples=100)
def test_article_create_rejects_title_too_short(title):
    # Feature: interview-knowhow-features, Property 2: Article Title Length Validation
    """ArticleCreate must reject any title shorter than 10 characters."""
    with pytest.raises(ValidationError):
        ArticleCreate(title=title, content=VALID_CONTENT, tags=VALID_TAGS)


@given(title=st.text(min_size=201))
@settings(max_examples=100)
def test_article_create_rejects_title_too_long(title):
    # Feature: interview-knowhow-features, Property 2: Article Title Length Validation
    """ArticleCreate must reject any title longer than 200 characters."""
    with pytest.raises(ValidationError):
        ArticleCreate(title=title, content=VALID_CONTENT, tags=VALID_TAGS)


# ---------------------------------------------------------------------------
# Property 3: Article Content Length Validation
# Feature: interview-knowhow-features, Property 3: Article Content Length Validation
# ---------------------------------------------------------------------------


@given(content=st.text(min_size=100))
@settings(max_examples=100)
def test_article_create_accepts_valid_content(content):
    # Feature: interview-knowhow-features, Property 3: Article Content Length Validation
    """ArticleCreate must accept any content with at least 100 characters."""
    article = ArticleCreate(title=VALID_TITLE, content=content, tags=VALID_TAGS)
    assert article.content == content


@given(content=st.text(max_size=99))
@settings(max_examples=100)
def test_article_create_rejects_content_too_short(content):
    # Feature: interview-knowhow-features, Property 3: Article Content Length Validation
    """ArticleCreate must reject any content shorter than 100 characters."""
    with pytest.raises(ValidationError):
        ArticleCreate(title=VALID_TITLE, content=content, tags=VALID_TAGS)


# ---------------------------------------------------------------------------
# Property 5: Tag Count Limit
# Feature: interview-knowhow-features, Property 5: Tag Count Limit
# ---------------------------------------------------------------------------


@given(n=st.integers(min_value=1, max_value=10))
@settings(max_examples=100)
def test_article_create_accepts_valid_tag_count(n):
    # Feature: interview-knowhow-features, Property 5: Tag Count Limit
    """ArticleCreate must accept tag strings containing between 1 and 10 tags."""
    tags = _make_tags_string(n)
    article = ArticleCreate(title=VALID_TITLE, content=VALID_CONTENT, tags=tags)
    assert article.tags == tags


def test_article_create_rejects_zero_tags():
    # Feature: interview-knowhow-features, Property 5: Tag Count Limit
    """ArticleCreate must reject a tag string that resolves to 0 non-empty tags."""
    # An empty string or whitespace-only string produces 0 tags after stripping
    with pytest.raises(ValidationError):
        ArticleCreate(title=VALID_TITLE, content=VALID_CONTENT, tags="")


@given(n=st.integers(min_value=11, max_value=50))
@settings(max_examples=100)
def test_article_create_rejects_too_many_tags(n):
    # Feature: interview-knowhow-features, Property 5: Tag Count Limit
    """ArticleCreate must reject tag strings containing more than 10 tags."""
    tags = _make_tags_string(n)
    with pytest.raises(ValidationError):
        ArticleCreate(title=VALID_TITLE, content=VALID_CONTENT, tags=tags)


# ---------------------------------------------------------------------------
# Property 20: Comment Length Validation
# Feature: interview-knowhow-features, Property 20: Comment Length Validation
# ---------------------------------------------------------------------------


@given(content=st.text(min_size=1, max_size=2000))
@settings(max_examples=100)
def test_comment_create_accepts_valid_content(content):
    # Feature: interview-knowhow-features, Property 20: Comment Length Validation
    """ArticleCommentCreate must accept any content between 1 and 2000 characters."""
    comment = ArticleCommentCreate(content=content)
    assert comment.content == content


def test_comment_create_rejects_empty_content():
    # Feature: interview-knowhow-features, Property 20: Comment Length Validation
    """ArticleCommentCreate must reject an empty string (0 chars)."""
    with pytest.raises(ValidationError):
        ArticleCommentCreate(content="")


@given(content=st.text(min_size=2001))
@settings(max_examples=100)
def test_comment_create_rejects_content_too_long(content):
    # Feature: interview-knowhow-features, Property 20: Comment Length Validation
    """ArticleCommentCreate must reject content longer than 2000 characters."""
    with pytest.raises(ValidationError):
        ArticleCommentCreate(content=content)
