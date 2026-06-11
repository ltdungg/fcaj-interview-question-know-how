import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenText, Database, MessageSquareText, ShieldCheck, Trophy } from 'lucide-react';
import './Home.css';

const featuredTracks = [
  {
    title: 'Backend & APIs',
    description: 'System design prompts, database tradeoffs, caching, and service architecture questions.',
    meta: 'Popular for mid → senior interviews',
  },
  {
    title: 'Cloud & DevOps',
    description: 'AWS, observability, deployment, incident review, and infrastructure decision-making prompts.',
    meta: 'Best for real-world architecture prep',
  },
  {
    title: 'Frontend & Full-stack',
    description: 'UI architecture, state management, performance, accessibility, and delivery tradeoffs.',
    meta: 'Strong fit for product engineering interviews',
  },
];

const communityHighlights = [
  {
    title: 'Browse practical questions',
    description: 'Filter by role, level, and tags to find questions that map to the interviews you are targeting.',
    icon: MessageSquareText,
  },
  {
    title: 'Write explainers and notes',
    description: 'Turn your preparation into reusable articles with Markdown, screenshots, and architecture diagrams.',
    icon: BookOpenText,
  },
  {
    title: 'Build contributor reputation',
    description: 'Accepted answers, visible expertise, and profiles make high-signal contributions stand out.',
    icon: Trophy,
  },
];

const Home = () => {
  return (
    <div className="page-shell home-container">
      <section className="hero-section glass-panel">
        <div className="hero-copy">
          <p className="page-eyebrow">Interview prep community</p>
          <h1 className="hero-title">
            Practice, document, and share <span className="gradient-text">high-signal interview knowledge</span>
          </h1>
          <p className="hero-subtitle">
            Use community questions, detailed write-ups, and contributor profiles to prepare for engineering interviews with more depth than a static notes folder.
          </p>
          <div className="hero-actions">
            <Link to="/questions" className="btn btn-primary">Browse Questions <ArrowRight size={16} /></Link>
            <Link to="/articles" className="btn btn-outline">Read Articles</Link>
          </div>
        </div>

        <div className="hero-stats">
          <div className="hero-stat-card section-card">
            <Database size={20} />
            <div>
              <strong>Role-based prep</strong>
              <span>Questions grouped by level, category, and topic tags.</span>
            </div>
          </div>
          <div className="hero-stat-card section-card">
            <ShieldCheck size={20} />
            <div>
              <strong>Expert-reviewed signal</strong>
              <span>Accepted answers and verified contributors help surface trusted guidance.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="page-header-copy">
          <p className="page-eyebrow">Popular tracks</p>
          <h2 className="section-title">Start from the role you are actually interviewing for</h2>
          <p className="page-subtitle">The platform works best when content is easy to scan by domain, level, and real interview intent.</p>
        </div>
        <div className="roles-grid">
          {featuredTracks.map((track) => (
            <div key={track.title} className="role-card glass-panel">
              <h3>{track.title}</h3>
              <p>{track.description}</p>
              <span className="role-meta">{track.meta}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="page-header-copy">
          <p className="page-eyebrow">Why contribute</p>
          <h2 className="section-title">Prep gets better when notes become reusable assets</h2>
        </div>
        <div className="community-grid">
          {communityHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="community-card glass-panel">
                <Icon className="community-icon" />
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="cta-strip glass-panel">
        <div>
          <p className="page-eyebrow">Next step</p>
          <h2>Choose one flow and keep momentum</h2>
          <p className="page-subtitle">Browse questions if you want interview prompts, or write an article if you already have useful preparation notes to share.</p>
        </div>
        <div className="cta-strip-actions">
          <Link to="/questions" className="btn btn-primary">Go to Questions</Link>
          <Link to="/leaderboard" className="btn btn-ghost">See Top Contributors</Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
