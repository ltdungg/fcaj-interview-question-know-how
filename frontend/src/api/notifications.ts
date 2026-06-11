import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface Notification {
  id: number;
  type: string;
  target_type: string;
  target_id: number | null;
  message: string;
  is_read: boolean;
  created_at: string;
  actor: {
    id: number;
    full_name: string;
  } | null;
}

export const notificationsApi = {
  getNotifications: async (skip: number = 0, limit: number = 50): Promise<Notification[]> => {
    const response = await axios.get(`${API_URL}/notifications/`, {
      params: { skip, limit }
    });
    return response.data;
  },

  markAsRead: async (id: number): Promise<Notification> => {
    const response = await axios.put(`${API_URL}/notifications/${id}/read`);
    return response.data;
  }
};
