# Tài Liệu Thiết Kế: Articles & Leaderboard

## Tổng Quan

Tài liệu này mô tả thiết kế kỹ thuật cho hai tính năng mới của hệ thống **Know-How Interview**:

1. **Articles** — Bài viết dài hỗ trợ Markdown, có tags, voting, và bình luận.
2. **Leaderboard** — Bảng xếp hạng người dùng theo điểm danh tiếng (Reputation Score).

Hệ thống hiện tại sử dụng FastAPI (Python) cho backend, React + TypeScript (Vite) cho frontend, và SQLite thông qua SQLAlchemy. Thiết kế mới sẽ tuân theo các pattern đã có: service layer, Pydantic schemas, APIRouter, và React pages/components.

---

## Kiến Trúc

### Tổng Quan Kiến Trúc

```mermaid
graph TD
    subgraph Frontend ["Frontend (React + TypeScript)"]
        AF[ArticlesFeed /articles]
        AD[ArticleDetail /articles/:id]
        AE[ArticleEditor /articles/new]
        LB[LeaderboardPage /leaderboard]
        NB[Navbar - updated]
    end

    subgraph Backend ["Backend (FastAPI)"]
        AR[articles_router /articles]
        CR[comments_router /articles/:id/comments]
        VR[votes_router - extended]
        LR[leaderboard_router /leaderboard]
        AS[article_service]
        CS[comment_service]
        VS[vote_service - extended]
        LS[leaderboard_service]
        RC[reputation_calculator]
    end

    subgraph DB ["Database (SQLite / SQLAlchemy)"]
        UM[User model - existing]
        QM[Question model - existing]
        AM[Article model - new]
        CM[ArticleComment model - new]
        VM[Vote model - extended]
    end

    AF --> AR
    AD --> AR
    AD --> CR
    AD --> VR
    AE --> AR
    LB --> LR

    AR --> AS
    CR --> CS
    VR --> VS
    LR --> LS

    AS --> AM
    AS --> RC
    CS --> CM
    VS --> VM
    VS --> RC
    LS --> UM
    LS --> AM
    RC --> UM
```

### Luồng Dữ Liệu Chính

- **Tạo Article**: `ArticleEditor` → `POST /articles` → `article_service.create_article()` → lưu `Article` + gọi `reputation_calculator.add_points(user, +10)`
- **Vote Article**: `ArticleDetail` → `POST /articles/:id/vote` → `vote_service.vote_article()` → cập nhật `Article.likes_count` + `reputation_calculator`
- **Leaderboard**: `LeaderboardPage` → `GET /leaderboard` → `leaderboard_service.get_leaderboard()` → truy vấn `User` + đếm `Question`, `Answer`, `Article`

---

## Các Thành Phần và Giao Diện

### Backend

#### 1. Models Mới / Cập Nhật

**`Article` model** (`backend/app/models/article.py`):
- Lưu bài viết với Markdown content, tags (comma-separated), timestamps
- Quan hệ: `author` (User), `comments` (ArticleComment), `votes` (Vote)

**`ArticleComment` model** (`backend/app/models/article_comment.py`):
- Lưu bình luận trên Article
- Quan hệ: `author` (User), `article` (Article)

**`Vote` model** — mở rộng thêm `article_id` (nullable FK → articles)

**`User` model** — đã có `reputation_score`, không cần thay đổi schema

#### 2. Services Mới / Cập Nhật

| Service | File | Trách nhiệm |
|---|---|---|
| `article_service` | `services/article_service.py` | CRUD Article, search, filter, pagination |
| `comment_service` | `services/comment_service.py` | CRUD ArticleComment |
| `vote_service` (mở rộng) | `services/vote_service.py` | Thêm `vote_article()` |
| `leaderboard_service` | `services/leaderboard_service.py` | Tính toán và trả về leaderboard |
| `reputation_service` | `services/reputation_service.py` | Tập trung logic cộng/trừ điểm |

#### 3. Routes Mới

| Router | Prefix | File |
|---|---|---|
| `articles_router` | `/articles` | `routes/articles.py` |
| `comments_router` | (nested) | `routes/articles.py` |
| `leaderboard_router` | `/leaderboard` | `routes/leaderboard.py` |

#### 4. Schemas Mới

| Schema | File |
|---|---|
| `ArticleCreate`, `ArticleUpdate`, `ArticleResponse`, `ArticleListResponse` | `schemas/article.py` |
| `ArticleCommentCreate`, `ArticleCommentResponse` | `schemas/article_comment.py` |
| `LeaderboardEntry`, `LeaderboardResponse` | `schemas/leaderboard.py` |

### Frontend

