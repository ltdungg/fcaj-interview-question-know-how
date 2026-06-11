"""
Property-based tests for leaderboard_service.
Feature: interview-knowhow-features
"""

from datetime import datetime, timezone

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Import Base and ALL models so Base.metadata knows every table
from app.database import Base
from app.models.user import User, UserRole, UserLevel
from app.models.article import Article  # noqa: F401 — needed for Base.metadata
from app.models.article_comment import ArticleComment  # noqa: F401 — needed for Base.metadata
from app.models.vote import Vote  # noqa: F401 — needed for Base.metadata
from app.models.question import Question  # noqa: F401 — needed for Base.metadata
from app.models.answer import Answer  # noqa: F401 — needed for Base.metadata

from app.services.leaderboard_service import get_leaderboard


# ---------------------------------------------------------------------------
# Helpers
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


def make_user(
    db,
    email_suffix: str = "",
    reputation_score: int = 0,
    full_name: str = "Test User",
) -> User:
    """Create and persist a User, return the refreshed instance."""
    user = User(
        email=f"user{email_suffix}@example.com",
        hashed_password="hashed",
        full_name=full_name,
        reputation_score=reputation_score,
        role=UserRole.MEMBER,
        level=UserLevel.JUNIOR,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Property 23: Leaderboard Sorted by Reputation Descending
# Feature: interview-knowhow-features, Property 23: Leaderboard Sorted by Reputation Descending
# ---------------------------------------------------------------------------


@given(
    scores=st.lists(
        st.integers(min_value=0, max_value=10_000),
        min_size=1,
        max_size=20,
    )
)
@settings(max_examples=100)
def test_leaderboard_sorted_by_reputation_descending(scores):
    # Feature: interview-knowhow-features, Property 23: Leaderboard Sorted by Reputation Descending
    """
    For any set of N users with random reputation_score values, the leaderboard
    must return them in descending order of reputation_score.

    Validates: Requirements 7.1
    """
    db = make_session()
    try:
        for i, score in enumerate(scores):
            make_user(db, email_suffix=f"_p23_{i}", reputation_score=score)

        entries = get_leaderboard(db, limit=len(scores) + 1)

        # Verify descending order
        for i in range(len(entries) - 1):
            assert entries[i].reputation_score >= entries[i + 1].reputation_score, (
                f"Leaderboard not sorted descending at position {i}: "
                f"entries[{i}].reputation_score={entries[i].reputation_score} < "
                f"entries[{i+1}].reputation_score={entries[i+1].reputation_score}"
            )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 24: Leaderboard Entry Contains All Required Fields
# Feature: interview-knowhow-features, Property 24: Leaderboard Entry Contains All Required Fields
# ---------------------------------------------------------------------------

_name_strategy = st.text(
    min_size=1,
    max_size=50,
    alphabet=st.characters(whitelist_categories=("Ll", "Lu", "Zs")),
)


@given(
    n_users=st.integers(min_value=1, max_value=10),
    scores=st.lists(
        st.integers(min_value=0, max_value=10_000),
        min_size=1,
        max_size=10,
    ),
)
@settings(max_examples=100)
def test_leaderboard_entry_contains_all_required_fields(n_users, scores):
    # Feature: interview-knowhow-features, Property 24: Leaderboard Entry Contains All Required Fields
    """
    For any user appearing in the leaderboard, their entry must contain all
    required fields and those fields must be non-null (except avatar_url which
    is Optional).

    Required fields: rank, id, full_name, reputation_score, role, level,
                     questions_count, answers_count, articles_count.

    Validates: Requirements 7.3
    """
    db = make_session()
    try:
        count = min(n_users, len(scores))
        if count == 0:
            return

        for i in range(count):
            make_user(
                db,
                email_suffix=f"_p24_{i}",
                reputation_score=scores[i],
                full_name=f"User Number {i}",
            )

        entries = get_leaderboard(db, limit=count + 1)

        assert len(entries) > 0, "Expected at least one leaderboard entry"

        for entry in entries:
            # rank must be a positive integer
            assert entry.rank is not None, "rank must not be None"
            assert isinstance(entry.rank, int), f"rank must be int, got {type(entry.rank)}"
            assert entry.rank >= 1, f"rank must be >= 1, got {entry.rank}"

            # id must be present
            assert entry.id is not None, "id must not be None"
            assert isinstance(entry.id, int), f"id must be int, got {type(entry.id)}"

            # full_name must be a non-empty string
            assert entry.full_name is not None, "full_name must not be None"
            assert isinstance(entry.full_name, str), (
                f"full_name must be str, got {type(entry.full_name)}"
            )
            assert len(entry.full_name) > 0, "full_name must not be empty"

            # avatar_url is Optional — no non-null assertion

            # reputation_score must be a non-negative integer
            assert entry.reputation_score is not None, "reputation_score must not be None"
            assert isinstance(entry.reputation_score, int), (
                f"reputation_score must be int, got {type(entry.reputation_score)}"
            )
            assert entry.reputation_score >= 0, (
                f"reputation_score must be >= 0, got {entry.reputation_score}"
            )

            # role must be present and a valid UserRole
            assert entry.role is not None, "role must not be None"
            assert entry.role in UserRole.__members__.values(), (
                f"role must be a valid UserRole, got {entry.role}"
            )

            # level must be present and a valid UserLevel
            assert entry.level is not None, "level must not be None"
            assert entry.level in UserLevel.__members__.values(), (
                f"level must be a valid UserLevel, got {entry.level}"
            )

            # counts must be non-negative integers
            for field_name, value in [
                ("questions_count", entry.questions_count),
                ("answers_count", entry.answers_count),
                ("articles_count", entry.articles_count),
            ]:
                assert value is not None, f"{field_name} must not be None"
                assert isinstance(value, int), (
                    f"{field_name} must be int, got {type(value)}"
                )
                assert value >= 0, f"{field_name} must be >= 0, got {value}"
    finally:
        db.close()
