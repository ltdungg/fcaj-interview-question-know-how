import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { adminApi } from '../api/admin';
import type { AdminStats } from '../api/admin';
import { Users, FileText, HelpCircle, MessageSquare, ShieldCheck, Trash2 } from 'lucide-react';
import './AdminPage.css';

const AdminPage = () => {
  const auth = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'users' | 'questions'>('dashboard');
  
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [questionSearch, setQuestionSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'users') {
      const timer = setTimeout(() => {
        fetchData();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [userSearch]);

  useEffect(() => {
    if (activeTab === 'questions') {
      const timer = setTimeout(() => {
        fetchData();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [questionSearch]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'dashboard') {
        const data = await adminApi.getStats();
        setStats(data);
      } else if (activeTab === 'users') {
        const data = await adminApi.getUsers(userSearch);
        setUsers(data);
      } else if (activeTab === 'questions') {
        const data = await adminApi.getQuestions(questionSearch);
        // Note: fetchArticles/getQuestions often returns paginated or array
        setQuestions(Array.isArray(data) ? data : data?.items || []);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: number, role: string) => {
    try {
      await adminApi.updateUserRole(userId, { role });
      setUsers(users.map(u => u.id === userId ? { ...u, role } : u));
    } catch (error) {
      console.error('Failed to update role:', error);
    }
  };

  const handleVerifyChange = async (userId: number, is_verified: boolean) => {
    try {
      await adminApi.updateUserRole(userId, { is_verified });
      setUsers(users.map(u => u.id === userId ? { ...u, is_verified } : u));
    } catch (error) {
      console.error('Failed to update verification:', error);
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (!window.confirm("Are you sure you want to delete this question?")) return;
    try {
      await adminApi.deleteQuestion(questionId);
      setQuestions(questions.filter(q => q.id !== questionId));
      if (stats) {
        setStats({ ...stats, total_questions: Math.max(0, stats.total_questions - 1) });
      }
    } catch (error) {
      console.error('Failed to delete question:', error);
    }
  };

  return (
    <div className="page-shell admin-page">
      <div className="admin-header">
        <div>
          <h1 className="page-title">Admin Console</h1>
          <p className="page-subtitle">Welcome back, {auth?.user?.full_name}</p>
        </div>
        <div className="admin-tabs">
          <button 
            className={`admin-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            Dashboard
          </button>
          <button 
            className={`admin-tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
          <button 
            className={`admin-tab ${activeTab === 'questions' ? 'active' : ''}`}
            onClick={() => setActiveTab('questions')}
          >
            Questions
          </button>
        </div>
      </div>

      <div className="admin-content">
        {loading ? (
          <div className="admin-loading">Loading...</div>
        ) : activeTab === 'dashboard' && stats ? (
          <div className="admin-dashboard-grid">
            <div className="glass-panel stat-card">
              <Users className="stat-icon" />
              <div className="stat-value">{stats.total_users}</div>
              <div className="stat-label">Total Users</div>
            </div>
            <div className="glass-panel stat-card">
              <HelpCircle className="stat-icon" />
              <div className="stat-value">{stats.total_questions}</div>
              <div className="stat-label">Questions</div>
            </div>
            <div className="glass-panel stat-card">
              <MessageSquare className="stat-icon" />
              <div className="stat-value">{stats.total_answers}</div>
              <div className="stat-label">Answers</div>
            </div>
            <div className="glass-panel stat-card">
              <FileText className="stat-icon" />
              <div className="stat-value">{stats.total_articles}</div>
              <div className="stat-label">Articles</div>
            </div>
          </div>
        ) : activeTab === 'users' ? (
          <div className="glass-panel admin-users-panel">
            <div className="admin-search-bar" style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                placeholder="Search users by name or email..." 
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
              />
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Verified</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>{user.full_name}</td>
                    <td>{user.email}</td>
                    <td>
                      <select 
                        value={user.role} 
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        className="admin-select"
                        disabled={user.id === auth?.user?.id}
                      >
                        <option value="MEMBER">MEMBER</option>
                        <option value="EXPERT">EXPERT</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td>
                      <button 
                        className={`verify-toggle ${user.is_verified ? 'verified' : ''}`}
                        onClick={() => handleVerifyChange(user.id, !user.is_verified)}
                      >
                        {user.is_verified ? <ShieldCheck size={16} /> : 'Verify'}
                      </button>
                    </td>
                    <td>
                      <span className="text-muted">User Lv: {user.level}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'questions' ? (
          <div className="glass-panel admin-users-panel">
            <div className="admin-search-bar" style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
              <input 
                type="text" 
                placeholder="Search questions by title or author..." 
                value={questionSearch}
                onChange={(e) => setQuestionSearch(e.target.value)}
                style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
              />
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions.map(question => (
                  <tr key={question.id}>
                    <td>{question.id}</td>
                    <td>{question.title.length > 50 ? question.title.substring(0, 50) + '...' : question.title}</td>
                    <td>{question.author?.full_name}</td>
                    <td>{new Date(question.created_at).toLocaleDateString()}</td>
                    <td>
                      <button 
                        className="admin-action-btn delete-btn"
                        onClick={() => handleDeleteQuestion(question.id)}
                        title="Delete Question"
                      >
                        <Trash2 size={16} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {questions.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No questions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AdminPage;
