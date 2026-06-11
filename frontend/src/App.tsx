import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import QuestionsList from './pages/QuestionsList';
import QuestionDetail from './pages/QuestionDetail';
import ArticlesFeed from './pages/ArticlesFeed';
import ArticleDetail from './pages/ArticleDetail';
import ArticleEditor from './pages/ArticleEditor';
import LeaderboardPage from './pages/LeaderboardPage';
import ProfilePage from './pages/ProfilePage';
import UserQuestionsPage from './pages/UserQuestionsPage';
import AdminPage from './pages/AdminPage';
import RequireAuth from './components/RequireAuth';
import RequireRole from './components/RequireRole';
import './App.css';

import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/questions" element={<QuestionsList />} />
              <Route path="/questions/:id" element={<QuestionDetail />} />
              <Route path="/articles" element={<ArticlesFeed />} />
              <Route path="/articles/new" element={<RequireAuth><ArticleEditor /></RequireAuth>} />
              <Route path="/articles/:id/edit" element={<RequireAuth><ArticleEditor /></RequireAuth>} />
              <Route path="/articles/:id" element={<ArticleDetail />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
              <Route path="/users/:id" element={<ProfilePage />} />
              <Route path="/users/:id/questions" element={<UserQuestionsPage />} />
              <Route path="/admin" element={<RequireRole roles={['ADMIN', 'EXPERT']}><AdminPage /></RequireRole>} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
