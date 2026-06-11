# Implementation Plan: Articles & Leaderboard

## Overview

Implement the Articles system (CRUD, voting, comments, tags, Markdown) and Leaderboard feature on top of the existing FastAPI + React + SQLite stack. The plan follows the existing service-layer pattern and introduces a centralized `reputation_service`. Backend is Python/FastAPI; frontend is React + TypeScript.

Property-based tests use **Hypothesis** (Python). Frontend component tests use **React Testing Library**.

---

## Tasks

- [x] 1. Extend Vote model and add Article + ArticleComment models
  - [x] 1.1 Add `article_id` nullable FK column to `backend/app/models/vote.py`
    - Add `article_id = Column(Integer, ForeignKey("articles.id"), nullable=True)` after `answer_id`
    - Add `article = relationship("Article", back_populates="votes")` relationship
    - _Requirements: 9.1, 9.2_

  - [x] 1.2 Create `backend/app/models/article.py` with the `Article` SQLAlchemy model
    - Fields: `id`, `title` (String, indexed), `content` (Text), `tags` (String, comma-separated), `likes_count` (Integer, default 0), `created_at`, `updated_at` (with `onupdate`)
    - Relationships: `author` → User, `comments` → ArticleComment (cascade delete), `votes` → Vote (cascade delete)
    - Add back-reference `articles` to `User` model (`backend/app/models/user.py`)
    - _Requirements: 1.1, 1.5, 1.8, 9.1_

  - [x] 1.3 Create `backend/app/models/article_comment.py` with the `ArticleComment` SQLAlchemy model
    - Fields: `id`, `content` (Text), `created_at`
    - FKs: `author_id` → users, `article_id` → articles
    - Relationships: `author` → User, `article` → Article
    - Add back-reference `article_comments` to `User` model
    - _Requirements: 5.1, 5.2_

  - [x] 1.4 Register new models in `backend/app/models/__init__.py` and `backend/app/main.py`
    - Import `Article`, `ArticleComment` in `__init__.py` so `Base.metadata` picks them up
    - Import them in `main.py` alongside existing model imports
    - _Requirements: 1.1_

- [x] 2. Create Pydantic schemas for Articles, Comments, and Leaderboard
  - [x] 2.1 Create `backend/app/schemas/article.py`
    - `ArticleCreate`: `title` (min 10, max 200), `content` (min 100), `tags` (str, comma-separated); add `@field_validator` for tag count ≤ 10
    - `ArticleUpdate`: same fields, all optional
    - `ArticleResponse`: full article with author (`UserResponse`), `likes_count`, `comments_count`, `created_at`, `updated_at`
    - `ArticleListResponse`: same as `ArticleResponse` but with `summary` field (content truncated to 200 chars)
    - _Requirements: 1.3, 1.4, 1.6, 2.5, 2.7_

  - [x] 2.2 Create `backend/app/schemas/article_comment.py`
    - `ArticleCommentCreate`: `content` (min 1, max 2000)
    - `ArticleCommentResponse`: `id`, `content`, `created_at`, `author` (`UserResponse`)
    - _Requirements: 5.1, 5.2_

  - [x] 2.3 Create `backend/app/schemas/leaderboard.py`
    - `LeaderboardEntry`: `rank`, `id`, `full_name`, `avatar_url`, `reputation_score`, `role`, `level`, `questions_count`, `answers_count`, `articles_count`
    - `LeaderboardResponse`: `entries: List[LeaderboardEntry]`, `period: str`
    - _Requirements: 7.3_

  - [x] 2.4 Write property tests for schema validation (Hypothesis)
    - **Property 2: Article Title Length Validation** — test that `ArticleCreate` accepts titles with 10–200 chars and rejects outside that range
    - **Property 3: Article Content Length Validation** — test that `ArticleCreate` accepts content ≥ 100 chars and rejects shorter
    - **Property 5: Tag Count Limit** — test that `ArticleCreate` accepts 1–10 tags and rejects 0 or >10
    - **Property 20: Comment Length Validation** — test that `ArticleCommentCreate` accepts 1–2000 chars and rejects outside
    - **Validates: Requirements 1.3, 1.4, 1.6, 5.2**

