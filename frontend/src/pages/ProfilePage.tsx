import { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './ProfilePage.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface ProfileUser {
  id: number;
  email: string;
  full_name: string;
  role: string;
  job_title: string | null;
  level: string;
  is_verified: boolean;
  reputation_score: number;
  avatar_url: string | null;
}

interface ProfileQuestion {
  id: number;
  title: string;
  level: string;
  role_category: string;
  answers_count: number;
}

interface ProfileAnswer {
  id: number;
  question_id: number;
  content: string;
  likes_count: number;
  is_accepted: boolean;
}

interface ProfileArticle {
  id: number;
  title: string;
  summary: string;
  likes_count: number;
  comments_count: number;
}

interface ProfileResponse {
  user: ProfileUser;
  questions: ProfileQuestion[];
  answers: ProfileAnswer[];
  articles: ProfileArticle[];
}

const ProfilePage = () => {
  const { id } = useParams<{ id: string }>();
  const auth = useContext(AuthContext);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'articles' | 'questions' | 'answers'>('articles');

  const isOwnProfile = !id || Number(id) === auth?.user?.id;

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError('');
      setSuccess('');
      try {
        const endpoint = isOwnProfile ? `${API_URL}/users/me/profile` : `${API_URL}/users/${id}/profile`;
        const response = await axios.get(endpoint);
        setProfile(response.data);
        setFullName(response.data.user.full_name);
        setAvatarUrl(response.data.user.avatar_url ?? '');
      } catch (err) {
        console.error('Failed to load profile', err);
        setError('Failed to load profile.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [id, isOwnProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const response = await axios.put(`${API_URL}/users/me/profile`, {
        full_name: fullName,
        avatar_url: avatarUrl,
      });
      setProfile((prev) => prev ? { ...prev, user: response.data } : prev);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      console.error('Failed to update profile', err);
      setError('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="article-detail-loading"><div className="loading-spinner" /><p>Loading profile...</p></div>;
  }

  if (error && !profile) {
    return <div className="banner banner-error">{error}</div>;
  }

  if (!profile) {
    return null;
  }

  return (
    <div className="page-shell profile-page">
      <div className="profile-hero">
        <div className="profile-cover"></div>
        <div className="profile-hero-content">
          <div className="profile-hero-main">
            {profile.user.avatar_url ? (
              <img src={profile.user.avatar_url} alt={profile.user.full_name} className="profile-avatar" />
            ) : (
              <div className="profile-avatar profile-avatar-placeholder">{profile.user.full_name.charAt(0)}</div>
            )}
            <div className="profile-hero-copy">
              <h1 className="profile-title">{profile.user.full_name}</h1>
              <div className="profile-badges">
                <span className="badge-reputation">
                  ⭐ {profile.user.reputation_score} Reputation
                </span>
                <span className="tag tag-level">{profile.user.level}</span>
                <span className="tag tag-role">{profile.user.job_title || 'Thành viên'}</span>
              </div>
            </div>
          </div>
          <div className="profile-stats-grid">
            <div className="profile-stat-card" onClick={() => setActiveTab('articles')}>
              <strong>{profile.articles.length}</strong><span>Articles</span>
            </div>
            <Link to={`/users/${profile.user.id}/questions`} className="profile-stat-card">
              <strong>{profile.questions.length}</strong><span>Questions</span>
            </Link>
            <div className="profile-stat-card" onClick={() => setActiveTab('answers')}>
              <strong>{profile.answers.length}</strong><span>Answers</span>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="banner banner-error">{error}</div>}
      {success && <div className="banner banner-success">{success}</div>}

      {isOwnProfile && (
        <div className="glass-panel profile-edit-card">
          <div className="page-header-copy">
            <p className="page-eyebrow">Edit basics</p>
            <h2 className="section-title">Update your public profile</h2>
          </div>
          <form onSubmit={handleSave} className="profile-edit-form">
            <div className="form-group">
              <label htmlFor="full-name">Full name</label>
              <input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="form-group">
              <label htmlFor="avatar-url">Avatar URL</label>
              <input id="avatar-url" value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
            </div>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </div>
      )}

      <div className="profile-tabs-container">
        <button 
          className={`profile-tab ${activeTab === 'articles' ? 'active' : ''}`} 
          onClick={() => setActiveTab('articles')}
        >
          Articles <span className="profile-tab-badge">{profile.articles.length}</span>
        </button>
        <button 
          className={`profile-tab ${activeTab === 'questions' ? 'active' : ''}`} 
          onClick={() => setActiveTab('questions')}
        >
          Questions <span className="profile-tab-badge">{profile.questions.length}</span>
        </button>
        <button 
          className={`profile-tab ${activeTab === 'answers' ? 'active' : ''}`} 
          onClick={() => setActiveTab('answers')}
        >
          Answers <span className="profile-tab-badge">{profile.answers.length}</span>
        </button>
      </div>

      <div className="profile-sections">
        {activeTab === 'articles' && (
          <div>
            {profile.articles.length === 0 ? <p className="page-subtitle">No articles yet.</p> : profile.articles.map((article) => (
              <div key={article.id} className="profile-item" style={{ marginBottom: '1rem' }}>
                <Link to={`/articles/${article.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><h4 className="profile-item-title">{article.title}</h4></Link>
                <p className="profile-item-excerpt">{article.summary}</p>
                <div className="profile-item-meta">
                  <span>👍 {article.likes_count} likes</span>
                  <span>💬 {article.comments_count} comments</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'questions' && (
          <div>
            {profile.questions.length === 0 ? <p className="page-subtitle">No questions yet.</p> : (
              <>
                {profile.questions.slice(0, 5).map((question) => (
                  <div key={question.id} className="profile-item" style={{ marginBottom: '1rem' }}>
                    <Link to={`/questions/${question.id}`} style={{ color: 'inherit', textDecoration: 'none' }}><h4 className="profile-item-title">{question.title}</h4></Link>
                    <div className="profile-item-meta" style={{ marginTop: '0.5rem' }}>
                      <span className="tag tag-role">{question.role_category}</span>
                      <span className="tag tag-level">{question.level}</span>
                      <span>💬 {question.answers_count} answers</span>
                    </div>
                  </div>
                ))}
                {profile.questions.length > 5 && (
                  <Link to={`/users/${profile.user.id}/questions`} className="profile-view-all-btn">
                    View all {profile.questions.length} questions
                  </Link>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'answers' && (
          <div>
            {profile.answers.length === 0 ? <p className="page-subtitle">No answers yet.</p> : profile.answers.map((answer) => (
              <div key={answer.id} className="profile-item" style={{ marginBottom: '1rem' }}>
                <Link to={`/questions/${answer.question_id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                  <p className="profile-item-excerpt">{answer.content}</p>
                </Link>
                <div className="profile-item-meta">
                  <span>👍 {answer.likes_count} likes</span>
                  {answer.is_accepted && <span style={{ color: '#10b981', fontWeight: 600 }}>✓ Accepted</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
