import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

export interface ArticleParams {
  search?: string;
  tag?: string;
  page?: number;
  page_size?: number;
}

export interface ArticleCreateData {
  title: string;
  content: string;
  tags: string;
}

export interface ArticleUpdateData {
  title?: string;
  content?: string;
  tags?: string;
}

export async function fetchArticles(params?: ArticleParams) {
  const response = await axios.get(`${BASE_URL}/articles/`, {
    params,
    headers: getAuthHeaders(),
  });
  return response.data;
}

export async function fetchArticleById(id: number) {
  const response = await axios.get(`${BASE_URL}/articles/${id}`, {
    headers: getAuthHeaders(),
  });
  return response.data;
}

export async function createArticle(data: ArticleCreateData) {
  const response = await axios.post(`${BASE_URL}/articles/`, data, {
    headers: getAuthHeaders(),
  });
  return response.data;
}

export async function updateArticle(id: number, data: ArticleUpdateData) {
  const response = await axios.put(`${BASE_URL}/articles/${id}`, data, {
    headers: getAuthHeaders(),
  });
  return response.data;
}

export async function uploadArticleImage(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await axios.post(`${BASE_URL}/articles/upload-image`, formData, {
    headers: {
      ...getAuthHeaders(),
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data as { url: string; markdown: string };
}

export async function deleteArticle(id: number) {
  const response = await axios.delete(`${BASE_URL}/articles/${id}`, {
    headers: getAuthHeaders(),
  });
  return response.data;
}

export async function voteArticle(id: number, value: 1 | -1) {
  const response = await axios.post(
    `${BASE_URL}/articles/${id}/vote`,
    { value },
    { headers: getAuthHeaders() }
  );
  return response.data;
}

export async function fetchComments(id: number) {
  const response = await axios.get(`${BASE_URL}/articles/${id}/comments`, {
    headers: getAuthHeaders(),
  });
  return response.data;
}

export async function createComment(id: number, content: string) {
  const response = await axios.post(
    `${BASE_URL}/articles/${id}/comments`,
    { content },
    { headers: getAuthHeaders() }
  );
  return response.data;
}

export async function deleteComment(articleId: number, commentId: number) {
  const response = await axios.delete(
    `${BASE_URL}/articles/${articleId}/comments/${commentId}`,
    { headers: getAuthHeaders() }
  );
  return response.data;
}