- [x] 3. Implement `reputation_service`
  - [x] 3.1 Create `backend/app/services/reputation_service.py`
    - Implement `add_points(db, user_id, delta)`: loads user, applies `max(0, score + delta)`, commits
    - Define point constants matching the design table: `QUESTION_POST=5`, `ANSWER_POST=10`, `ARTICLE_POST=10`, `ARTICLE_DELETE=-10`, `QUESTION_UPVOTE=3`, `ANSWER_UPVOTE=5`, `ARTICLE_UPVOTE=5`, `QUESTION_DOWNVOTE=-1`, `ANSWER_DOWNVOTE=-2`, `ARTICLE_DOWNVOTE=-2`, `ANSWER_ACCEPTED=15`
    - _Requirements: 6.1, 6.2, 6.4_

  - [x] 3.2 Write property test for reputation floor invariant (Hypothesis)
    - **Property 22: Reputation Score Never Goes Below Zero** — generate arbitrary sequences of `add_points` calls with negative deltas; assert `reputation_score >= 0` always holds
    - **Validates: Requirements 6.2**

  - [x] 3.3 Integrate `reputation_service` into existing `vote_service.py`
    - Replace the inline `author.reputation_score += value * 10` logic in `vote_answer` with calls to `reputation_service.add_points`
    - Use correct constants (`ANSWER_UPVOTE=5`, `ANSWER_DOWNVOTE=-2`) — note: existing code incorrectly uses ×10
    - _Requirements: 6.1, 6.2_

- [x] 4. Implement `article_service`
  - [x] 4.1 Create `backend/app/services/article_service.py` with CRUD functions
    - `get_articles(db, search, tag, page, page_size)`: query with optional `ilike` on title/content, tag filter (`LIKE %tag%`), order by `created_at DESC`, offset/limit pagination; populate `comments_count`
    - `get_article_by_id(db, article_id)`: return article with `comments_count` or None
    - `create_article(db, data, author_id)`: create Article, call `reputation_service.add_points(db, author_id, ARTICLE_POST)`
    - `update_article(db, article, data)`: update fields, refresh `updated_at`
    - `delete_article(db, article, author_id)`: delete article (cascade handles comments), call `reputation_service.add_points(db, author_id, ARTICLE_DELETE)`
    - _Requirements: 1.1, 1.7, 2.1, 2.2, 2.3, 2.4, 3.1, 3.3, 3.4, 3.5_

  - [x] 4.2 Write property test for article list ordering (Hypothesis)
    - **Property 7: Article List Sorted Newest First** — generate N articles with random `created_at` values; assert returned list is in descending `created_at` order
    - **Validates: Requirements 2.1**

  - [x] 4.3 Write property test for search correctness (Hypothesis)
    - **Property 8: Search Returns Only Matching Articles** — generate articles with random titles/content and a search query; assert all returned articles contain the query (case-insensitive) and no matching article is omitted
    - **Validates: Requirements 2.2**

  - [x] 4.4 Write property test for tag filter correctness (Hypothesis)
    - **Property 9: Tag Filter Returns Only Tagged Articles** — generate articles with random tag strings and a filter tag; assert all returned articles contain the tag and no tagged article is omitted
    - **Validates: Requirements 2.3**

  - [x] 4.5 Write property test for pagination (Hypothesis)
    - **Property 10: Pagination Respects page_size** — generate `page_size` in [1, 100] and N articles; assert `len(result) <= page_size`
    - **Validates: Requirements 2.4**

  - [x] 4.6 Write property test for article create/delete reputation (Hypothesis)
    - **Property 6: Reputation Score on Article Create/Delete** — generate a user with random initial score; create article (+10), delete article (-10); assert final score equals `max(0, initial)` (floor applied)
    - **Validates: Requirements 1.7, 3.5**

  - [x] 4.7 Write property test for article round-trip (Hypothesis)
    - **Property 1: Article Creation Round-Trip** — generate valid article payloads; create then retrieve by ID; assert title, content, and tags are identical
    - **Validates: Requirements 1.1, 1.8**

