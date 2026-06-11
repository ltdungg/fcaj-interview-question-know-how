import { useEffect, useState, useContext } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ThumbsUp, CheckCircle, ArrowLeft, MessageSquare, Edit2, Trash2 } from 'lucide-react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import ModerationModal from '../components/ModerationModal';
import './QuestionDetail.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface Author {
  id: number;
  email: string;
  full_name: string;
  role: string;
  level: string;
  is_verified: boolean;
  reputation_score: number;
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
  tags: string | null;
  likes_count: number;
  created_at: string;
  author: Author;
  answers: Answer[];
  answers_count: number;
}

const QuestionDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const [question, setQuestion] = useState<Question | null>(null);
  const [newAnswer, setNewAnswer] = useState('');
  const [loading, setLoading] = useState(true);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  // Moderation State
  const [modModalOpen, setModModalOpen] = useState(false);
  const [modAction, setModAction] = useState<'delete_question' | 'edit_question' | null>(null);

  useEffect(() => {
    fetchQuestion();
  }, [id]);

  const fetchQuestion = async () => {
    try {
      const response = await axios.get(`${API_URL}/questions/${id}`);
      setQuestion(response.data);
    } catch (error) {
      console.error('Error fetching question:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLikeQuestion = async () => {
    try {
      const response = await axios.post(`${API_URL}/questions/${id}/vote`, { value: 1 });
      if (question) {
        setQuestion({ ...question, likes_count: response.data.likes_count });
      }
    } catch (error) {
      console.error('Error liking question:', error);
    }
  };

  const handleLikeAnswer = async (answerId: number) => {
    try {
      const response = await axios.post(`${API_URL}/answers/${answerId}/vote`, { value: 1 });
      if (question) {
        const updatedAnswers = question.answers.map(a =>
          a.id === answerId ? { ...a, likes_count: response.data.likes_count } : a
        );
        setQuestion({ ...question, answers: updatedAnswers });
      }
    } catch (error) {
      console.error('Error liking answer:', error);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnswer.trim()) return;
    try {
      await axios.post(`${API_URL}/questions/${id}/answers/`, {
        content: newAnswer,
      });
      setNewAnswer('');
      fetchQuestion();
    } catch (error) {
      console.error('Error submitting answer:', error);
    }
  };

  // --- Moderation Controls ---
  const canModify = (authorId: number) => {
    if (!auth?.user) return false;
    return auth.user.id === authorId || ['ADMIN', 'EXPERT'].includes(auth.user.role);
  };

  const isAuthor = (authorId: number) => {
    return auth?.user?.id === authorId;
  };

  const handleEditClick = () => {
    if (question) {
      setEditTitle(question.title);
      setEditContent(question.content);
      setIsEditing(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!question) return;
    if (isAuthor(question.author.id)) {
      await executeEdit('');
    } else {
      setModAction('edit_question');
      setModModalOpen(true);
    }
  };

  const executeEdit = async (reason: string) => {
    try {
      const response = await axios.put(`${API_URL}/questions/${id}`, {
        title: editTitle,
        content: editContent,
        reason: reason || undefined
      });
      setQuestion(response.data);
      setIsEditing(false);
      setModModalOpen(false);
    } catch (error) {
      console.error('Error editing question:', error);
    }
  };

  const handleDeleteClick = () => {
    if (!question) return;
    if (isAuthor(question.author.id)) {
      if (window.confirm("Are you sure you want to delete this question?")) {
        executeDelete('');
      }
    } else {
      setModAction('delete_question');
      setModModalOpen(true);
    }
  };

  const executeDelete = async (reason: string) => {
    try {
      await axios.delete(`${API_URL}/questions/${id}`, {
        params: { reason: reason || undefined }
      });
      navigate('/questions');
    } catch (error) {
      console.error('Error deleting question:', error);
    }
  };

  const handleModConfirm = (reason: string) => {
    if (modAction === 'edit_question') {
      executeEdit(reason);
    } else if (modAction === 'delete_question') {
      executeDelete(reason);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <p>Loading question...</p>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="not-found glass-panel">
        <h2>Question not found</h2>
        <Link to="/questions" className="btn btn-primary">Back to Questions</Link>
      </div>
    );
  }

  return (
    <div className="question-detail-container">
      <Link to="/questions" className="back-link">
        <ArrowLeft size={18} /> Back to Questions
      </Link>

      {/* Question */}
      <div className="question-card glass-panel">
        <div className="question-header">
          <div className="question-tags">
            <span className="tag tag-role">{question.role_category}</span>
            {question.tags?.split(',')?.map((svc, i) => (
              <span key={i} className="tag tag-service">{svc.trim()}</span>
            ))}
          </div>
          {isEditing ? (
            <input 
              type="text" 
              value={editTitle} 
              onChange={e => setEditTitle(e.target.value)} 
              style={{ width: '100%', fontSize: '1.5rem', marginBottom: '1rem', padding: '0.5rem', background: 'var(--bg-alt)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
            />
          ) : (
            <h1 className="question-title">{question.title}</h1>
          )}
        </div>

        <div className="question-content">
          {isEditing ? (
            <textarea 
              value={editContent} 
              onChange={e => setEditContent(e.target.value)} 
              rows={8}
              style={{ width: '100%', padding: '0.5rem', background: 'var(--bg-alt)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
            />
          ) : (
            <p>{question.content}</p>
          )}
        </div>

        {isEditing && (
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={() => setIsEditing(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSaveEdit}>Save Changes</button>
          </div>
        )}

        <div className="question-meta" style={{ marginTop: '2rem' }}>
          <div className="meta-left">
            <button className="vote-btn" onClick={handleLikeQuestion}>
              <ThumbsUp size={18} />
              <span>{question.likes_count}</span>
            </button>
            <span className="meta-item">
              <MessageSquare size={16} />
              {question.answers.length} answers
            </span>
          </div>
          <div className="author-info">
            <div className="author-details">
              <span className="author-name">
                {question.author.full_name}
                {question.author.is_verified && (
                  <CheckCircle size={14} className="verified-badge" />
                )}
              </span>
              <span className="author-level">{question.author.level}</span>
            </div>
            <span className="question-date">
              {new Date(question.created_at).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric'
              })}
            </span>
          </div>
        </div>
        
        {!isEditing && canModify(question.author.id) && (
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
            <button 
              className="btn btn-secondary" 
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem' }}
              onClick={handleEditClick}
            >
              <Edit2 size={16} /> Edit
            </button>
            <button 
              className="btn btn-secondary" 
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', color: '#ef4444' }}
              onClick={handleDeleteClick}
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Answers */}
      <div className="answers-section">
        <h2 className="answers-title">
          {question.answers.length} {question.answers.length === 1 ? 'Answer' : 'Answers'}
        </h2>

        {question.answers.map((answer) => (
          <div
            key={answer.id}
            className={`answer-card glass-panel ${answer.is_accepted ? 'accepted' : ''}`}
          >
            {answer.is_accepted && (
              <div className="accepted-badge">
                <CheckCircle size={16} /> Accepted Answer
              </div>
            )}
            <div className="answer-content">
              <p>{answer.content}</p>
            </div>
            <div className="answer-meta">
              <button className="vote-btn" onClick={() => handleLikeAnswer(answer.id)}>
                <ThumbsUp size={16} />
                <span>{answer.likes_count}</span>
              </button>
              <div className="author-info">
                <span className="author-name">
                  {answer.author.full_name}
                  {answer.author.is_verified && (
                     <CheckCircle size={14} className="verified-badge" />
                  )}
                </span>
                <span className="author-level">{answer.author.level}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Post Answer Form */}
      <div className="post-answer glass-panel">
        <h3>Your Answer</h3>
        {auth?.user ? (
          <form onSubmit={handleSubmitAnswer}>
            <textarea
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              placeholder="Write your answer here... (Markdown supported)"
              rows={6}
            />
            <button type="submit" className="btn btn-primary">
              Post Answer
            </button>
          </form>
        ) : (
          <p>Please <Link to="/login" style={{ color: 'var(--primary)' }}>login</Link> to post an answer.</p>
        )}
      </div>

      <ModerationModal
        isOpen={modModalOpen}
        title={modAction === 'delete_question' ? 'Delete Question' : 'Edit Question'}
        actionText={modAction === 'delete_question' ? 'Delete' : 'Save Changes'}
        onConfirm={handleModConfirm}
        onCancel={() => setModModalOpen(false)}
      />
    </div>
  );
};

export default QuestionDetail;
