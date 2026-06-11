# Tài Liệu Yêu Cầu

## Giới Thiệu

Dự án mở rộng website **Know-How Interview** — một cộng đồng kín dành cho các kỹ sư IT chia sẻ kiến thức phỏng vấn. Hệ thống hiện tại đã có: đăng nhập/đăng ký, đăng câu hỏi & trả lời, voting, và phân quyền người dùng (MEMBER / EXPERT / ADMIN).

Tài liệu này mô tả yêu cầu cho hai tính năng mới:

1. **Bài viết hướng dẫn (Articles)** — Người dùng đăng bài viết dài chia sẻ kinh nghiệm phỏng vấn, tips & tricks, hướng dẫn kỹ thuật.
2. **Bảng xếp hạng (Leaderboard)** — Xếp hạng người dùng theo điểm đóng góp tích lũy từ các hoạt động trên nền tảng.

---

## Bảng Thuật Ngữ

- **System**: Toàn bộ hệ thống website Know-How Interview (backend FastAPI + frontend React).
- **Article_Service**: Module backend xử lý logic tạo, đọc, cập nhật, xóa bài viết.
- **Leaderboard_Service**: Module backend tính toán và trả về bảng xếp hạng người dùng.
- **Article_Editor**: Giao diện frontend cho phép người dùng soạn thảo bài viết.
- **Article_Feed**: Trang danh sách bài viết trên frontend.
- **Leaderboard_Page**: Trang bảng xếp hạng trên frontend.
- **Reputation_Calculator**: Thành phần tính điểm danh tiếng (reputation score) của người dùng.
- **Member**: Người dùng đã đăng ký, có role = MEMBER.
- **Expert**: Người dùng có role = EXPERT, được xác minh chuyên môn.
- **Admin**: Người dùng có role = ADMIN, có toàn quyền quản trị.
- **Article**: Bài viết dài do người dùng đăng, hỗ trợ Markdown, có thể có tags, được vote và comment.
- **Article_Comment**: Bình luận của người dùng trên một Article.
- **Tag**: Nhãn phân loại gắn vào Article (ví dụ: "system-design", "behavioral", "aws").
- **Reputation_Score**: Điểm tích lũy của người dùng dựa trên các hoạt động đóng góp.
- **Contribution_Event**: Sự kiện đóng góp làm thay đổi Reputation_Score (đăng bài, nhận vote, v.v.).

---

## Yêu Cầu

---

### Yêu Cầu 1: Tạo và Đăng Bài Viết

**User Story:** Là một Member, tôi muốn đăng bài viết hướng dẫn phỏng vấn, để chia sẻ kinh nghiệm và kiến thức của mình với cộng đồng.

#### Tiêu Chí Chấp Nhận

1. WHEN một Member đã đăng nhập gửi yêu cầu tạo Article với tiêu đề, nội dung, và ít nhất một Tag, THE Article_Service SHALL lưu Article vào cơ sở dữ liệu và trả về Article đã tạo kèm mã trạng thái HTTP 201.
2. WHEN một người dùng chưa đăng nhập gửi yêu cầu tạo Article, THE Article_Service SHALL từ chối yêu cầu và trả về mã trạng thái HTTP 401.
3. THE Article_Service SHALL yêu cầu tiêu đề Article có độ dài từ 10 đến 200 ký tự.
4. THE Article_Service SHALL yêu cầu nội dung Article có độ dài tối thiểu 100 ký tự.
5. THE Article_Service SHALL cho phép nội dung Article sử dụng cú pháp Markdown.
6. THE Article_Service SHALL cho phép mỗi Article gắn tối đa 10 Tag.
7. WHEN một Member tạo Article thành công, THE Reputation_Calculator SHALL cộng 10 điểm vào Reputation_Score của Member đó.
8. THE Article_Service SHALL ghi nhận thời điểm tạo (created_at) và thời điểm cập nhật cuối (updated_at) cho mỗi Article.

---

### Yêu Cầu 2: Xem Danh Sách và Chi Tiết Bài Viết

**User Story:** Là một thành viên cộng đồng, tôi muốn duyệt và đọc các bài viết hướng dẫn, để học hỏi kinh nghiệm từ người khác.

#### Tiêu Chí Chấp Nhận

1. THE Article_Service SHALL cung cấp API trả về danh sách Article được sắp xếp theo thời gian tạo mới nhất trước (mặc định).
2. WHEN người dùng cung cấp tham số tìm kiếm, THE Article_Service SHALL trả về các Article có tiêu đề hoặc nội dung chứa chuỗi tìm kiếm đó (không phân biệt hoa thường).
3. WHEN người dùng lọc theo Tag, THE Article_Service SHALL chỉ trả về các Article có chứa Tag được chỉ định.
4. THE Article_Service SHALL hỗ trợ phân trang với tham số `page` và `page_size`, trong đó `page_size` mặc định là 20 và tối đa là 100.
5. WHEN người dùng yêu cầu chi tiết một Article theo ID, THE Article_Service SHALL trả về đầy đủ thông tin Article bao gồm: tiêu đề, nội dung, danh sách Tag, thông tin tác giả, số lượt vote, số lượng comment, và thời gian tạo.
6. IF một Article không tồn tại với ID được cung cấp, THEN THE Article_Service SHALL trả về mã trạng thái HTTP 404.
7. THE Article_Feed SHALL hiển thị danh sách Article với tiêu đề, tóm tắt nội dung (tối đa 200 ký tự), tác giả, số vote, số comment, và danh sách Tag.

