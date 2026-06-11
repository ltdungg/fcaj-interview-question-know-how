import { useEffect, useState, useContext } from 'react';
import { MessageSquare, CheckCircle, ChevronDown, ChevronUp, Trash2, Edit2, Check, Search, Plus, X, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { AuthContext } from '../context/AuthContext';
import ModerationModal from '../components/ModerationModal';
import './QuestionsList.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface Author {
  id: number;
  full_name: string;
  is_verified: boolean;
  level: string;
  role: string;
  avatar_url?: string | null;
  reputation_score?: number;
}

interface Answer {
  id: number;
  content: string;
  likes_count: number;
  is_accepted: boolean;
  created_at: string;
  author: Author;
}

interface Question {
  id: number;
  title: string;
  content: string;
  role_category: string;
  level: string;
  tags: string | null;
  likes_count: number;
  created_at: string;
  author: Author;
  answers_count: number;
  answers?: Answer[]; // Loaded on demand
}

const CATEGORIES = [
  'Data Engineer', 'AI Engineer', 'Software Engineer', 'Cloud Engineer', 
  'Full-Stack', 'Frontend', 'Backend', 'Mobile', 'DevOps', 'Security', 'Infrastructure'
];

const LEVELS = ['INTERN', 'FRESHER', 'JUNIOR', 'MID', 'SENIOR', 'PRINCIPAL'];

// Utility to format time ago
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

