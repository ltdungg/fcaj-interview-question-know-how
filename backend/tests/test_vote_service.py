"""
Property-based tests for vote_service (article voting).
Feature: interview-knowhow-features
"""

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Import Base and ALL models so Base.metadata knows every table
from app.database import Base
from app.models.user import User
from app.models.article import Article
from app.models.article_comment import ArticleComment  # noqa: F401 — needed for Base.metadata
from app.models.vote import Vote
from app.models.question import Question
from app.models.answer import Answer

from app.services.vote_service import vote_question, vote_answer, vote_article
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


def make_article(db, author_id: int, likes_count: int = 0) -> Article:
    """Helper: create and persist an Article, return the refreshed instance."""
    article = Article(
        title="Test Article Title For Voting",
        content="x" * 100,
        tags="tag1",
        author_id=author_id,
        likes_count=likes_count,
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    return article


def make_question(db, author_id: int, likes_count: int = 0) -> Question:
    """Helper: create and persist a Question, return the refreshed instance."""
    from app.models.question import RoleCategory
    from app.models.user import UserLevel
    question = Question(
        title="Test Question Title For Voting",
        content="Question content here",
        role_category=RoleCategory.BACKEND,
        level=UserLevel.JUNIOR,
        tags="tag1",
        author_id=author_id,
        likes_count=likes_count,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


def make_answer(db, author_id: int, question_id: int, likes_count: int = 0) -> Answer:
    """Helper: create and persist an Answer, return the refreshed instance."""
    answer = Answer(
        content="Answer content here",
        author_id=author_id,
        question_id=question_id,
        likes_count=likes_count,
    )
    db.add(answer)
    db.commit()
    db.refresh(answer)
    return answer


# ---------------------------------------------------------------------------
# Property 16: Article Upvote Updates Vote Count and Reputation
# Feature: interview-knowhow-features, Property 16: Article Upvote Updates Vote Count and Reputation
# ---------------------------------------------------------------------------


@given(
    initial_likes=st.integers(min_value=0, max_value=100),
    initial_reputation=st.integers(min_value=0, max_value=1000),
)
@settings(max_examples=50)
def test_article_upvote_updates_vote_count_and_reputation(initial_likes, initial_reputation):
    # Feature: interview-knowhow-features, Property 16: Article Upvote Updates Vote Count and Reputation
    """
    For any article and any authenticated voter who is not the article's author,
    submitting an upvote must increase the article's likes_count by 1 and
    increase the author's reputation_score by 5.

    Validates: Requirements 4.1
    """
    db = make_session()
    try:
        author = make_user(db, email_suffix="_p16_author", initial_score=initial_reputation)
        voter = make_user(db, email_suffix="_p16_voter", initial_score=0)
        article = make_article(db, author_id=author.id, likes_count=initial_likes)

        vote_article(db, article.id, voter.id, 1)

        db.refresh(article)
        db.refresh(author)

        assert article.likes_count == initial_likes + 1, (
            f"Expected likes_count={initial_likes + 1}, got {article.likes_count}"
        )
        assert author.reputation_score == initial_reputation + reputation_service.ARTICLE_UPVOTE, (
            f"Expected reputation_score={initial_reputation + reputation_service.ARTICLE_UPVOTE}, "
            f"got {author.reputation_score}"
        )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 17: Article Downvote Updates Vote Count and Reputation
# Feature: interview-knowhow-features, Property 17: Article Downvote Updates Vote Count and Reputation
# ---------------------------------------------------------------------------


@given(
    initial_likes=st.integers(min_value=0, max_value=100),
    initial_reputation=st.integers(min_value=0, max_value=1000),
)
@settings(max_examples=50)
def test_article_downvote_updates_vote_count_and_reputation(initial_likes, initial_reputation):
    # Feature: interview-knowhow-features, Property 17: Article Downvote Updates Vote Count and Reputation
    """
    For any article and any authenticated voter who is not the article's author,
    submitting a downvote must decrease the article's likes_count by 1 and
    decrease the author's reputation_score by 2 (subject to the floor of 0).

    Validates: Requirements 4.2
    """
    db = make_session()
    try:
        author = make_user(db, email_suffix="_p17_author", initial_score=initial_reputation)
        voter = make_user(db, email_suffix="_p17_voter", initial_score=0)
        article = make_article(db, author_id=author.id, likes_count=initial_likes)

        vote_article(db, article.id, voter.id, -1)

        db.refresh(article)
        db.refresh(author)

        assert article.likes_count == initial_likes - 1, (
            f"Expected likes_count={initial_likes - 1}, got {article.likes_count}"
        )
        expected_reputation = max(0, initial_reputation + reputation_service.ARTICLE_DOWNVOTE)
        assert author.reputation_score == expected_reputation, (
            f"Expected reputation_score={expected_reputation}, got {author.reputation_score}"
        )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 18: Same-Direction Vote Cancels
# Feature: interview-knowhow-features, Property 18: Same-Direction Vote Cancels
# ---------------------------------------------------------------------------


@given(
    initial_likes=st.integers(min_value=0, max_value=100),
    initial_reputation=st.integers(min_value=0, max_value=1000),
    vote_value=st.sampled_from([1, -1]),
)
@settings(max_examples=50)
def test_same_direction_vote_cancels(initial_likes, initial_reputation, vote_value):
    # Feature: interview-knowhow-features, Property 18: Same-Direction Vote Cancels
    """
    For any article and voter, voting twice in the same direction must cancel
    the vote — the article's likes_count and the author's reputation_score must
    return to their pre-vote values.

    Validates: Requirements 4.3
    """
    db = make_session()
    try:
        author = make_user(db, email_suffix="_p18_author", initial_score=initial_reputation)
        voter = make_user(db, email_suffix="_p18_voter", initial_score=0)
        article = make_article(db, author_id=author.id, likes_count=initial_likes)

        # First vote
        vote_article(db, article.id, voter.id, vote_value)
        # Second vote in the same direction — should cancel
        vote_article(db, article.id, voter.id, vote_value)

        db.refresh(article)
        db.refresh(author)

        assert article.likes_count == initial_likes, (
            f"Expected likes_count to return to {initial_likes} after cancel, "
            f"got {article.likes_count}"
        )
        assert author.reputation_score == initial_reputation, (
            f"Expected reputation_score to return to {initial_reputation} after cancel, "
            f"got {author.reputation_score}"
        )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 25: Vote Record Has Exactly One Non-Null FK
# Feature: interview-knowhow-features, Property 25: Vote Record Has Exactly One Non-Null FK
# ---------------------------------------------------------------------------


@given(
    vote_value=st.sampled_from([1, -1]),
)
@settings(max_examples=30)
def test_vote_record_has_exactly_one_non_null_fk_question(vote_value):
    # Feature: interview-knowhow-features, Property 25: Vote Record Has Exactly One Non-Null FK
    """
    After voting on a question, the created Vote record must have exactly one
    of question_id, answer_id, article_id non-null.

    Validates: Requirements 9.2
    """
    db = make_session()
    try:
        author = make_user(db, email_suffix="_p25q_author", initial_score=0)
        voter = make_user(db, email_suffix="_p25q_voter", initial_score=0)
        question = make_question(db, author_id=author.id)

        vote_question(db, question.id, voter.id, vote_value)

        vote_record = (
            db.query(Vote)
            .filter(Vote.user_id == voter.id, Vote.question_id == question.id)
            .first()
        )
        assert vote_record is not None, "Vote record not found after vote_question"

        non_null_fks = sum([
            vote_record.question_id is not None,
            vote_record.answer_id is not None,
            vote_record.article_id is not None,
        ])
        assert non_null_fks == 1, (
            f"Expected exactly 1 non-null FK, got {non_null_fks}: "
            f"question_id={vote_record.question_id}, "
            f"answer_id={vote_record.answer_id}, "
            f"article_id={vote_record.article_id}"
        )
    finally:
        db.close()


@given(
    vote_value=st.sampled_from([1, -1]),
)
@settings(max_examples=30)
def test_vote_record_has_exactly_one_non_null_fk_answer(vote_value):
    # Feature: interview-knowhow-features, Property 25: Vote Record Has Exactly One Non-Null FK
    """
    After voting on an answer, the created Vote record must have exactly one
    of question_id, answer_id, article_id non-null.

    Validates: Requirements 9.2
    """
    db = make_session()
    try:
        author = make_user(db, email_suffix="_p25a_author", initial_score=0)
        voter = make_user(db, email_suffix="_p25a_voter", initial_score=0)
        question = make_question(db, author_id=author.id)
        answer = make_answer(db, author_id=author.id, question_id=question.id)

        vote_answer(db, answer.id, voter.id, vote_value)

        vote_record = (
            db.query(Vote)
            .filter(Vote.user_id == voter.id, Vote.answer_id == answer.id)
            .first()
        )
        assert vote_record is not None, "Vote record not found after vote_answer"

        non_null_fks = sum([
            vote_record.question_id is not None,
            vote_record.answer_id is not None,
            vote_record.article_id is not None,
        ])
        assert non_null_fks == 1, (
            f"Expected exactly 1 non-null FK, got {non_null_fks}: "
            f"question_id={vote_record.question_id}, "
            f"answer_id={vote_record.answer_id}, "
            f"article_id={vote_record.article_id}"
        )
    finally:
        db.close()


@given(
    vote_value=st.sampled_from([1, -1]),
)
@settings(max_examples=30)
def test_vote_record_has_exactly_one_non_null_fk_article(vote_value):
    # Feature: interview-knowhow-features, Property 25: Vote Record Has Exactly One Non-Null FK
    """
    After voting on an article, the created Vote record must have exactly one
    of question_id, answer_id, article_id non-null.

    Validates: Requirements 9.2
    """
    db = make_session()
    try:
        author = make_user(db, email_suffix="_p25ar_author", initial_score=0)
        voter = make_user(db, email_suffix="_p25ar_voter", initial_score=0)
        article = make_article(db, author_id=author.id)

        vote_article(db, article.id, voter.id, vote_value)

        vote_record = (
            db.query(Vote)
            .filter(Vote.user_id == voter.id, Vote.article_id == article.id)
            .first()
        )
        assert vote_record is not None, "Vote record not found after vote_article"

        non_null_fks = sum([
            vote_record.question_id is not None,
            vote_record.answer_id is not None,
            vote_record.article_id is not None,
        ])
        assert non_null_fks == 1, (
            f"Expected exactly 1 non-null FK, got {non_null_fks}: "
            f"question_id={vote_record.question_id}, "
            f"answer_id={vote_record.answer_id}, "
            f"article_id={vote_record.article_id}"
        )
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Property 26: Vote Type Is Always 1 or -1
# Feature: interview-knowhow-features, Property 26: Vote Type Is Always 1 or -1
# ---------------------------------------------------------------------------


@given(
    vote_values=st.lists(
        st.sampled_from([1, -1]),
        min_size=1,
        max_size=10,
    ),
)
@settings(max_examples=50)
def test_vote_type_is_always_1_or_minus_1(vote_values):
    # Feature: interview-knowhow-features, Property 26: Vote Type Is Always 1 or -1
    """
    For any sequence of vote operations (question, answer, article), all Vote
    records in the database must have vote_type in (1, -1).

    Validates: Requirements 9.3
    """
    db = make_session()
    try:
        # Create a shared author and multiple voters (one per vote to avoid cancellation)
        author = make_user(db, email_suffix="_p26_author", initial_score=100)
        question = make_question(db, author_id=author.id)
        answer = make_answer(db, author_id=author.id, question_id=question.id)
        article = make_article(db, author_id=author.id)

        # Cycle through question/answer/article votes with separate voters
        targets = ["question", "answer", "article"]
        for i, value in enumerate(vote_values):
            voter = make_user(db, email_suffix=f"_p26_voter{i}", initial_score=0)
            target = targets[i % len(targets)]
            if target == "question":
                vote_question(db, question.id, voter.id, value)
            elif target == "answer":
                vote_answer(db, answer.id, voter.id, value)
            else:
                vote_article(db, article.id, voter.id, value)

        # Assert all Vote records have vote_type in (1, -1)
        all_votes = db.query(Vote).all()
        for v in all_votes:
            assert v.vote_type in (1, -1), (
                f"Vote id={v.id} has invalid vote_type={v.vote_type}; "
                f"expected 1 or -1"
            )
    finally:
        db.close()
