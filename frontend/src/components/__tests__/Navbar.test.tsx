/**
 * Tests for Navbar component
 * Validates: Requirements 8.6, 8.7
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import Navbar from '../Navbar';

// Helper: render Navbar with MemoryRouter and AuthContext (no user)
function renderNavbar(user: object | null = null) {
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
        <Navbar />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('Navbar', () => {
  // Test: "Articles" link is present in the navbar (Requirement 8.6)
  it('renders "Articles" link with correct href', () => {
    renderNavbar();

    const articlesLink = screen.getByRole('link', { name: 'Articles' });
    expect(articlesLink).toBeInTheDocument();
    expect(articlesLink).toHaveAttribute('href', '/articles');
  });

  // Test: "Leaderboard" link is present in the navbar (Requirement 8.7)
  it('renders "Leaderboard" link with correct href', () => {
    renderNavbar();

    const leaderboardLink = screen.getByRole('link', { name: 'Leaderboard' });
    expect(leaderboardLink).toBeInTheDocument();
    expect(leaderboardLink).toHaveAttribute('href', '/leaderboard');
  });
});
