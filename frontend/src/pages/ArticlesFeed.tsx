import { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Search, Edit, MessageSquare, ThumbsUp, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { fetchArticles } from '../api/articles';
import { AuthContext } from '../context/AuthContext';
import './ArticlesFeed.css';

interface ArticleAuthor {
  id: number;
  full_name: string;
  is_verified: boolean;
  role: string;
  level: string;
  avatar_url?: string | null;
}

interface Article {
  id: number;
  title: string;
  summary: string;
  tags: string | null;
  likes_count: number;
  comments_count: number;
  created_at: string;
  author: ArticleAuthor;
}

function formatTimeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

const PAGE_SIZE = 10;

const ArticlesFeed = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const auth = useContext(AuthContext);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      loadArticles(1, searchQuery, tagFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, tagFilter]);

  useEffect(() => {
    loadArticles(page, searchQuery, tagFilter);
  }, [page]);

  const loadArticles = async (p: number, search: string, tag: string) => {
    setLoading(true);
    try {
      const data = await fetchArticles({
        search: search || undefined,
        tag: tag || undefined,
        page: p,
        page_size: PAGE_SIZE,
      });
      const list: Article[] = Array.isArray(data) ? data : [];
      setArticles(list);
      setHasMore(list.length === PAGE_SIZE);
    } catch (error) {
      console.error('Error fetching articles:', error);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-shell articles-feed-page">
      <div className="page-header articles-feed-top">
        <div className="page-header-copy">
          <p className="page-eyebrow">Editorials & notes</p>
          <h1 className="page-title">Articles worth revisiting before the interview loop</h1>
          <p className="page-subtitle">Read explainers, architecture notes, and preparation write-ups from contributors across roles and levels.</p>
        </div>
        {auth?.user && (
          <Link to="/articles/new" className="btn btn-primary write-article-btn">
            <Edit size={16} />
            Write Article
          </Link>
        )}
      </div>

      <div className="glass-panel articles-feed-controls">
        <div className="articles-search-box">
          <Search size={18} className="articles-search-icon" />
          <input
            type="text"
            placeholder="Search articles by title, content, or topic"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="articles-search-input"
            aria-label="Search articles"
          />
        </div>
        <div className="articles-tag-filter-box">
          <input
            type="text"
            placeholder="Filter by tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="articles-tag-input"
            aria-label="Filter by tag"
          />
        </div>
      </div>

      <div className="articles-list">
        {loading ? (
          <div className="articles-loading-state">
            <div className="loading-spinner" />
            <p>Loading articles...</p>
          </div>
        ) : articles.length === 0 ? (
          <div className="articles-empty-state glass-panel">
            <Sparkles size={22} />
            <h3>No articles match the current filters</h3>
            <p>Try a broader search or publish the first write-up for this topic.</p>
            {auth?.user && <Link to="/articles/new" className="btn btn-primary">Write the first article</Link>}
          </div>
        ) : (
          articles.map((article) => (
            <Link
              key={article.id}
              to={`/articles/${article.id}`}
              className="article-card glass-panel"
            >
              <div className="article-card-body">
                <div className="article-card-heading-row">
                  <h3 className="article-card-title">{article.title}</h3>
                  <span className="article-meta-time">{formatTimeAgo(article.created_at)}</span>
                </div>
                <p className="article-card-summary">{article.summary}</p>
              </div>

              <div className="article-card-footer">
                <div className="article-card-tags">
                  {article.tags &&
                    article.tags
                      .split(',')
                      .filter(Boolean)
                      .map((tag, i) => (
                        <span key={i} className="tag tag-article">
                          {tag.trim()}
                        </span>
                      ))}
                </div>

                <div className="article-card-meta">
                  <span className="article-meta-author">
                    <Link to={`/users/${article.author.id}`} className="author-link" style={{ color: 'inherit', textDecoration: 'none' }}>
                      {article.author.full_name}
                      {article.author.is_verified && (
                        <span className="verified-badge" title="Verified Expert">✓</span>
                      )}
                    </Link>
                  </span>
                  <span className="article-meta-stat">
                    <ThumbsUp size={13} />
                    {article.likes_count}
                  </span>
                  <span className="article-meta-stat">
                    <MessageSquare size={13} />
                    {article.comments_count}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {!loading && articles.length > 0 && (
        <div className="articles-pagination">
          <button
            className="btn btn-ghost pagination-btn"
            onClick={() => page > 1 && setPage((p) => p - 1)}
            disabled={page === 1}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
            Previous
          </button>
          <span className="pagination-page">Page {page}</span>
          <button
            className="btn btn-ghost pagination-btn"
            onClick={() => hasMore && setPage((p) => p + 1)}
            disabled={!hasMore}
            aria-label="Next page"
          >
            Next
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default ArticlesFeed;
