import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: API_BASE,
});

// attaches the token to every request automatically, once logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('is_superuser');
      localStorage.removeItem('can_upload');
      localStorage.removeItem('upload_permission_status');
      localStorage.removeItem('insta_admin_session');
      const path = window.location.pathname;
      if (path.startsWith('/admin') && path !== '/admin/login') {
        window.location.href = '/admin/login';
      } else if (!path.startsWith('/admin') && path !== '/login' && path !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ---------- auth ----------
export function register(payload) {
  return api.post('/auth/register', payload).then((res) => res.data);
}

export function login(username, password) {
  const form = new URLSearchParams();
  form.append('username', username);
  form.append('password', password);
  return api
    .post('/auth/login', form, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    .then((res) => res.data);
}

export function getMe() {
  return api.get('/auth/me').then((res) => res.data);
}

export function requestUploadPermission() {
  return api.post('/auth/request-upload-permission').then((res) => res.data);
}

// ---------- posts ----------
export function myPosts() {
  return api.get('/posts/mine').then((res) => res.data);
}

export function otherPosts() {
  return api.get('/posts/others').then((res) => res.data);
}

export function feedPosts() {
  return api.get('/posts/feed').then((res) => res.data);
}

export function getPublicUsers() {
  return api.get('/auth/users/public').then((res) => res.data);
}

export function createPost(caption, imageFile) {
  const form = new FormData();
  form.append('caption', caption);
  form.append('image', imageFile);
  // don't set Content-Type manually — axios/browser sets the multipart boundary itself
  return api.post('/posts', form).then((res) => res.data);
}

export function updatePost(id, caption) {
  return api.put(`/posts/${id}`, { caption }).then((res) => res.data);
}

export function deletePost(id) {
  return api.delete(`/posts/${id}`).then((res) => res.data);
}

export function toggleLike(id) {
  return api.post(`/posts/${id}/like`).then((res) => res.data);
}

export function addComment(postId, content) {
  return api.post(`/posts/${postId}/comments`, { content }).then((res) => res.data);
}

export function deleteComment(postId, commentId) {
  return api.delete(`/posts/${postId}/comments/${commentId}`).then((res) => res.data);
}

// ---------- admin ----------
export function pendingPosts() {
  return api.get('/admin/posts').then((res) => res.data);
}

export function approvePost(id) {
  return api.post(`/admin/posts/${id}/approve`).then((res) => res.data);
}

export function adminDeletePost(id) {
  return api.delete(`/admin/posts/${id}`).then((res) => res.data);
}

// ---------- helpers ----------
export function imageUrl(path) {
  return `${API_BASE}${path}`;
}

export function getErrorMessage(err) {
  return err?.response?.data?.detail || err.message || 'Something went wrong';
}

export default api;