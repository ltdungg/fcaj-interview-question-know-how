/**
 * Tests for ArticleDetail component
 * Validates: Requirements 2.5, 4.5, 5.4
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import ArticleDetail from '../ArticleDetail';

// Mock the articles API module
vi.mock('../../api/articles', () => ({
  fetchArticleById: vi.fn(),
  fetchComments: vi.fn(),
  voteArticle: vi.fn(),
  createComment: vi.fn(),
  deleteComment: vi.fn(),
  deleteArticle: vi.fn(),
}));

import {
  fetchArticleById,
  fetchComments,
} from '../../api/articles';

const mockFetchArticleById = vi.mocked(fetchArticleById);
const mockFetchComments = vi.mocked(fetchComments);

// Sample article matching ArticleResponse shape
const sampleArticle = {
  id: 1,
  title: 'Getting Started with AWS Lambda',
  content: '## Introduction\n\nAWS Lambda is a serverless compute service that lets you run code without provisioning servers.',
  tags: 'aws,lambda,serverless',
  likes_count: 15,
  comments_count: 2,
  created_at: '2024-01-15T10:00:00Z',
  updated_at: '2024-01-15T10:00:00Z',
  author: {
    id: 10,
    full_name: 'Alice Smith',
    is_verified: true,
    role: 'EXPERT',
    level: 'SENIOR',
  },
};

// Sample comments matching ArticleCommentResponse shape
const sampleComments = [
  {
    id: 1,
    content: 'Great article, very helpful!',
    created_at: '2024-01-15T11:00:00Z',
    author: {
      id: 20,
      full_name: 'Bob Jones',
      is_verified: false,
      role: 'USER',
      level: 'MID',
    },
  },
  {
    id: 2,
    content: 'Thanks for sharing this.',
    created_at: '2024-01-15T12:00:00Z',
    author: {
      id: 21,
      full_name: 'Carol White',
      is_verified: false,
      role: 'USER',
      level: 'JUNIOR',
    },
  },
];

// Helper: render ArticleDetail with router and optional auth context
function renderArticleDetail(user: object | null = null) {
  const authValue = {
    user: user as never,
    token: user ? 'fake-token' : null,
    login: vi.fn(),
    logout: vi.fn(),
    loading: false,
  };

  return render(
    <MemoryRouter initialEntries={['/articles/1']}>
      <AuthContext.Provider value={authValue}>
        <Routes>
          <Route path="/articles/:id" element={<ArticleDetail />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ArticleDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchArticleById.mockResolvedValue(sampleArticle);
    mockFetchComments.mockResolvedValue(sampleComments);
  });

  // Test 1: renders article title, content, and tags (Requirement 2.5)
  it('renders article title, content, and tags', async () => {
    renderArticleDetail();

    // Wait for article to load
    await waitFor(() => {
      expect(screen.getByText('Getting Started with AWS Lambda')).toBeInTheDocument();
    });

    // Title is rendered
    expect(screen.getByText('Getting Started with AWS Lambda')).toBeInTheDocument();

    // Markdown content is rendered — react-markdown renders the heading text
    expect(screen.getByText('Introduction')).toBeInTheDocument();
    expect(
      screen.getByText(/AWS Lambda is a serverless compute service/)
    ).toBeInTheDocument();

    // Tags are split and displayed
    expect(screen.getByText('aws')).toBeInTheDocument();
    expect(screen.getByText('lambda')).toBeInTheDocument();
    expect(screen.getByText('serverless')).toBeInTheDocument();
  });

  // Test 2: vote buttons disabled when not logged in (Requirement 4.5)
  it('vote buttons are disabled when not logged in', async () => {
    renderArticleDetail(null); // no user

    await waitFor(() => {
      expect(screen.getByText('Getting Started with AWS Lambda')).toBeInTheDocument();
    });

    const upvoteBtn = screen.getByRole('button', { name: 'Upvote' });
    const downvoteBtn = screen.getByRole('button', { name: 'Downvote' });

    expect(upvoteBtn).toBeDisabled();
    expect(downvoteBtn).toBeDisabled();
  });

  // Test 3: comment form hidden when not logged in (Requirement 5.4)
  it('comment form is hidden when not logged in', async () => {
    renderArticleDetail(null); // no user

    await waitFor(() => {
      expect(screen.getByText('Getting Started with AWS Lambda')).toBeInTheDocument();
    });

    // The comment textarea should not be present
    expect(
      screen.queryByPlaceholderText('Write a comment...')
    ).not.toBeInTheDocument();
  });

  // Bonus: comment form visible when logged in
  it('comment form is visible when logged in', async () => {
    const loggedInUser = {
      id: 99,
      email: 'user@example.com',
      full_name: 'Test User',
      role: 'USER',
      level: 'MID',
      is_verified: false,
      reputation_score: 50,
      avatar_url: null,
    };

    renderArticleDetail(loggedInUser);

    await waitFor(() => {
      expect(screen.getByText('Getting Started with AWS Lambda')).toBeInTheDocument();
    });

    expect(
      screen.getByPlaceholderText('Write a comment...')
    ).toBeInTheDocument();
  });

  // Bonus: vote buttons enabled when logged in
  it('vote buttons are enabled when logged in', async () => {
    const loggedInUser = {
      id: 99,
      email: 'user@example.com',
      full_name: 'Test User',
      role: 'USER',
      level: 'MID',
      is_verified: false,
      reputation_score: 50,
      avatar_url: null,
    };

    renderArticleDetail(loggedInUser);

    await waitFor(() => {
      expect(screen.getByText('Getting Started with AWS Lambda')).toBeInTheDocument();
    });

    const upvoteBtn = screen.getByRole('button', { name: 'Upvote' });
    const downvoteBtn = screen.getByRole('button', { name: 'Downvote' });

    expect(upvoteBtn).not.toBeDisabled();
    expect(downvoteBtn).not.toBeDisabled();
  });

  // Bonus: comments list is rendered (oldest first)
  it('renders comments list', async () => {
    renderArticleDetail();

    await waitFor(() => {
      expect(screen.getByText('Great article, very helpful!')).toBeInTheDocument();
    });

    expect(screen.getByText('Thanks for sharing this.')).toBeInTheDocument();
    expect(screen.getByText('Bob Jones')).toBeInTheDocument();
    expect(screen.getByText('Carol White')).toBeInTheDocument();
  });
});