| Component/Page | Route | Mô tả |
|---|---|---|
| `ArticlesFeed` | `/articles` | Danh sách bài viết, search, filter theo tag |
| `ArticleDetail` | `/articles/:id` | Chi tiết bài viết, voting, comments |
| `ArticleEditor` | `/articles/new` | Form tạo bài viết (protected route) |
| `LeaderboardPage` | `/leaderboard` | Bảng xếp hạng với time filter |

---

## Data Models

### Article

```python
class Article(Base):
    __tablename__ = "articles"

    id          = Column(Integer, primary_key=True, index=True)
    title       = Column(String, index=True)          # 10–200 chars
    content     = Column(Text)                         # Markdown, min 100 chars
    tags        = Column(String)                       # Comma-separated, max 10 tags
    likes_count = Column(Integer, default=0)
    created_at  = Column(DateTime, default=utcnow)
    updated_at  = Column(DateTime, default=utcnow, onupdate=utcnow)

    author_id = Column(Integer, ForeignKey("users.id"))
    author    = relationship("User", back_populates="articles")
    comments  = relationship("ArticleComment", back_populates="article",
                             cascade="all, delete-orphan")
    votes     = relationship("Vote", back_populates="article",
                             cascade="all, delete-orphan")
```

### ArticleComment

```python
class ArticleComment(Base):
    __tablename__ = "article_comments"

    id         = Column(Integer, primary_key=True, index=True)
    content    = Column(Text)                          # 1–2000 chars
    created_at = Column(DateTime, default=utcnow)

    author_id  = Column(Integer, ForeignKey("users.id"))
    article_id = Column(Integer, ForeignKey("articles.id"))

    author  = relationship("User", back_populates="article_comments")
    article = relationship("Article", back_populates="comments")
```

### Vote (mở rộng)

```python
class Vote(Base):
    __tablename__ = "votes"

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"))
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=True)
    answer_id   = Column(Integer, ForeignKey("answers.id"),   nullable=True)
    article_id  = Column(Integer, ForeignKey("articles.id"),  nullable=True)  # NEW
    vote_type   = Column(Integer)  # 1 or -1

    user     = relationship("User",     back_populates="votes")
    question = relationship("Question", back_populates="votes")
    answer   = relationship("Answer",   back_populates="votes")
    article  = relationship("Article",  back_populates="votes")  # NEW
```

**Ràng buộc toàn vẹn**: Đúng một trong `question_id`, `answer_id`, `article_id` phải khác NULL. Điều này được thực thi ở tầng service (không dùng DB constraint để giữ tương thích SQLite).

### Reputation Score — Bảng Điểm

| Sự kiện | Điểm |
|---|---|
| Đăng câu hỏi | +5 |
| Đăng câu trả lời | +10 |
| Đăng Article | +10 |
| Xóa Article của mình | -10 |
| Nhận upvote cho câu hỏi | +3 |
| Nhận upvote cho câu trả lời | +5 |
| Nhận upvote cho Article | +5 |
| Nhận downvote cho câu hỏi | -1 |
| Nhận downvote cho câu trả lời | -2 |
| Nhận downvote cho Article | -2 |
| Câu trả lời được chấp nhận | +15 |

**Bất biến**: `reputation_score >= 0` luôn được đảm bảo — khi trừ điểm, dùng `max(0, current - delta)`.

### Leaderboard Entry (Schema)

```python
class LeaderboardEntry(BaseModel):
    rank:             int
    id:               int
    full_name:        str
    avatar_url:       Optional[str]
    reputation_score: int
    role:             UserRole
    level:            UserLevel
    questions_count:  int
    answers_count:    int
    articles_count:   int
    model_config = ConfigDict(from_attributes=True)
```

### API Endpoints

