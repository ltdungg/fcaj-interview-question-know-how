import { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { ThumbsUp, ThumbsDown, ArrowLeft, Edit, Trash2, MessageSquare } from 'lucide-react';
import {
  fetchArticleById,
  fetchComments,
  voteArticle,
  createComment,
  deleteComment,
  deleteArticle,
} from '../api/articles';
import { AuthContext } from '../context/AuthContext';
import './ArticleDetail.css';

interface ArticleAuthor {
  id: number;
  full_name: string;
  is_verified: boolean;
  role: string;
  level: string;
}

interface Article {
  id: number;
  title: string;
  content: string;
  tags: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  updated_at: string;
  author: ArticleAuthor;
}

interface CommentAuthor {
  id: number;
  full_name: string;
  is_verified: boolean;
  role: string;
  level: string;
}

interface Comment {
  id: number;
  content: string;
  created_at: string;
  author: CommentAuthor;
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const ArticleDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const [article, setArticle] = useState<Article | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [articleData, commentsData] = await Promise.all([
        fetchArticleById(Number(id)),
        fetchComments(Number(id)),
      ]);
      setArticle(articleData);
      setComments(Array.isArray(commentsData) ? commentsData : []);
    } catch (err) {
      console.error('Error loading article:', err);
      setError('Failed to load article.');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (value: 1 | -1) => {
    if (!auth?.user || !article || voting) return;
    setVoting(true);
    setError(null);
    try {
      const updated = await voteArticle(article.id, value);
      setArticle((prev) => prev ? { ...prev, likes_count: updated.likes_count } : prev);
    } catch (err) {
      console.error('Error voting:', err);
      setError('Failed to update vote.');
    } finally {
      setVoting(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.user || !article || !commentText.trim()) return;
    setSubmittingComment(true);
    setError(null);
    try {
      const newComment = await createComment(article.id, commentText.trim());
      setComments((prev) => [...prev, newComment]);
      setArticle((prev) => prev ? { ...prev, comments_count: prev.comments_count + 1 } : prev);
      setCommentText('');
    } catch (err) {
      console.error('Error submitting comment:', err);
      setError('Failed to post comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!article) return;
    setError(null);
    try {
      await deleteComment(article.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setArticle((prev) => prev ? { ...prev, comments_count: Math.max(0, prev.comments_count - 1) } : prev);
    } catch (err) {
      console.error('Error deleting comment:', err);
      setError('Failed to delete comment.');
    }
  };

  const handleDeleteArticle = async () => {
    if (!article) return;
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    setError(null);
    try {
      await deleteArticle(article.id);
      navigate('/articles');
    } catch (err) {
      console.error('Error deleting article:', err);
      setError('Failed to delete article.');
    }
  };

  const isAuthorOrAdmin =
    auth?.user &&
    article &&
    (auth.user.id === article.author.id || auth.user.role === 'ADMIN');

  const isLoggedIn = !!auth?.user;

  if (loading) {
    return (
      <div className="article-detail-loading">
        <div className="loading-spinner" />
        <p>Loading article...</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="article-detail-not-found glass-panel">
        <h2>Article not found</h2>
        <Link to="/articles" className="btn btn-primary">
          Back to Articles
        </Link>
      </div>
    );
  }

  return (
    <div className="page-shell article-detail-page">
      <Link to="/articles" className="article-back-link">
        <ArrowLeft size={18} />
        Back to Articles
      </Link>

      {error && <div className="banner banner-error">{error}</div>}

      <div className="glass-panel article-detail-card">
        <div className="article-detail-header">
          <div className="article-detail-heading-row">
            <div>
              <p className="page-eyebrow">Community article</p>
              <h1 className="article-detail-title">{article.title}</h1>
            </div>
          </div>

          {article.tags && (
            <div className="article-detail-tags">
              {article.tags
                .split(',')
                .filter(Boolean)
                .map((tag, i) => (
                  <span key={i} className="tag tag-article">
                    {tag.trim()}
                  </span>
                ))}
            </div>
          )}

          <div className="article-detail-meta">
            <span className="article-detail-author">
              {article.author.full_name}
              {article.author.is_verified && (
                <span className="verified-badge" title="Verified Expert">✓</span>
              )}
            </span>
            <span className="article-detail-date">Published {formatDate(article.created_at)}</span>
            {article.updated_at !== article.created_at && (
              <span className="article-detail-updated">Updated {formatDate(article.updated_at)}</span>
            )}
          </div>
        </div>

        <div className="article-detail-content markdown-body">
          <ReactMarkdown>{article.content}</ReactMarkdown>
        </div>

        <div className="article-detail-actions">
          <div className="article-vote-group">
            <button
              className="vote-btn"
              aria-label="Upvote"
              onClick={() => handleVote(1)}
              disabled={!isLoggedIn || voting}
              title={isLoggedIn ? 'Upvote' : 'Log in to vote'}
            >
              <ThumbsUp size={18} />
            </button>
            <span className="vote-count">{article.likes_count}</span>
            <button
              className="vote-btn vote-btn-down"
              aria-label="Downvote"
              onClick={() => handleVote(-1)}
              disabled={!isLoggedIn || voting}
              title={isLoggedIn ? 'Downvote' : 'Log in to vote'}
            >
              <ThumbsDown size={18} />
            </button>
          </div>

          <div className="article-comment-count">
            <MessageSquare size={16} />
            <span>{comments.length} comment{comments.length !== 1 ? 's' : ''}</span>
          </div>

          {isAuthorOrAdmin && (
            <div className="article-author-actions">
              <Link
                to={`/articles/${article.id}/edit`}
                className="btn btn-ghost article-edit-btn"
              >
                <Edit size={16} />
                Edit
              </Link>
              <button
                className="btn btn-danger article-delete-btn"
                onClick={handleDeleteArticle}
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="article-comments-section">
        <div className="page-header-copy">
          <p className="page-eyebrow">Discussion</p>
          <h2 className="article-comments-title">Comments ({comments.length})</h2>
        </div>

        {comments.length === 0 ? (
          <div className="glass-panel article-no-comments-card">
            <p className="article-no-comments">No comments yet. Start the discussion with a clarifying question or a practical follow-up.</p>
          </div>
        ) : (
          <div className="article-comments-list">
            {comments.map((comment) => {
              const canDeleteComment =
                auth?.user &&
                (auth.user.id === comment.author.id || auth.user.role === 'ADMIN');

              return (
                <div key={comment.id} className="article-comment glass-panel">
                  <div className="article-comment-header">
                    <span className="article-comment-author">
                      {comment.author.full_name}
                      {comment.author.is_verified && (
                        <span className="verified-badge" title="Verified Expert">✓</span>
                      )}
                    </span>
                    <span className="article-comment-date">
                      {formatDate(comment.created_at)}
                    </span>
                    {canDeleteComment && (
                      <button
                        className="btn btn-ghost comment-delete-btn"
                        onClick={() => handleDeleteComment(comment.id)}
                        aria-label="Delete comment"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <p className="article-comment-content">{comment.content}</p>
                </div>
              );
            })}
          </div>
        )}

        {isLoggedIn && (
          <form className="article-comment-form glass-panel" onSubmit={handleSubmitComment}>
            <h3>Leave a Comment</h3>
            <p className="field-hint article-comment-hint">Ask a follow-up, add context, or share how you would approach the same topic.</p>
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              rows={4}
              className="article-comment-textarea"
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submittingComment || !commentText.trim()}
            >
              {submittingComment ? 'Posting...' : 'Post Comment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ArticleDetail;
