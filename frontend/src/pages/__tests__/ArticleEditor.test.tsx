/**
 * Tests for ArticleEditor component
 * Validates: Requirements 8.2, 8.3, 1.3, 1.4
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import ArticleEditor from '../ArticleEditor';

// Mock react-router-dom to capture navigate calls
const mockNavigate = vi.fn();
let mockRouteId: string | undefined;
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: mockRouteId }),
  };
});

// Mock the articles API module
vi.mock('../../api/articles', () => ({
  createArticle: vi.fn(),
  fetchArticleById: vi.fn(),
  updateArticle: vi.fn(),
  uploadArticleImage: vi.fn(),
}));

import { createArticle, fetchArticleById, updateArticle, uploadArticleImage } from '../../api/articles';
const mockCreateArticle = vi.mocked(createArticle);
const mockFetchArticleById = vi.mocked(fetchArticleById);
const mockUpdateArticle = vi.mocked(updateArticle);
const mockUploadArticleImage = vi.mocked(uploadArticleImage);

// Helper: render ArticleEditor with router and optional auth context
function renderArticleEditor(user: object | null = null, loading = false) {
  const authValue = {
    user: user as never,
    token: user ? 'fake-token' : null,
    login: vi.fn(),
    logout: vi.fn(),
    loading,
  };

  mockRouteId = undefined;

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={authValue}>
        <ArticleEditor />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('ArticleEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRouteId = undefined;
    mockFetchArticleById.mockReset();
    mockUpdateArticle.mockReset();
    mockUploadArticleImage.mockReset();
  });

  // Test 1: redirects to /login when not authenticated (Requirement 8.5)
  it('redirects to /login when user is not authenticated', async () => {
    renderArticleEditor(null, false); // no user, not loading

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  // Test 2: shows validation error when title is too short (Requirement 1.3, 8.2)
  it('shows validation error when title is too short', async () => {
    const user = userEvent.setup();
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

    renderArticleEditor(loggedInUser);

    // Type a 5-character title (too short)
    const titleInput = screen.getByLabelText('Title');
    await user.type(titleInput, 'Short');

    // Submit the form
    const submitBtn = screen.getByRole('button', { name: 'Publish Article' });
    await user.click(submitBtn);

    // Validation error should appear
    await waitFor(() => {
      expect(
        screen.getByText('Title must be at least 10 characters')
      ).toBeInTheDocument();
    });

    // createArticle should NOT have been called
    expect(mockCreateArticle).not.toHaveBeenCalled();
  });

  // Test 3: shows validation error when content is too short (Requirement 1.4, 8.3)
  it('shows validation error when content is too short', async () => {
    const user = userEvent.setup();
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

    renderArticleEditor(loggedInUser);

    // Type a valid title (≥ 10 chars)
    const titleInput = screen.getByLabelText('Title');
    await user.type(titleInput, 'A valid article title');

    // Type short content (< 100 chars)
    const contentInput = screen.getByLabelText('Content');
    await user.type(contentInput, 'Too short content');

    // Submit the form
    const submitBtn = screen.getByRole('button', { name: 'Publish Article' });
    await user.click(submitBtn);

    // Validation error should appear for content
    await waitFor(() => {
      expect(
        screen.getByText('Content must be at least 100 characters')
      ).toBeInTheDocument();
    });

    // createArticle should NOT have been called
    expect(mockCreateArticle).not.toHaveBeenCalled();
  });

  // Bonus: shows validation error when too many tags are provided (Requirement 1.6)
  it('shows validation error when more than 10 tags are provided', async () => {
    const user = userEvent.setup();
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

    renderArticleEditor(loggedInUser);

    const titleInput = screen.getByLabelText('Title');
    await user.type(titleInput, 'A valid article title');

    const contentInput = screen.getByLabelText('Content');
    await user.type(
      contentInput,
      'This is a long enough content for the article. It needs to be at least one hundred characters long to pass validation checks.'
    );

    const tagsInput = screen.getByLabelText('Tags');
    await user.type(tagsInput, 'a,b,c,d,e,f,g,h,i,j,k'); // 11 tags

    const submitBtn = screen.getByRole('button', { name: 'Publish Article' });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText('You can add at most 10 tags')
      ).toBeInTheDocument();
    });

    expect(mockCreateArticle).not.toHaveBeenCalled();
  });

  // Bonus: calls createArticle and redirects on successful submit
  it('calls createArticle and redirects to article page on success', async () => {
    const user = userEvent.setup();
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

    mockCreateArticle.mockResolvedValue({ id: 42, title: 'Test' });

    renderArticleEditor(loggedInUser);

    const titleInput = screen.getByLabelText('Title');
    await user.type(titleInput, 'A valid article title');

    const contentInput = screen.getByLabelText('Content');
    await user.type(
      contentInput,
      'This is a long enough content for the article. It needs to be at least one hundred characters long to pass validation checks.'
    );

    const tagsInput = screen.getByLabelText('Tags');
    await user.type(tagsInput, 'react,typescript');

    const submitBtn = screen.getByRole('button', { name: 'Publish Article' });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateArticle).toHaveBeenCalledWith({
        title: 'A valid article title',
        content: expect.stringContaining('This is a long enough content'),
        tags: 'react,typescript',
      });
    });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/articles/42');
    });
  });

  // Bonus: "Markdown supported" hint is visible
  it('shows "Markdown supported" hint near content field', () => {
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

    renderArticleEditor(loggedInUser);

    expect(screen.getByText('Markdown supported')).toBeInTheDocument();
  });

  it('loads article data and updates article in edit mode', async () => {
    const user = userEvent.setup();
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

    mockRouteId = '42';
    mockFetchArticleById.mockResolvedValue({
      id: 42,
      title: 'Existing article title',
      content: 'This is existing article content that is long enough to satisfy the validation rules for edit mode testing.',
      tags: 'react,aws',
      author: { id: 1 },
    } as never);
    mockUpdateArticle.mockResolvedValue({ id: 42 } as never);

    renderArticleEditor(loggedInUser);

    await waitFor(() => {
      expect(mockFetchArticleById).toHaveBeenCalledWith(42);
    });

    expect(screen.getByDisplayValue('Existing article title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();

    const titleInput = screen.getByLabelText('Title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated article title');

    const submitBtn = screen.getByRole('button', { name: 'Save Changes' });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockUpdateArticle).toHaveBeenCalledWith(42, {
        title: 'Updated article title',
        content: expect.stringContaining('This is existing article content'),
        tags: 'react,aws',
      });
    });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/articles/42');
    });
  });
});
