"""
Property-based tests for reputation_service.
Feature: interview-knowhow-features
"""

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.models.user import User
from app.services.reputation_service import add_points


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


# ---------------------------------------------------------------------------
# Property 22: Reputation Score Never Goes Below Zero
# Feature: interview-knowhow-features, Property 22: Reputation Score Never Goes Below Zero
# ---------------------------------------------------------------------------


@given(
    initial_score=st.integers(min_value=0, max_value=1000),
    deltas=st.lists(st.integers(min_value=-100, max_value=-1), min_size=1, max_size=50),
)
@settings(max_examples=100)
def test_reputation_score_never_goes_below_zero(initial_score, deltas):
    # Feature: interview-knowhow-features, Property 22: Reputation Score Never Goes Below Zero
    """
    For any user with any initial reputation score and any sequence of negative
    add_points calls, reputation_score must never go below zero.

    Validates: Requirements 6.2
    """
    db = make_session()
    try:
        # Create a user with the given initial reputation score
        user = User(
            email=f"test_{initial_score}@example.com",
            hashed_password="hashed",
            full_name="Test User",
            reputation_score=initial_score,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        user_id = user.id

        # Apply each negative delta and assert the floor invariant after each call
        for delta in deltas:
            add_points(db, user_id, delta)
            db.refresh(user)
            assert user.reputation_score >= 0, (
                f"reputation_score went below zero: {user.reputation_score} "
                f"(initial={initial_score}, delta={delta})"
            )
    finally:
        db.close()
