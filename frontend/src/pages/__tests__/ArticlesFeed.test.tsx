/**
 * Tests for ArticlesFeed component
 * Validates: Requirements 8.1, 8.4
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import ArticlesFeed from '../ArticlesFeed';

// Mock the articles API module
vi.mock('../../api/articles', () => ({
  fetchArticles: vi.fn(),
}));

import { fetchArticles } from '../../api/articles';
const mockFetchArticles = vi.mocked(fetchArticles);

// Sample article data matching ArticleListResponse shape
const sampleArticles = [
  {
    id: 1,
    title: 'Introduction to Docker',
    summary: 'Docker is a platform for developing, shipping, and running applications in containers.',
    tags: 'docker,containers,devops',
    likes_count: 42,
    comments_count: 7,
    created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
    author: {
      id: 10,
      full_name: 'Alice Smith',
      is_verified: true,
      role: 'EXPERT',
      level: 'SENIOR',
      avatar_url: null,
    },
  },
  {
    id: 2,
    title: 'Understanding Kubernetes',
    summary: 'Kubernetes is an open-source container orchestration system for automating deployment.',
    tags: 'kubernetes,k8s,cloud',
    likes_count: 18,
    comments_count: 3,
    created_at: new Date(Date.now() - 7200 * 1000).toISOString(),
    author: {
      id: 11,
      full_name: 'Bob Jones',
      is_verified: false,
      role: 'USER',
      level: 'MID',
      avatar_url: null,
    },
  },
];

// Helper: render with router and optional auth context
function renderArticlesFeed(user: object | null = null) {
  const authValue = {
    user: user as never,
    token: user ? 'fake-token' : null,
    login: vi.fn(),
    logout: vi.fn(),
    loading: false,
  };

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={authValue}>
        <ArticlesFeed />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ArticlesFeed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchArticles.mockResolvedValue(sampleArticles);
  });

  // Test: renders article list from mocked API response (Requirement 8.1)
  it('renders article list from mocked API response', async () => {
    renderArticlesFeed();

    // Articles should appear after loading
    await waitFor(() => {
      expect(screen.getByText('Introduction to Docker')).toBeInTheDocument();
    });

    expect(screen.getByText('Understanding Kubernetes')).toBeInTheDocument();

    // Summaries are displayed
    expect(
      screen.getByText(/Docker is a platform for developing/)
    ).toBeInTheDocument();

    // Author names are displayed
    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.getByText('Bob Jones')).toBeInTheDocument();

    // Tags are split and displayed as chips
    expect(screen.getByText('docker')).toBeInTheDocument();
    expect(screen.getByText('containers')).toBeInTheDocument();
    expect(screen.getByText('kubernetes')).toBeInTheDocument();
  });

  // Test: search input triggers filtered fetch (Requirement 8.4)
  it('search input triggers filtered fetch after debounce', async () => {
    const user = userEvent.setup({ delay: null });
    renderArticlesFeed();

    // Wait for initial load
    await waitFor(() => {
      expect(mockFetchArticles).toHaveBeenCalledTimes(1);
    });

    const searchInput = screen.getByPlaceholderText('Search articles...');
    await user.type(searchInput, 'docker');

    // After debounce (300ms), a new fetch should be triggered with the search param
    await waitFor(
      () => {
        const calls = mockFetchArticles.mock.calls;
        const searchCall = calls.find(
          (call) => call[0]?.search === 'docker'
        );
        expect(searchCall).toBeDefined();
      },
      { timeout: 1000 }
    );
  });

  // Test: "Write Article" button hidden when not logged in (Requirement 8.4)
  it('hides "Write Article" button when user is not logged in', async () => {
    renderArticlesFeed(null); // no user

    await waitFor(() => {
      expect(screen.getByText('Introduction to Docker')).toBeInTheDocument();
    });

    expect(screen.queryByText('Write Article')).not.toBeInTheDocument();
  });

  // Bonus: "Write Article" button visible when logged in
  it('shows "Write Article" button when user is logged in', async () => {
    const loggedInUser = {
      id: 1,
      email: 'test@example.com',
      full_name: 'Test User',
      role: 'USER',
      level: 'MID',
      is_verified: false,
      reputation_score: 100,
      avatar_url: null,
    };

    renderArticlesFeed(loggedInUser);

    await waitFor(() => {
      expect(screen.getByText('Write Article')).toBeInTheDocument();
    });

    const writeBtn = screen.getByText('Write Article').closest('a');
    expect(writeBtn).toHaveAttribute('href', '/articles/new');
  });

  // Test: shows empty state when no articles returned
  it('shows empty state when no articles are returned', async () => {
    mockFetchArticles.mockResolvedValue([]);
    renderArticlesFeed();

    await waitFor(() => {
      expect(
        screen.getByText(/No articles found/)
      ).toBeInTheDocument();
    });
  });

  // Test: pagination controls are shown when articles fill a page
  it('shows pagination controls when articles are present', async () => {
    renderArticlesFeed();

    await waitFor(() => {
      expect(screen.getByText('Introduction to Docker')).toBeInTheDocument();
    });

    // Previous button should be disabled on page 1
    const prevBtn = screen.getByLabelText('Previous page');
    expect(prevBtn).toBeDisabled();
  });
});
