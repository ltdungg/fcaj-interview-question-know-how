import { useEffect, useState, useContext } from 'react';
import { fetchLeaderboard } from '../api/leaderboard';
import { AuthContext } from '../context/AuthContext';
import './LeaderboardPage.css';

interface LeaderboardEntry {
  rank: number;
  id: number;
  full_name: string;
  avatar_url: string | null;
  reputation_score: number;
  total_upvotes: number;
  role: string;
  job_title: string | null;
  level: string;
  questions_count: number;
  answers_count: number;
  articles_count: number;
}

type Period = 'all-time' | 'monthly' | 'weekly';

const PERIOD_LABELS: { key: Period; label: string }[] = [
  { key: 'all-time', label: 'All Time' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'weekly', label: 'Weekly' },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const LeaderboardPage = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('all-time');

  const auth = useContext(AuthContext);

  useEffect(() => {
    loadLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const data = await fetchLeaderboard(20, period);
      const list: LeaderboardEntry[] = Array.isArray(data?.entries)
        ? data.entries
        : Array.isArray(data)
        ? data
        : [];
      setEntries(list);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (newPeriod: Period) => {
    setPeriod(newPeriod);
  };

  return (
    <div className="leaderboard-page" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      {/* Header */}
      <div className="leaderboard-header">
        <h2>Leaderboard</h2>
        <p className="leaderboard-subtitle">Top contributors ranked by total upvotes</p>
      </div>

      {/* Period filter tabs */}
      <div className="leaderboard-tabs" role="tablist">
        {PERIOD_LABELS.map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={period === key}
            className={`leaderboard-tab${period === key ? ' active' : ''}`}
            onClick={() => handlePeriodChange(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="leaderboard-loading">
          <div className="loading-spinner" />
          <p>Loading leaderboard...</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="leaderboard-empty glass-panel">
          <p>No data yet</p>
        </div>
      ) : (
        <div className="leaderboard-table-wrapper glass-panel">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th className="col-rank">Rank</th>
                <th className="col-user">User</th>
                <th className="col-score">Upvotes</th>
                <th className="col-role">Role</th>
                <th className="col-level">Level</th>
                <th className="col-questions">Q</th>
                <th className="col-answers">A</th>
                <th className="col-articles">Articles</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const isCurrentUser = auth?.user?.id === entry.id;
                return (
                  <tr
                    key={entry.id}
                    className={`leaderboard-row${isCurrentUser ? ' current-user-row' : ''}`}
                    data-testid={isCurrentUser ? 'current-user-row' : undefined}
                  >
                    <td className="col-rank">
                      <span className={`rank-badge rank-${entry.rank}`}>
                        {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
                      </span>
                    </td>
                    <td className="col-user">
                      <div className="user-cell">
                        {entry.avatar_url ? (
                          <img
                            src={entry.avatar_url}
                            alt={entry.full_name}
                            className="user-avatar"
                          />
                        ) : (
                          <div className="user-avatar-placeholder" aria-label={entry.full_name}>
                            {getInitials(entry.full_name)}
                          </div>
                        )}
                        <span className="user-name">{entry.full_name}</span>
                      </div>
                    </td>
                    <td className="col-score">
                      <span className="reputation-score">{entry.total_upvotes}</span>
                    </td>
                    <td className="col-role">
                      <span className="role-badge">{entry.job_title || 'Thành viên'}</span>
                    </td>
                    <td className="col-level">
                      <span className="level-badge">{entry.level}</span>
                    </td>
                    <td className="col-questions">{entry.questions_count}</td>
                    <td className="col-answers">{entry.answers_count}</td>
                    <td className="col-articles">{entry.articles_count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default LeaderboardPage;