#### Articles

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/articles` | No | Danh sách, hỗ trợ `search`, `tag`, `page`, `page_size` |
| `POST` | `/articles` | Yes | Tạo article mới |
| `GET` | `/articles/{id}` | No | Chi tiết article |
| `PUT` | `/articles/{id}` | Yes (author/admin) | Cập nhật article |
| `DELETE` | `/articles/{id}` | Yes (author/admin) | Xóa article |
| `POST` | `/articles/{id}/vote` | Yes | Vote article |
| `GET` | `/articles/{id}/comments` | No | Danh sách comments |
| `POST` | `/articles/{id}/comments` | Yes | Tạo comment |
| `DELETE` | `/articles/{id}/comments/{cid}` | Yes (author/admin) | Xóa comment |

#### Leaderboard

| Method | Path | Auth | Mô tả |
|---|---|---|---|
| `GET` | `/leaderboard` | No | Bảng xếp hạng, hỗ trợ `limit`, `period` (all-time/monthly/weekly) |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Article Creation Round-Trip

*For any* valid article payload (title 10–200 chars, content ≥ 100 chars, 1–10 tags), creating an article and then retrieving it by ID should return an article with identical title, content, and tags.

**Validates: Requirements 1.1, 1.8**

---

### Property 2: Article Title Length Validation

*For any* string used as an article title, the service should accept it if and only if its length is between 10 and 200 characters (inclusive).

**Validates: Requirements 1.3**

---

### Property 3: Article Content Length Validation

*For any* string used as article content, the service should accept it if and only if its length is at least 100 characters.

**Validates: Requirements 1.4**

---

### Property 4: Markdown Content Preserved

*For any* article content string containing valid Markdown syntax, the service should store and return it unchanged (no stripping or escaping of Markdown).

**Validates: Requirements 1.5**

---

### Property 5: Tag Count Limit

*For any* article creation request, the service should accept it if and only if the number of tags is between 1 and 10 (inclusive). Requests with 0 or more than 10 tags should be rejected.

**Validates: Requirements 1.6**

---

### Property 6: Reputation Score on Article Create/Delete

*For any* member with any initial reputation score, creating a valid article increases their score by exactly 10, and subsequently deleting that article decreases their score by exactly 10 (returning to the original value, subject to the floor of 0).

**Validates: Requirements 1.7, 3.5**

---

### Property 7: Article List Sorted Newest First

*For any* set of articles in the database, the list endpoint (without filters) should return them in descending order of `created_at`.

**Validates: Requirements 2.1**

---

### Property 8: Search Returns Only Matching Articles

*For any* search query string and any set of articles, all articles returned by the search endpoint must contain the query string in their title or content (case-insensitive), and no article containing the query should be omitted.

**Validates: Requirements 2.2**

---

### Property 9: Tag Filter Returns Only Tagged Articles

*For any* tag filter value and any set of articles, all articles returned must contain that tag, and no article with that tag should be omitted.

**Validates: Requirements 2.3**

---

### Property 10: Pagination Respects page_size

*For any* valid `page_size` value in [1, 100], the number of articles returned by the list endpoint must not exceed `page_size`.

**Validates: Requirements 2.4**

---

### Property 11: Article Detail Contains All Required Fields

*For any* existing article, the detail endpoint must return a response containing all required fields: title, content, tags, author information, vote count, comment count, and created_at timestamp.

**Validates: Requirements 2.5**

---

### Property 12: Content Summary Truncation

*For any* article whose content exceeds 200 characters, the summary field in the list response must be truncated to at most 200 characters.

**Validates: Requirements 2.7**

---

### Property 13: Update Persists and Refreshes Timestamp

*For any* article, when the author submits a valid update, the stored content should reflect the new values and `updated_at` should be strictly greater than `created_at`.

**Validates: Requirements 3.1**

---

### Property 14: Non-Author/Non-Admin Cannot Update Article

*For any* article and any authenticated user who is neither the article's author nor an Admin, an update request must be rejected with HTTP 403.

**Validates: Requirements 3.2**

---

### Property 15: Article Deletion Cascades to Comments

*For any* article with any number of comments, deleting the article (by author or admin) must result in neither the article nor any of its comments being retrievable.

**Validates: Requirements 3.3, 3.4**

---

### Property 16: Article Upvote Updates Vote Count and Reputation

*For any* article and any authenticated voter who is not the article's author, submitting an upvote must increase the article's `likes_count` by 1 and increase the author's `reputation_score` by 5.

**Validates: Requirements 4.1**

---

### Property 17: Article Downvote Updates Vote Count and Reputation

*For any* article and any authenticated voter who is not the article's author, submitting a downvote must decrease the article's `likes_count` by 1 and decrease the author's `reputation_score` by 2 (subject to the floor of 0).

**Validates: Requirements 4.2**

---

### Property 18: Same-Direction Vote Cancels (Idempotence)

*For any* article and voter, voting twice in the same direction must cancel the vote — the article's `likes_count` and the author's `reputation_score` must return to their pre-vote values.

**Validates: Requirements 4.3**

---

### Property 19: Self-Vote Rejected

*For any* article and its author, any vote attempt by the author on their own article must be rejected with HTTP 400.

**Validates: Requirements 4.6**

---

### Property 20: Comment Length Validation

*For any* string used as comment content, the service should accept it if and only if its length is between 1 and 2000 characters (inclusive).

**Validates: Requirements 5.2**

---

### Property 21: Comments Sorted Oldest First

*For any* article with multiple comments, the comments endpoint must return them in ascending order of `created_at`.

**Validates: Requirements 5.5**

---

### Property 22: Reputation Score Never Goes Below Zero

*For any* user and any sequence of contribution events (including many downvotes and deletions), the user's `reputation_score` must never be less than 0.

**Validates: Requirements 6.2**

---

### Property 23: Leaderboard Sorted by Reputation Descending

*For any* set of users in the database, the leaderboard endpoint must return them in descending order of `reputation_score`.

**Validates: Requirements 7.1**

---

### Property 24: Leaderboard Entry Contains All Required Fields

*For any* user appearing in the leaderboard, their entry must contain: rank, full_name, avatar_url, reputation_score, role, level, questions_count, answers_count, and articles_count.

**Validates: Requirements 7.3**

---

### Property 25: Vote Record Has Exactly One Non-Null FK

*For any* vote record created in the database (whether for a question, answer, or article), exactly one of `question_id`, `answer_id`, and `article_id` must be non-null.

**Validates: Requirements 9.2**

---

### Property 26: Vote Type Is Always 1 or -1

*For any* vote record in the database, the `vote_type` field must be exactly 1 (upvote) or -1 (downvote). Any attempt to create a vote with another value must be rejected.

**Validates: Requirements 9.3**

---

## Xử Lý Lỗi

### Backend

| Tình huống | HTTP Status | Chi tiết |
|---|---|---|
| Tạo/vote/comment khi chưa đăng nhập | 401 | "Not authenticated" |
| Cập nhật/xóa article không phải của mình (không phải admin) | 403 | "Not authorized" |
| Tự vote article của mình | 400 | "Cannot vote on your own article" |
| Vote value không hợp lệ (không phải 1 hoặc -1) | 400 | "Invalid vote value" |
| Article/Comment không tồn tại | 404 | "Article not found" / "Comment not found" |
| Tiêu đề article quá ngắn/dài | 422 | Pydantic validation error |
| Nội dung article quá ngắn | 422 | Pydantic validation error |
| Nội dung comment quá dài/rỗng | 422 | Pydantic validation error |
| Quá 10 tags | 422 | Pydantic validation error |

### Validation ở Tầng Schema (Pydantic)

Sử dụng `@field_validator` trong Pydantic schemas để validate:
- `title`: `min_length=10`, `max_length=200`
- `content`: `min_length=100`
- `tags`: kiểm tra số lượng tag ≤ 10 sau khi split bằng dấu phẩy
- `comment.content`: `min_length=1`, `max_length=2000`

### Frontend

- Protected routes: `/articles/new` redirect về `/login` nếu chưa đăng nhập (dùng `AuthContext`)
- Hiển thị thông báo lỗi từ API response
- Disable nút vote/comment khi chưa đăng nhập

---

## Testing Strategy

### Dual Testing Approach

Chiến lược kiểm thử kết hợp **unit tests** (ví dụ cụ thể, edge cases) và **property-based tests** (kiểm tra tính đúng đắn phổ quát).

### Property-Based Testing

Sử dụng thư viện **[Hypothesis](https://hypothesis.readthedocs.io/)** cho Python.

Mỗi property test phải:
- Chạy tối thiểu **100 iterations** (mặc định của Hypothesis)
- Được tag với comment tham chiếu property trong design document
- Format tag: `# Feature: interview-knowhow-features, Property {N}: {property_text}`

