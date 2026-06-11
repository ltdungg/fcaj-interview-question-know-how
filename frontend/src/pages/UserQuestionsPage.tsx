import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { ChevronLeft, MessageSquare, ArrowUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import './QuestionsList.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const UserQuestionsPage = () => {
  const { id } = useParams<{ id: string }>();
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authorInfo, setAuthorInfo] = useState<any>(null);

  useEffect(() => {
    const fetchAuthorAndQuestions = async () => {
      setLoading(true);
      try {
        const [profileRes, questionsRes] = await Promise.all([
          axios.get(`${API_URL}/users/${id}/profile`),
          axios.get(`${API_URL}/questions/`, { params: { author_id: id, page_size: 50 } })
        ]);
        setAuthorInfo(profileRes.data.user);
        setQuestions(questionsRes.data);
      } catch (err) {
        console.error(err);
        setError('Failed to load user questions.');
      } finally {
        setLoading(false);
      }
    };
    fetchAuthorAndQuestions();
  }, [id]);

  if (loading) return <div className="page-shell"><div className="loading-spinner" /><p>Loading...</p></div>;
  if (error) return <div className="page-shell"><div className="banner banner-error">{error}</div></div>;

  return (
    <div className="page-shell" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div className="glass-panel" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
        <Link to={`/users/${id}`} className="btn-icon" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          <ChevronLeft size={20} /> Back to Profile
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {authorInfo?.avatar_url ? (
            <img src={authorInfo.avatar_url} alt="Avatar" style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'linear-gradient(135deg, #ff9900, #ff7700)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold' }}>{authorInfo?.full_name?.charAt(0)}</div>
          )}
          <div>
            <h1 style={{ margin: 0 }}>Questions by {authorInfo?.full_name}</h1>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>{questions.length} questions asked</p>
          </div>
        </div>
      </div>

      <div className="questions-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {questions.length === 0 ? (
          <div className="glass-panel empty-state">This user hasn't asked any questions yet.</div>
        ) : (
          questions.map(q => (
            <Link to={`/questions/${q.id}`} key={q.id} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="question-card glass-panel" style={{ cursor: 'pointer', transition: 'all 0.2s', padding: '1.5rem' }}>
                <h3 className="question-card-title">{q.title}</h3>
                <div className="question-card-excerpt" style={{ color: 'var(--text-muted)', marginBottom: '1rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  <ReactMarkdown>{q.content}</ReactMarkdown>
                </div>
                <div className="question-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="question-card-tags">
                    <span className="tag tag-role">{q.role_category}</span>
                    <span className="tag tag-level">{q.level}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><ArrowUp size={16} /> {q.likes_count} likes</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><MessageSquare size={16} /> {q.answers_count} answers</span>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export default UserQuestionsPage;
