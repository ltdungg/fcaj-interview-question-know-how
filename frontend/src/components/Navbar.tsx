import { Link, useNavigate } from 'react-router-dom';
import { useContext, useState, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../api/notifications';
import type { Notification } from '../api/notifications';
import './Navbar.css';

const Navbar = () => {
  const auth = useContext(AuthContext);
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (auth?.user) {
      fetchNotifications();
    }
  }, [auth?.user]);

  const fetchNotifications = async () => {
    try {
      const data = await notificationsApi.getNotifications(0, 10);
      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications', error);
    }
  };

  const handleLogout = () => {
    auth?.logout();
    navigate('/');
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (error) {
      console.error('Failed to mark as read', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <img src="/logo.png" alt="FCAJ Logo" className="logo-img" />
          <span className="logo-text">Interview Prep</span>
        </Link>
        <ul className="nav-menu">
          <li className="nav-item">
            <Link to="/questions" className="nav-links">Questions</Link>
          </li>
          <li className="nav-item">
            <Link to="/articles" className="nav-links">Articles</Link>
          </li>
          <li className="nav-item">
            <Link to="/leaderboard" className="nav-links">Leaderboard</Link>
          </li>
          {auth?.user && (auth.user.role === 'ADMIN' || auth.user.role === 'EXPERT') && (
            <li className="nav-item">
              <Link to="/admin" className="nav-links nav-link-admin">
                Admin
              </Link>
            </li>
          )}

          {auth?.loading ? null : auth?.user ? (
            <>
              <li className="nav-item notification-container">
                <button 
                  className="notification-bell" 
                  onClick={() => setShowDropdown(!showDropdown)}
                >
                  <Bell size={20} />
                  {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
                </button>
                {showDropdown && (
                  <div className="notification-dropdown glass-panel">
                    <h3>Notifications</h3>
                    <div className="notification-list">
                      {notifications.length === 0 ? (
                        <div className="notification-empty">No new notifications</div>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id} 
                            className={`notification-item ${!notif.is_read ? 'unread' : ''}`}
                            onClick={() => handleMarkAsRead(notif.id)}
                          >
                            <p>{notif.message}</p>
                            <span className="notification-time">
                              {new Date(notif.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </li>
              <li className="nav-item user-menu">
                <Link to="/profile" className="user-profile">
                  {auth.user.avatar_url ? (
                    <img src={auth.user.avatar_url} alt="Avatar" className="user-avatar" />
                  ) : (
                    <div className="user-avatar-placeholder">{auth.user.full_name.charAt(0)}</div>
                  )}
                  <span className="user-name">{auth.user.full_name}</span>
                </Link>
                <button onClick={handleLogout} className="btn-logout">Logout</button>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <Link to="/login" className="nav-links btn-login">Login</Link>
              </li>
              <li className="nav-item">
                <Link to="/register" className="nav-links btn-register">Register</Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