---

### Yêu Cầu 3: Chỉnh Sửa và Xóa Bài Viết

**User Story:** Là tác giả của một bài viết, tôi muốn chỉnh sửa hoặc xóa bài viết của mình, để cập nhật thông tin hoặc gỡ bỏ nội dung không còn phù hợp.

#### Tiêu Chí Chấp Nhận

1. WHEN tác giả của Article gửi yêu cầu cập nhật Article, THE Article_Service SHALL cập nhật nội dung và ghi nhận thời điểm updated_at mới.
2. WHEN một người dùng không phải tác giả và không phải Admin gửi yêu cầu cập nhật Article, THE Article_Service SHALL từ chối và trả về mã trạng thái HTTP 403.
3. WHEN tác giả của Article gửi yêu cầu xóa Article, THE Article_Service SHALL xóa Article và toàn bộ Article_Comment liên quan khỏi cơ sở dữ liệu.
4. WHEN Admin gửi yêu cầu xóa bất kỳ Article nào, THE Article_Service SHALL xóa Article và toàn bộ Article_Comment liên quan khỏi cơ sở dữ liệu.
5. WHEN một Member xóa Article của mình, THE Reputation_Calculator SHALL trừ 10 điểm khỏi Reputation_Score của Member đó.

---

### Yêu Cầu 4: Voting cho Bài Viết

**User Story:** Là một thành viên, tôi muốn vote cho bài viết hữu ích, để thể hiện sự đánh giá và giúp nội dung chất lượng được nổi bật hơn.

#### Tiêu Chí Chấp Nhận

1. WHEN một Member đã đăng nhập gửi upvote cho một Article, THE Article_Service SHALL tăng điểm vote của Article đó lên 1 và cộng 5 điểm vào Reputation_Score của tác giả Article.
2. WHEN một Member đã đăng nhập gửi downvote cho một Article, THE Article_Service SHALL giảm điểm vote của Article đó xuống 1 và trừ 2 điểm khỏi Reputation_Score của tác giả Article.
3. WHEN một Member gửi vote cho Article mà Member đó đã vote cùng chiều trước đó, THE Article_Service SHALL hủy vote hiện tại và hoàn tác thay đổi Reputation_Score tương ứng.
4. WHEN một Member gửi vote cho Article mà Member đó đã vote ngược chiều trước đó, THE Article_Service SHALL đổi chiều vote và cập nhật Reputation_Score tương ứng.
5. WHEN một người dùng chưa đăng nhập gửi yêu cầu vote, THE Article_Service SHALL từ chối và trả về mã trạng thái HTTP 401.
6. WHEN một Member cố gắng vote cho Article của chính mình, THE Article_Service SHALL từ chối và trả về mã trạng thái HTTP 400.

---

### Yêu Cầu 5: Bình Luận trên Bài Viết

**User Story:** Là một thành viên, tôi muốn bình luận trên bài viết, để đặt câu hỏi, bổ sung thông tin, hoặc thảo luận với tác giả.

#### Tiêu Chí Chấp Nhận

1. WHEN một Member đã đăng nhập gửi Article_Comment với nội dung hợp lệ cho một Article, THE Article_Service SHALL lưu Article_Comment và trả về mã trạng thái HTTP 201.
2. THE Article_Service SHALL yêu cầu nội dung Article_Comment có độ dài từ 1 đến 2000 ký tự.
3. WHEN tác giả của Article_Comment hoặc Admin gửi yêu cầu xóa Article_Comment, THE Article_Service SHALL xóa Article_Comment khỏi cơ sở dữ liệu.
4. WHEN một người dùng chưa đăng nhập gửi yêu cầu tạo Article_Comment, THE Article_Service SHALL từ chối và trả về mã trạng thái HTTP 401.
5. THE Article_Service SHALL trả về danh sách Article_Comment của một Article được sắp xếp theo thời gian tạo từ cũ đến mới.

---

### Yêu Cầu 6: Tính Điểm Danh Tiếng (Reputation Score)

**User Story:** Là một thành viên tích cực, tôi muốn điểm đóng góp của mình được tính toán chính xác, để phản ánh đúng mức độ đóng góp của tôi cho cộng đồng.

#### Tiêu Chí Chấp Nhận