- [x] 5. Implement `comment_service`
  - [x] 5.1 Create `backend/app/services/comment_service.py`
    - `get_comments(db, article_id)`: return comments ordered by `created_at ASC`
    - `create_comment(db, article_id, data, author_id)`: create and return `ArticleComment`
    - `delete_comment(db, comment)`: delete comment
    - _Requirements: 5.1, 5.3, 5.5_

  - [x] 5.2 Write property test for comment ordering (Hypothesis)
    - **Property 21: Comments Sorted Oldest First** — generate N comments with random `created_at` values; assert returned list is in ascending `created_at` order
    - **Validates: Requirements 5.5**

- [x] 6. Extend `vote_service` with article voting
  - [x] 6.1 Add `vote_article(db, article_id, user_id, value)` to `backend/app/services/vote_service.py`
    - Enforce `value in (1, -1)`, raise ValueError otherwise
    - Enforce self-vote check (caller's responsibility via route, but service validates `user_id != article.author_id`)
    - Handle same-direction cancel, direction-switch, and new vote cases
    - Call `reputation_service.add_points` with `ARTICLE_UPVOTE` (+5) or `ARTICLE_DOWNVOTE` (-2) accordingly; reverse on cancel
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 9.2, 9.3_

  - [x] 6.2 Write property test for article upvote (Hypothesis)
    - **Property 16: Article Upvote Updates Vote Count and Reputation** — generate article and non-author voter; upvote; assert `likes_count += 1` and `author.reputation_score += 5`
    - **Validates: Requirements 4.1**

  - [x] 6.3 Write property test for article downvote (Hypothesis)
    - **Property 17: Article Downvote Updates Vote Count and Reputation** — generate article and non-author voter; downvote; assert `likes_count -= 1` and `author.reputation_score` decreases by 2 (floor 0)
    - **Validates: Requirements 4.2**

  - [x] 6.4 Write property test for vote idempotence / cancel (Hypothesis)
    - **Property 18: Same-Direction Vote Cancels** — generate article and voter; vote twice in same direction; assert `likes_count` and `author.reputation_score` return to pre-vote values
    - **Validates: Requirements 4.3**

  - [x] 6.5 Write property test for vote record integrity (Hypothesis)
    - **Property 25: Vote Record Has Exactly One Non-Null FK** — after any vote operation (question, answer, or article), query the created Vote record and assert exactly one of `question_id`, `answer_id`, `article_id` is non-null
    - **Property 26: Vote Type Is Always 1 or -1** — assert all Vote records in DB have `vote_type in (1, -1)`
    - **Validates: Requirements 9.2, 9.3**

- [x] 7. Implement `leaderboard_service`
  - [x] 7.1 Create `backend/app/services/leaderboard_service.py`
    - `get_leaderboard(db, limit, period)`: query Users ordered by `reputation_score DESC`, apply `limit`
    - For `period="weekly"` / `"monthly"`: filter users who have at least one contribution (question, answer, or article) within the time window — or filter by `created_at` on the User record as a proxy if contribution timestamps are not aggregated
    - Populate `questions_count`, `answers_count`, `articles_count` per user via subqueries or counts
    - Assign `rank` starting from 1
    - Return empty list (not 404) when no users match
    - _Requirements: 7.1, 7.2, 7.3, 7.6, 7.7_

  - [x] 7.2 Write property test for leaderboard ordering (Hypothesis)
    - **Property 23: Leaderboard Sorted by Reputation Descending** — generate N users with random `reputation_score` values; assert returned leaderboard is in descending order
    - **Validates: Requirements 7.1**

  - [x] 7.3 Write property test for leaderboard entry completeness (Hypothesis)
    - **Property 24: Leaderboard Entry Contains All Required Fields** — for any user in the leaderboard, assert all required fields are present and non-null (except `avatar_url`)
    - **Validates: Requirements 7.3**

- [x] 8. Create articles and leaderboard API routes
  - [x] 8.1 Create `backend/app/routes/articles.py` with `APIRouter(prefix="/articles")`
    - `GET /articles` → `article_service.get_articles()` with query params `search`, `tag`, `page`, `page_size`
    - `POST /articles` → `article_service.create_article()`, requires auth, returns 201
    - `GET /articles/{id}` → `article_service.get_article_by_id()`, 404 if not found
    - `PUT /articles/{id}` → `article_service.update_article()`, requires auth + author/admin check (403)
    - `DELETE /articles/{id}` → `article_service.delete_article()`, requires auth + author/admin check (403)
    - `POST /articles/{id}/vote` → `vote_service.vote_article()`, requires auth; reject self-vote with 400; reject invalid value with 400
    - `GET /articles/{id}/comments` → `comment_service.get_comments()`
    - `POST /articles/{id}/comments` → `comment_service.create_comment()`, requires auth, returns 201
    - `DELETE /articles/{id}/comments/{cid}` → `comment_service.delete_comment()`, requires auth + author/admin check (403)
    - _Requirements: 1.1, 1.2, 2.1–2.6, 3.1–3.5, 4.1–4.6, 5.1–5.5_

  - [x] 8.2 Create `backend/app/routes/leaderboard.py` with `APIRouter(prefix="/leaderboard")`
    - `GET /leaderboard` → `leaderboard_service.get_leaderboard()` with query params `limit` (default 20, max 100), `period` (default "all-time")
    - _Requirements: 7.1, 7.2, 7.6, 7.7_

  - [x] 8.3 Register new routers in `backend/app/routes/__init__.py` and `backend/app/main.py`
    - Export `articles_router`, `leaderboard_router` from `__init__.py`
    - Include both routers in `main.py`
    - _Requirements: 1.1, 7.1_

- [x] 9. Checkpoint — Backend complete
  - Ensure all backend tests pass, ask the user if questions arise.

- [x] 10. Implement frontend API service layer
  - [x] 10.1 Create `frontend/src/api/articles.ts`
    - Functions: `fetchArticles(params)`, `fetchArticleById(id)`, `createArticle(data)`, `updateArticle(id, data)`, `deleteArticle(id)`, `voteArticle(id, value)`, `fetchComments(id)`, `createComment(id, content)`, `deleteComment(articleId, commentId)`
    - Use `axios` with `VITE_API_URL` base, attach `Authorization` header from `localStorage`
    - _Requirements: 8.1, 8.2_

  - [x] 10.2 Create `frontend/src/api/leaderboard.ts`
    - Function: `fetchLeaderboard(limit?, period?)`
    - _Requirements: 7.4_

- [x] 11. Implement `ArticlesFeed` page
  - [x] 11.1 Create `frontend/src/pages/ArticlesFeed.tsx` and `ArticlesFeed.css`
    - Display list of articles using `ArticleListResponse` shape: title, summary (≤200 chars), author, vote count, comment count, tags
    - Search bar and tag filter at the top (debounced search, 300ms)
    - "Write Article" button linking to `/articles/new` (visible only when logged in)
    - Pagination controls (previous/next page)
    - _Requirements: 2.7, 8.1, 8.4, 8.5_

  - [x] 11.2 Write React Testing Library tests for `ArticlesFeed`
    - Test: renders article list from mocked API response
    - Test: search input triggers filtered fetch
    - Test: "Write Article" button hidden when not logged in
    - _Requirements: 8.1, 8.4_

- [x] 12. Implement `ArticleDetail` page
  - [x] 12.1 Create `frontend/src/pages/ArticleDetail.tsx` and `ArticleDetail.css`
    - Render full Markdown content using `react-markdown`
    - Display vote count with upvote/downvote buttons (disabled when not logged in)
    - Display comments list (oldest first) and comment form (visible when logged in)
    - Edit/Delete buttons for article author and Admin
    - _Requirements: 2.5, 4.1–4.6, 5.1–5.5_

  - [x] 12.2 Write React Testing Library tests for `ArticleDetail`
    - Test: renders article title, content, and tags
    - Test: vote buttons disabled when not logged in
    - Test: comment form hidden when not logged in
    - _Requirements: 2.5, 4.5, 5.4_

- [x] 13. Implement `ArticleEditor` page (protected route)
  - [x] 13.1 Create `frontend/src/pages/ArticleEditor.tsx`
    - Form fields: title (text input), content (textarea with Markdown hint), tags (comma-separated text input)
    - Client-side validation: title 10–200 chars, content ≥ 100 chars, tags ≤ 10
    - On submit: call `createArticle`, redirect to `/articles/:id` on success
    - Redirect to `/login` if user is not authenticated (check `AuthContext`)
    - _Requirements: 1.3, 1.4, 1.6, 8.2, 8.3, 8.5_

  - [x] 13.2 Write React Testing Library tests for `ArticleEditor`
    - Test: redirects to `/login` when not authenticated
    - Test: shows validation error when title is too short
    - Test: shows validation error when content is too short
    - _Requirements: 8.2, 8.3, 1.3, 1.4_

- [x] 14. Implement `LeaderboardPage`
  - [x] 14.1 Create `frontend/src/pages/LeaderboardPage.tsx` and `LeaderboardPage.css`
    - Display ranked table: rank, avatar, full name, reputation score, role, level, questions/answers/articles counts
    - Time filter tabs: "All Time" / "Monthly" / "Weekly"
    - Highlight the current logged-in user's row if they appear in the list
    - Handle empty leaderboard gracefully (show "No data yet" message)
    - _Requirements: 7.4, 7.5, 7.6_

  - [x] 14.2 Write React Testing Library tests for `LeaderboardPage`
    - Test: renders leaderboard entries from mocked API
    - Test: highlights current user's row
    - Test: time filter tabs trigger refetch with correct `period` param
    - _Requirements: 7.4, 7.5, 7.6_

- [x] 15. Update Navbar and App routing
  - [x] 15.1 Add "Articles" and "Leaderboard" nav links to `frontend/src/components/Navbar.tsx`
    - Add `<Link to="/articles">Articles</Link>` and `<Link to="/leaderboard">Leaderboard</Link>` to the nav menu
    - _Requirements: 8.6, 8.7_

  - [x] 15.2 Register new routes in `frontend/src/App.tsx`
    - Import and add `<Route path="/articles" element={<ArticlesFeed />} />`
    - Import and add `<Route path="/articles/:id" element={<ArticleDetail />} />`
    - Import and add `<Route path="/articles/new" element={<ArticleEditor />} />`
    - Import and add `<Route path="/leaderboard" element={<LeaderboardPage />} />`
    - _Requirements: 8.1, 8.2_

  - [x] 15.3 Write React Testing Library tests for Navbar updates
    - Test: "Articles" link is present in the navbar
    - Test: "Leaderboard" link is present in the navbar
    - _Requirements: 8.6, 8.7_

- [x] 16. Final checkpoint — Ensure all tests pass
  - Run `pytest` in `backend/` to verify all property-based and unit tests pass
  - Run frontend tests to verify all component tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Property tests use Hypothesis; add `hypothesis` to `backend/requirements.txt` if not present
- Frontend tests require `@testing-library/react` and `vitest`; add to `devDependencies` if not present
- Each task references specific requirements for traceability
- The `reputation_service` centralizes all score mutations — do not mutate `reputation_score` directly elsewhere
- The Vote model extension (`article_id`) requires a database migration; use Alembic (`alembic revision --autogenerate`) or drop and recreate the SQLite DB in development
- All property tests must include the comment tag: `# Feature: interview-knowhow-features, Property {N}: {property_text}`