Các property tests ưu tiên cao (ánh xạ trực tiếp từ Correctness Properties):

| Property | Test Focus |
|---|---|
| P1: Article Round-Trip | `create → get` trả về dữ liệu giống nhau |
| P2–P5: Validation | Boundary testing cho title, content, tags |
| P6: Reputation Create/Delete | Score tăng +10 khi tạo, -10 khi xóa |
| P7: List Ordering | Danh sách luôn sắp xếp mới nhất trước |
| P8–P9: Search/Filter | Kết quả tìm kiếm và lọc tag chính xác |
| P10: Pagination | Số lượng kết quả không vượt quá page_size |
| P15: Cascade Delete | Xóa article xóa luôn comments |
| P16–P18: Voting | Vote count và reputation cập nhật đúng |
| P22: Reputation Floor | Score không bao giờ < 0 |
| P23: Leaderboard Order | Sắp xếp giảm dần theo reputation |
| P25–P26: Vote Integrity | Đúng một FK non-null, vote_type ∈ {1, -1} |

### Unit Tests

Tập trung vào:
- Các ví dụ cụ thể (unauthenticated → 401, non-author → 403, self-vote → 400)
- Integration points giữa service và route
- Edge cases: article không tồn tại → 404, leaderboard rỗng → 200 + []

### Frontend Tests

- Component tests với React Testing Library cho `ArticlesFeed`, `ArticleDetail`, `ArticleEditor`, `LeaderboardPage`
- Kiểm tra protected route redirect
- Kiểm tra rendering của leaderboard highlight cho current user
