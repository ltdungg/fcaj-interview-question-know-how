import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export interface AdminStats {
  total_users: number;
  total_questions: number;
  total_answers: number;
  total_articles: number;
}

export interface UserRoleUpdate {
  role?: string;
  level?: string;
  is_verified?: boolean;
}

export const adminApi = {
  getStats: async (): Promise<AdminStats> => {
    const response = await axios.get(`${API_URL}/admin/stats`);
    return response.data;
  },

  getUsers: async (search?: string, skip: number = 0, limit: number = 100) => {
    const params: any = { skip, limit };
    if (search) params.search = search;
    const response = await axios.get(`${API_URL}/admin/users`, { params });
    return response.data;
  },

  getQuestions: async (search?: string, page: number = 1, page_size: number = 50) => {
    const params: any = { page, page_size };
    if (search) params.search = search;
    const response = await axios.get(`${API_URL}/questions/`, { params });
    return response.data;
  },

  updateUserRole: async (userId: number, data: UserRoleUpdate) => {
    const response = await axios.put(`${API_URL}/admin/users/${userId}/role`, data);
    return response.data;
  },

  deleteQuestion: async (questionId: number) => {
    await axios.delete(`${API_URL}/admin/questions/${questionId}`);
  },

  deleteArticle: async (articleId: number) => {
    await axios.delete(`${API_URL}/admin/articles/${articleId}`);
  },
};