1. THE Reputation_Calculator SHALL tính Reputation_Score của mỗi người dùng dựa trên bảng điểm sau:
   - Đăng câu hỏi: +5 điểm
   - Đăng câu trả lời: +10 điểm
   - Đăng Article: +10 điểm
   - Nhận upvote cho câu hỏi: +3 điểm
   - Nhận upvote cho câu trả lời: +5 điểm
   - Nhận upvote cho Article: +5 điểm
   - Nhận downvote cho câu hỏi: -1 điểm
   - Nhận downvote cho câu trả lời: -2 điểm
   - Nhận downvote cho Article: -2 điểm
   - Câu trả lời được chấp nhận (is_accepted): +15 điểm
2. THE Reputation_Calculator SHALL đảm bảo Reputation_Score của bất kỳ người dùng nào không bao giờ nhỏ hơn 0.
3. WHEN một Contribution_Event xảy ra, THE Reputation_Calculator SHALL cập nhật Reputation_Score của người dùng liên quan trong vòng 1 giây.
4. THE System SHALL lưu trữ Reputation_Score trực tiếp trên bản ghi User trong cơ sở dữ liệu để đảm bảo hiệu năng truy vấn.

---

### Yêu Cầu 7: Bảng Xếp Hạng (Leaderboard)

**User Story:** Là một thành viên, tôi muốn xem bảng xếp hạng người dùng, để biết ai là những người đóng góp nhiều nhất và có động lực cạnh tranh lành mạnh.

#### Tiêu Chí Chấp Nhận

1. THE Leaderboard_Service SHALL cung cấp API trả về danh sách người dùng được sắp xếp theo Reputation_Score giảm dần.
2. THE Leaderboard_Service SHALL hỗ trợ tham số `limit` để giới hạn số lượng người dùng trả về, với giá trị mặc định là 20 và tối đa là 100.
3. THE Leaderboard_Service SHALL trả về cho mỗi người dùng trong bảng xếp hạng: thứ hạng, tên đầy đủ, avatar, Reputation_Score, role, level, số câu hỏi đã đăng, số câu trả lời đã đăng, và số Article đã đăng.
4. THE Leaderboard_Page SHALL hiển thị bảng xếp hạng với thứ hạng, thông tin người dùng, và Reputation_Score.
5. THE Leaderboard_Page SHALL làm nổi bật vị trí của người dùng đang đăng nhập trong bảng xếp hạng nếu người dùng đó nằm trong danh sách.
6. THE Leaderboard_Service SHALL hỗ trợ lọc bảng xếp hạng theo khoảng thời gian: tất cả thời gian (all-time), tháng hiện tại (monthly), và tuần hiện tại (weekly).
7. IF không có người dùng nào trong hệ thống, THEN THE Leaderboard_Service SHALL trả về danh sách rỗng với mã trạng thái HTTP 200.

---

### Yêu Cầu 8: Giao Diện Bài Viết (Article Frontend)

**User Story:** Là một thành viên, tôi muốn có giao diện trực quan để đọc và đăng bài viết, để trải nghiệm sử dụng được mượt mà và nhất quán với phần còn lại của website.

#### Tiêu Chí Chấp Nhận

1. THE Article_Feed SHALL được truy cập qua đường dẫn `/articles` trên frontend.
2. THE Article_Editor SHALL được truy cập qua đường dẫn `/articles/new` và chỉ hiển thị khi người dùng đã đăng nhập.
3. WHEN người dùng chưa đăng nhập truy cập `/articles/new`, THE System SHALL chuyển hướng người dùng đến trang đăng nhập.
4. THE Article_Feed SHALL hiển thị thanh tìm kiếm và bộ lọc theo Tag ở phía trên danh sách bài viết.
5. THE Article_Editor SHALL cung cấp trường nhập liệu cho: tiêu đề, nội dung (textarea hỗ trợ Markdown), và danh sách Tag.
6. THE System SHALL thêm liên kết điều hướng đến trang Articles vào Navbar hiện có.
7. THE System SHALL thêm liên kết điều hướng đến trang Leaderboard vào Navbar hiện có.

---

### Yêu Cầu 9: Tính Nhất Quán Dữ Liệu Voting

**User Story:** Là nhà phát triển hệ thống, tôi muốn đảm bảo dữ liệu voting cho Article nhất quán với cơ chế voting hiện có cho Question và Answer, để hệ thống dễ bảo trì và mở rộng.

#### Tiêu Chí Chấp Nhận

1. THE System SHALL mở rộng model Vote hiện có để hỗ trợ thêm trường `article_id` (nullable) tham chiếu đến Article, tương tự như `question_id` và `answer_id` hiện tại.
2. THE System SHALL đảm bảo mỗi bản ghi Vote chỉ có đúng một trong ba trường `question_id`, `answer_id`, hoặc `article_id` có giá trị khác NULL.
3. FOR ALL bản ghi Vote trong cơ sở dữ liệu, THE System SHALL đảm bảo trường `vote_type` chỉ nhận giá trị 1 (upvote) hoặc -1 (downvote).
