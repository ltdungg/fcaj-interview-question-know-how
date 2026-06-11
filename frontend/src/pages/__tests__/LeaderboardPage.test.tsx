/**
 * Tests for LeaderboardPage component
 * Validates: Requirements 7.4, 7.5, 7.6
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import LeaderboardPage from '../LeaderboardPage';

// Mock the leaderboard API module
vi.mock('../../api/leaderboard', () => ({
  fetchLeaderboard: vi.fn(),
}));

import { fetchLeaderboard } from '../../api/leaderboard';
const mockFetchLeaderboard = vi.mocked(fetchLeaderboard);

// Sample leaderboard entries matching the API response shape
const sampleEntries = [
  {
    rank: 1,
    id: 10,
    full_name: 'Alice Smith',
    avatar_url: null,
    reputation_score: 500,
    role: 'EXPERT',
    level: 'SENIOR',
    questions_count: 12,
    answers_count: 45,
    articles_count: 8,
  },
  {
    rank: 2,
    id: 11,
    full_name: 'Bob Jones',
    avatar_url: null,
    reputation_score: 320,
    role: 'USER',
    level: 'MID',
    questions_count: 5,
    answers_count: 20,
    articles_count: 3,
  },
  {
    rank: 3,
    id: 12,
    full_name: 'Carol White',
    avatar_url: null,
    reputation_score: 210,
    role: 'USER',
    level: 'JUNIOR',
    questions_count: 3,
    answers_count: 10,
    articles_count: 1,
  },
];

// Helper: render with router and optional auth context
function renderLeaderboardPage(user: object | null = null) {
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
        <LeaderboardPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('LeaderboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: return entries wrapped in { entries, period } shape
    mockFetchLeaderboard.mockResolvedValue({ entries: sampleEntries, period: 'all-time' });
  });

  // Test 1: renders leaderboard entries from mocked API (Requirement 7.4)
  it('renders leaderboard entries from mocked API response', async () => {
    renderLeaderboardPage();

    // Wait for entries to appear
    await waitFor(() => {
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    });

    expect(screen.getByText('Bob Jones')).toBeInTheDocument();
    expect(screen.getByText('Carol White')).toBeInTheDocument();

    // Reputation scores are displayed
    expect(screen.getByText('500')).toBeInTheDocument();
    expect(screen.getByText('320')).toBeInTheDocument();

    // fetchLeaderboard was called on mount
    expect(mockFetchLeaderboard).toHaveBeenCalledWith(20, 'all-time');
  });

  // Test 2: highlights current user's row (Requirement 7.5)
  it("highlights the current logged-in user's row", async () => {
    const loggedInUser = {
      id: 11, // matches Bob Jones (rank 2)
      email: 'bob@example.com',
      full_name: 'Bob Jones',
      role: 'USER',
      level: 'MID',
      is_verified: false,
      reputation_score: 320,
      avatar_url: null,
    };

    renderLeaderboardPage(loggedInUser);

    // Wait for entries to load
    await waitFor(() => {
      expect(screen.getByText('Bob Jones')).toBeInTheDocument();
    });

    // The current user's row should have the highlight testid
    const highlightedRow = screen.getByTestId('current-user-row');
    expect(highlightedRow).toBeInTheDocument();
    expect(highlightedRow).toHaveClass('current-user-row');

    // Other rows should NOT have the testid
    const allRows = screen.getAllByRole('row');
    // Only one row should be the current-user-row
    const highlightedRows = allRows.filter((row) =>
      row.classList.contains('current-user-row')
    );
    expect(highlightedRows).toHaveLength(1);
  });

  // Test 3: time filter tabs trigger refetch with correct period param (Requirement 7.6)
  it('clicking "Weekly" tab triggers refetch with period "weekly"', async () => {
    const user = userEvent.setup();
    renderLeaderboardPage();

    // Wait for initial load
    await waitFor(() => {
      expect(mockFetchLeaderboard).toHaveBeenCalledTimes(1);
    });

    // Click the "Weekly" tab
    const weeklyTab = screen.getByRole('tab', { name: 'Weekly' });
    await user.click(weeklyTab);

    // fetchLeaderboard should be called again with 'weekly'
    await waitFor(() => {
      expect(mockFetchLeaderboard).toHaveBeenCalledWith(20, 'weekly');
    });
  });

  // Test: clicking "Monthly" tab triggers refetch with period "monthly"
  it('clicking "Monthly" tab triggers refetch with period "monthly"', async () => {
    const user = userEvent.setup();
    renderLeaderboardPage();

    await waitFor(() => {
      expect(mockFetchLeaderboard).toHaveBeenCalledTimes(1);
    });

    const monthlyTab = screen.getByRole('tab', { name: 'Monthly' });
    await user.click(monthlyTab);

    await waitFor(() => {
      expect(mockFetchLeaderboard).toHaveBeenCalledWith(20, 'monthly');
    });
  });

  // Test: shows "No data yet" when leaderboard is empty (Requirement 7.6)
  it('shows "No data yet" message when leaderboard is empty', async () => {
    mockFetchLeaderboard.mockResolvedValue({ entries: [], period: 'all-time' });
    renderLeaderboardPage();

    await waitFor(() => {
      expect(screen.getByText('No data yet')).toBeInTheDocument();
    });
  });

  // Test: does not highlight any row when no user is logged in
  it('does not highlight any row when no user is logged in', async () => {
    renderLeaderboardPage(null);

    await waitFor(() => {
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('current-user-row')).not.toBeInTheDocument();
  });

  // Test: all three period tabs are rendered
  it('renders all three period filter tabs', async () => {
    renderLeaderboardPage();

    expect(screen.getByRole('tab', { name: 'All Time' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Monthly' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Weekly' })).toBeInTheDocument();
  });
});