const QuestionsList = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [topUsers, setTopUsers] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [tagFilter, setTagFilter] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loadingAnswers, setLoadingAnswers] = useState<number | null>(null);

  const [showAskForm, setShowAskForm] = useState(false);
  const [newQTitle, setNewQTitle] = useState('');
  const [newQContent, setNewQContent] = useState('');
  const [newQCategory, setNewQCategory] = useState(CATEGORIES[0]);
  const [newQLevel, setNewQLevel] = useState(LEVELS[2]);
  const [newQTags, setNewQTags] = useState('');

  
  const [modModalOpen, setModModalOpen] = useState(false);
  const [modAction, setModAction] = useState<'delete_question' | 'edit_question' | null>(null);
  const [modQuestionId, setModQuestionId] = useState<number | null>(null);

  const [showEditQForm, setShowEditQForm] = useState(false);
  const [editingQId, setEditingQId] = useState<number | null>(null);

  const [newAnswerContent, setNewAnswerContent] = useState('');
  const [editingAnswerId, setEditingAnswerId] = useState<number | null>(null);
  const [editAnswerContent, setEditAnswerContent] = useState('');

  const auth = useContext(AuthContext);

  useEffect(() => {
    fetchTopUsers();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchQuestions(1, searchQuery, selectedCategory, selectedLevel, tagFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategory, selectedLevel, tagFilter]);

  useEffect(() => {
    fetchQuestions(page, searchQuery, selectedCategory, selectedLevel, tagFilter);
  }, [page]);

  const fetchTopUsers = async () => {
    try {
      const response = await axios.get(`${API_URL}/users/top?limit=5`);
      setTopUsers(response.data);
    } catch (error) {
      console.error('Error fetching top users', error);
    }
  }

  const fetchQuestions = async (
    targetPage: number,
    search: string,
    category: string,
    level: string,
    tag: string,
  ) => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${API_URL}/questions/`, {
        params: {
          search: search || undefined,
          role_category: category || undefined,
          level: level || undefined,
          tag: tag || undefined,
          page: targetPage,
          page_size: PAGE_SIZE,
        },
      });
      const list = Array.isArray(response.data) ? response.data : [];
      setQuestions(list);
      setHasMore(list.length === PAGE_SIZE);
      if (expandedId && !list.some((question) => question.id === expandedId)) {
        setExpandedId(null);
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
      setQuestions([]);
      setHasMore(false);
      setError('Failed to load questions.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnswersForQuestion = async (id: number) => {
    try {
      setLoadingAnswers(id);
      const response = await axios.get(`${API_URL}/questions/${id}?t=${new Date().getTime()}`);
      
      setQuestions(prevQuestions => 
        prevQuestions.map(q => 
          q.id === id ? { ...q, answers: response.data.answers } : q
        )
      );
    } catch (error) {
      console.error('Error fetching answers:', error);
    } finally {
      setLoadingAnswers(null);
    }
  };

  const toggleExpand = (id: number) => {
    if (expandedId === id) {
      setExpandedId(null);
      setNewAnswerContent('');
      setEditingAnswerId(null);
    } else {
      setExpandedId(id);
      const question = questions.find(q => q.id === id);
      if (question && !question.answers) {
        fetchAnswersForQuestion(id);
      }
    }
  };

  
  const canModifyQuestion = (authorId: number) => {
    if (!auth?.user) return false;
    return auth.user.id === authorId || ['ADMIN', 'EXPERT'].includes(auth.user.role);
  };

  const handleEditQuestionClick = (q: Question) => {
    setEditingQId(q.id);
    setNewQTitle(q.title);
    setNewQContent(q.content);
    setNewQCategory(q.role_category);
    setNewQLevel(q.level);
    setNewQTags(q.tags || '');
    setShowEditQForm(true);
  };

  const handleSaveQuestionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQId) return;
    const q = questions.find(x => x.id === editingQId);
    if (!q) return;

    if (q.author.id === auth?.user?.id) {
      await executeEditQuestion(editingQId, '');
    } else {
      setModAction('edit_question');
      setModQuestionId(editingQId);
      setModModalOpen(true);
    }
  };

  const executeEditQuestion = async (qId: number, reason: string) => {
    try {
      const response = await axios.put(`${API_URL}/questions/${qId}`, {
        title: newQTitle.trim(),
        content: newQContent.trim(),
        role_category: newQCategory,
        level: newQLevel,
        tags: newQTags.trim(),
        reason: reason || undefined
      });
      setQuestions(prev => prev.map(q => q.id === qId ? { ...q, ...response.data } : q));
      setShowEditQForm(false);
      setModModalOpen(false);
      setEditingQId(null);
    } catch (error) {
      console.error('Failed to edit question', error);
      setError('Failed to update question.');
    }
  };

  const handleDeleteQuestionClick = (e: React.MouseEvent, qId: number, authorId: number) => {
    e.stopPropagation();
    if (authorId === auth?.user?.id) {
      if (confirm('Are you sure you want to delete this question?')) {
        executeDeleteQuestion(qId, '');
      }
    } else {
      setModAction('delete_question');
      setModQuestionId(qId);
      setModModalOpen(true);
    }
  };

  const executeDeleteQuestion = async (qId: number, reason: string) => {
    try {
      await axios.delete(`${API_URL}/questions/${qId}`, {
        params: { reason: reason || undefined }
      });
      setQuestions(prev => prev.filter(q => q.id !== qId));
      setModModalOpen(false);
    } catch (error) {
      console.error('Failed to delete question', error);
      setError('Failed to delete question.');
    }
  };

  const handleModConfirm = (reason: string) => {
    if (!modQuestionId) return;
    if (modAction === 'edit_question') {
      executeEditQuestion(modQuestionId, reason);
    } else if (modAction === 'delete_question') {
      executeDeleteQuestion(modQuestionId, reason);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth?.user) {
      setError('Please login to ask a question.');
      return;
    }

    setError('');
    try {
      await axios.post(`${API_URL}/questions/`, {
        title: newQTitle.trim(),
        content: newQContent.trim(),
        role_category: newQCategory,
        level: newQLevel,
        tags: newQTags.trim()
      });

      setShowAskForm(false);
      setNewQTitle('');
      setNewQContent('');
      setNewQTags('');
      setPage(1);
      fetchQuestions(1, searchQuery, selectedCategory, selectedLevel, tagFilter);
    } catch (error) {
      console.error('Failed to create question', error);
      setError('Failed to create question.');
    }
  };

  const handleVoteQuestion = async (e: React.MouseEvent, qId: number, value: number) => {
    e.stopPropagation();
    if (!auth?.user) {
      setError('Please login to vote.');
      return;
    }
    setError('');
    try {
      const res = await axios.post(`${API_URL}/questions/${qId}/vote`, { value });
      setQuestions(prev => prev.map(q => q.id === qId ? { ...q, likes_count: res.data.likes_count } : q));
    } catch (error) {
      console.error('Vote failed', error);
      setError('Failed to vote on question.');
    }
  };

  const handleVoteAnswer = async (aId: number, qId: number, value: number) => {
    if (!auth?.user) {
      setError('Please login to vote.');
      return;
    }
    setError('');
    try {
      const res = await axios.post(`${API_URL}/answers/${aId}/vote`, { value });
      setQuestions(prev => prev.map(q => {
        if (q.id === qId && q.answers) {
          const newAnswers = q.answers.map(a => a.id === aId ? { ...a, likes_count: res.data.likes_count } : a);
          return { ...q, answers: newAnswers };
        }
        return q;
      }));
    } catch (error) {
      console.error('Vote answer failed', error);
      setError('Failed to vote on answer.');
    }
  };

  const handleSubmitAnswer = async (qId: number) => {
    if (!newAnswerContent.trim()) return;
    setError('');
    try {
      await axios.post(`${API_URL}/questions/${qId}/answers/`, { content: newAnswerContent.trim() });
      setNewAnswerContent('');
      await fetchAnswersForQuestion(qId);
      setQuestions(prev => prev.map(q => q.id === qId ? { ...q, answers_count: q.answers_count + 1 } : q));
    } catch (error) {
      console.error('Failed to post answer', error);
      setError('Failed to post answer.');
    }
  };

  const handleDeleteAnswer = async (aId: number, qId: number) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    setError('');
    try {
      await axios.delete(`${API_URL}/answers/${aId}`);
      setQuestions(prev => prev.map(q => {
        if (q.id === qId && q.answers) {
          return { ...q, answers: q.answers.filter(a => a.id !== aId), answers_count: Math.max(0, q.answers_count - 1) };
        }
        return q;
      }));
    } catch (error) {
      console.error('Failed to delete', error);
      setError('Failed to delete answer.');
    }
  };

  const handleSaveEdit = async (aId: number, qId: number) => {
    if (!editAnswerContent.trim()) return;
    setError('');
    try {
      await axios.put(`${API_URL}/answers/${aId}`, { content: editAnswerContent.trim() });
      setQuestions(prev => prev.map(q => {
        if (q.id === qId && q.answers) {
          const updatedAnswers = q.answers.map(a => a.id === aId ? { ...a, content: editAnswerContent.trim() } : a);
          return { ...q, answers: updatedAnswers };
        }
        return q;
      }));
      setEditingAnswerId(null);
    } catch (error) {
      console.error('Failed to edit', error);
      setError('Failed to update answer.');
    }
  };

  const handleAcceptAnswer = async (aId: number, qId: number) => {
    setError('');
    try {
      await axios.patch(`${API_URL}/answers/${aId}/accept`);
      setQuestions(prev => prev.map(q => {
        if (q.id === qId && q.answers) {
          const updatedAnswers = q.answers.map(a => ({ ...a, is_accepted: a.id === aId }));
          return { ...q, answers: updatedAnswers };
        }
        return q;
      }));
    } catch (error) {
      console.error('Failed to accept answer', error);
      setError('Only Admin or Expert can accept answers.');
    }
  };

  const displayedQuestions = questions;

  const handlePrevPage = () => {
    if (page > 1) {
      setPage((prev) => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (hasMore) {
      setPage((prev) => prev + 1);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedLevel('');
    setTagFilter('');
    setPage(1);
  };

  return (
    <div className="questions-page" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      
      {/* Big Search Bar on Top */}
      <div className="top-search-container">
        <div className="giant-search-box">
          <Search size={24} className="search-icon-giant" />
          <input 
            type="text" 
            placeholder="Search thousands of interview questions..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input-giant"
          />
        </div>
      </div>

      <div className="questions-header">
        <h2>Interview Questions</h2>
        <button className="btn btn-primary" onClick={() => setShowAskForm(true)}>
          <Plus size={18} /> Ask a Question
        </button>
      </div>

      {error && (
        <div className="glass-panel" style={{ color: '#fca5a5', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '1rem 1.25rem' }}>
          {error}
        </div>
      )}

      {showAskForm && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h3>Ask a New Question</h3>
              <button className="btn-icon" onClick={() => setShowAskForm(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateQuestion} className="ask-form">
              <div className="form-group">
                <label>Title</label>
                <input required type="text" value={newQTitle} onChange={(e) => setNewQTitle(e.target.value)} placeholder="E.g., How does Docker work?" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category (Main Tag)</label>
                  <select value={newQCategory} onChange={(e) => setNewQCategory(e.target.value)}>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Level</label>
                  <select value={newQLevel} onChange={(e) => setNewQLevel(e.target.value)}>
                    {LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Tags (Comma separated, optional)</label>
                <input type="text" value={newQTags} onChange={(e) => setNewQTags(e.target.value)} placeholder="e.g., docker, container, backend" />
              </div>
              <div className="form-group">
                <label>Content (Markdown supported)</label>
                <textarea required value={newQContent} onChange={(e) => setNewQContent(e.target.value)} className="answer-textarea" placeholder="Explain your question in detail..."></textarea>
              </div>
              <div className="glass-panel" style={{ padding: '1rem' }}>
                <h4 style={{ marginBottom: '0.75rem' }}>Preview</h4>
                <div className="markdown-body">
                  {newQContent.trim() ? <ReactMarkdown>{newQContent}</ReactMarkdown> : <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Your Markdown preview will appear here.</p>}
                </div>
              </div>
              <button type="submit" className="btn btn-primary">Post Question</button>
            </form>
          </div>
        </div>
      )}


      {showEditQForm && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel">
            <div className="modal-header">
              <h3>Edit Question</h3>
              <button className="btn-icon" onClick={() => { setShowEditQForm(false); setEditingQId(null); }}><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveQuestionEdit} className="ask-form">
              <div className="form-group">
                <label>Title</label>
                <input required type="text" value={newQTitle} onChange={(e) => setNewQTitle(e.target.value)} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select value={newQCategory} onChange={(e) => setNewQCategory(e.target.value)}>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Level</label>
                  <select value={newQLevel} onChange={(e) => setNewQLevel(e.target.value)}>
                    {LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Tags (Comma separated, optional)</label>
                <input type="text" value={newQTags} onChange={(e) => setNewQTags(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Content (Markdown supported)</label>
                <textarea required value={newQContent} onChange={(e) => setNewQContent(e.target.value)} className="answer-textarea"></textarea>
              </div>
              <button type="submit" className="btn btn-primary">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      <ModerationModal
        isOpen={modModalOpen}
        title={modAction === 'delete_question' ? 'Delete Question' : 'Edit Question'}
        actionText={modAction === 'delete_question' ? 'Delete' : 'Save'}
        onConfirm={handleModConfirm}
        onCancel={() => setModModalOpen(false)}
      />

      <div className="questions-layout">
        <aside className="filters-panel glass-panel">
          <div className="filter-group">
            <h3>Filters</h3>
            <h4>Category</h4>
            <select
              className="level-filter-select"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All categories</option>
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          <div className="filter-group mt-2">
            <h4>Level</h4>
            <select
              className="level-filter-select"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
            >
              <option value="">All levels</option>
              {LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
            </select>
          </div>

          <div className="filter-group mt-2">
            <h4>Tag</h4>
            <input
              type="text"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="e.g. aws"
              className="level-filter-select"
            />
          </div>

          <button className="btn btn-outline" style={{ marginTop: '1rem', width: '100%' }} onClick={clearFilters}>
            Clear filters
          </button>

          <div className="filter-group mt-2">
            <h3>Top Users</h3>
            <div className="top-users-list">
              {topUsers.map((user, idx) => (
                <div key={user.id} className="top-user-item">
                  <div className="author-info">
                    <Link to={`/users/${user.id}`} className="author-link" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'inherit', textDecoration: 'none' }}>
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="Avatar" className="author-avatar" />
                      ) : (
                        <div className="author-avatar placeholder">{user.full_name.charAt(0)}</div>
                      )}
                      <div className="author-name">
                        {user.full_name}
                      </div>
                    </Link>
                  </div>
                  <span className="top-user-rank">#{idx + 1}</span>
                  <span className="top-user-score">{user.reputation_score} rep</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <div className="questions-list">
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner" />
              <p>Loading questions...</p>
            </div>
          ) : displayedQuestions.length === 0 ? (
            <div className="empty-state glass-panel">
              <p>No questions found with the current filters.</p>
            </div>
          ) : (
            displayedQuestions.map((q) => (
              <div
                key={q.id}
                className={`question-card glass-panel ${expandedId === q.id ? 'expanded' : ''}`}
                onClick={() => toggleExpand(q.id)}
              >
                <div className="question-card-header-main">
                  <h3 className="question-card-title">{q.title}</h3>
                  <div className="expand-icon">
                    {expandedId === q.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </div>
                
                <div className={`question-card-excerpt ${expandedId === q.id ? 'full-content' : ''}`}>
                  <ReactMarkdown>{q.content}</ReactMarkdown>
                </div>
                
                <div className="question-card-footer">
                  <div className="question-card-tags">
                    <span className="tag tag-role">{q.role_category}</span>
                    <span className="tag tag-level">{q.level}</span>
                    {q.tags && q.tags.split(',').filter(Boolean).map((svc, i) => (
                      <span key={i} className="tag tag-service">
                        {svc.trim()}
                      </span>
                    ))}
                  </div>
                  
                  <div className="question-card-meta-bottom">
                    <div className="voting-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="btn-icon upvote" onClick={(e) => handleVoteQuestion(e, q.id, 1)}>
                        <ArrowUp size={16} />
                      </button>
                      <span className="vote-count">{q.likes_count}</span>
                      <button className="btn-icon downvote" onClick={(e) => handleVoteQuestion(e, q.id, -1)}>
                        <ArrowDown size={16} />
                      </button>
                    </div>


                    <div className="question-card-stats">
                      {canModifyQuestion(q.author.id) && (
                        <>
                          <button className="stat btn-icon" onClick={(e) => { e.stopPropagation(); handleEditQuestionClick(q); }}>
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button className="stat btn-icon text-red" onClick={(e) => handleDeleteQuestionClick(e, q.id, q.author.id)}>
                            <Trash2 size={12} /> Xóa
                          </button>
                        </>
                      )}
                      <span className="stat">
                        <MessageSquare size={14} /> {q.answers_count}
                      </span>

                      <span className="stat text-muted">
                         {formatTimeAgo(q.created_at)}
                      </span>
                      <span className="stat author">
                        <Link to={`/users/${q.author.id}`} className="author-link" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'inherit', textDecoration: 'none' }}>
                          {q.author.avatar_url && (
                            <img src={q.author.avatar_url} alt="Avatar" className="author-avatar" />
                          )}
                          {q.author.full_name}
                        </Link>
                        {q.author.is_verified && (
                          <div className="expert-badge-container">
                             <CheckCircle size={12} className="verified-icon" />
                             <span className="expert-tooltip">Chuyên gia</span>
                          </div>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded Answers Section */}
                {expandedId === q.id && (
                  <div className="answers-dropdown" onClick={(e) => e.stopPropagation()}>
                    <h4>Comments ({q.answers_count})</h4>
                    
                    {loadingAnswers === q.id ? (
                       <div className="loading-answers">
                          <div className="loading-spinner-small" />
                          <span>Loading answers...</span>
                       </div>
                    ) : (
                      <div className="answers-list">
                        {q.answers && q.answers.length > 0 ? (
                          q.answers.map((ans) => (
                            <div key={ans.id} className={`answer-item ${ans.is_accepted ? 'accepted' : ''}`}>
                               {ans.is_accepted && (
                                 <div className="accepted-badge-small">
                                   <CheckCircle size={12} /> Đã được kiểm duyệt bởi chuyên gia
                                 </div>
                               )}
                               
                               {editingAnswerId === ans.id ? (
                                  <div className="edit-answer-form">
                                    <textarea 
                                      value={editAnswerContent}
                                      onChange={(e) => setEditAnswerContent(e.target.value)}
                                      className="answer-textarea"
                                    />
                                    <div className="edit-actions">
                                      <button onClick={() => setEditingAnswerId(null)} className="btn btn-sm btn-ghost">Cancel</button>
                                      <button onClick={() => handleSaveEdit(ans.id, q.id)} className="btn btn-sm btn-primary">Save</button>
                                    </div>
                                  </div>
                               ) : (
                                  <div className="answer-content markdown-body">
                                    <ReactMarkdown>{ans.content}</ReactMarkdown>
                                  </div>
                               )}
                               
                               <div className="answer-meta">
                                  <div className="answer-actions">
                                    
                                    <div className="voting-actions-small">
                                      <button className="btn-icon upvote" onClick={() => handleVoteAnswer(ans.id, q.id, 1)}>
                                        <ArrowUp size={14} />
                                      </button>
                                      <span className="vote-count">{ans.likes_count}</span>
                                      <button className="btn-icon downvote" onClick={() => handleVoteAnswer(ans.id, q.id, -1)}>
                                        <ArrowDown size={14} />
                                      </button>
                                    </div>
                                    
                                    {/* Action items for Answer Author OR Admin */}
                                    {auth?.user && (auth.user.id === ans.author.id || auth.user.role === 'ADMIN') && editingAnswerId !== ans.id && (
                                      <>
                                        <button className="stat btn-icon" onClick={() => { setEditingAnswerId(ans.id); setEditAnswerContent(ans.content); }}>
                                          <Edit2 size={12} /> Sửa
                                        </button>
                                        <button className="stat btn-icon text-red" onClick={() => handleDeleteAnswer(ans.id, q.id)}>
                                          <Trash2 size={12} /> Xóa
                                        </button>
                                      </>
                                    )}

                                    {/* Accept button for Admin/Expert */}
                                    {auth?.user && (auth.user.role === 'ADMIN' || auth.user.role === 'EXPERT') && !ans.is_accepted && (
                                      <button className="stat btn-icon text-green" onClick={() => handleAcceptAnswer(ans.id, q.id)}>
                                        <Check size={12} /> Duyệt comment
                                      </button>
                                    )}
                                  </div>
                                  
                                  <span className="stat author">
                                    <div className="answer-author">
                                      <Link to={`/users/${ans.author.id}`} className="author-link" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'inherit', textDecoration: 'none' }}>
                                        {ans.author.avatar_url && (
                                          <img src={ans.author.avatar_url} alt="Avatar" className="author-avatar" />
                                        )}
                                        {ans.author.full_name}
                                      </Link>
                                      {ans.author.is_verified && (
                                        <div className="expert-badge-container">
                                           <CheckCircle size={12} className="verified-icon" />
                                           <span className="expert-tooltip">Chuyên gia</span>
                                        </div>
                                      )}
                                      <span className="text-muted answer-date">
                                        • {formatTimeAgo(ans.created_at)}
                                      </span>
                                    </div>
                                  </span>
                               </div>
                            </div>
                          ))
                        ) : (
                          <p className="no-answers">Chưa có bình luận nào.</p>
                        )}
                        
                        {/* Write Comment Form */}
                        {auth?.user ? (
                          <div className="write-answer-section">
                            <textarea
                              placeholder="Viết bình luận hoặc câu trả lời của bạn... (Hỗ trợ Markdown)"
                              value={newAnswerContent}
                              onChange={(e) => setNewAnswerContent(e.target.value)}
                              className="answer-textarea"
                            />
                            <div className="glass-panel" style={{ width: '100%', padding: '1rem' }}>
                              <h4 style={{ marginBottom: '0.75rem' }}>Preview</h4>
                              <div className="markdown-body">
                                {newAnswerContent.trim() ? <ReactMarkdown>{newAnswerContent}</ReactMarkdown> : <p style={{ color: 'var(--text-muted)', marginBottom: 0 }}>Your answer preview will appear here.</p>}
                              </div>
                            </div>
                            <button onClick={() => handleSubmitAnswer(q.id)} className="btn btn-primary" disabled={!newAnswerContent.trim()}>
                              Gửi bình luận
                            </button>
                          </div>
                        ) : (
                          <p className="login-prompt">Vui lòng đăng nhập để bình luận.</p>
                        )}

                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {!loading && displayedQuestions.length > 0 && (
            <div className="articles-pagination">
              <button
                className="btn btn-ghost pagination-btn"
                onClick={handlePrevPage}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              <span className="pagination-page">Page {page}</span>
              <button
                className="btn btn-ghost pagination-btn"
                onClick={handleNextPage}
                disabled={!hasMore}
                aria-label="Next page"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuestionsList;
