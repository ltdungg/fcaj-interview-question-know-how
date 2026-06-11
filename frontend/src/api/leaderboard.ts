import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

export async function fetchLeaderboard(limit?: number, period?: string) {
  const response = await axios.get(`${BASE_URL}/leaderboard/`, {
    params: { limit, period },
    headers: getAuthHeaders(),
  });
  return response.data;
}
