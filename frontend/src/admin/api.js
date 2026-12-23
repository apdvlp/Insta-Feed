import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000';

const client = axios.create({
    baseURL: API_BASE,
});

client.interceptors.request.use((config) => {
    try {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
            return config;
        }
        const stored = localStorage.getItem('insta_admin_session');
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed?.token) {
                config.headers.Authorization = `Bearer ${parsed.token}`;
            }
        }
    } catch {
        // ignore parse error
    }
    return config;
});

client.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error?.response?.status === 401) {
            localStorage.removeItem('insta_admin_session');
            localStorage.removeItem('token');
            localStorage.removeItem('username');
            localStorage.removeItem('is_superuser');
            localStorage.removeItem('can_upload');
            localStorage.removeItem('upload_permission_status');
            if (window.location.pathname !== '/admin/login') {
                window.location.href = '/admin/login';
            }
        }
        return Promise.reject(error);
    }
);

export function getImageUrl(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const clean = path.startsWith('/') ? path : `/${path}`;
    return `${API_BASE}${clean}`;
}

export function getErrorMessage(err) {
    if (err?.response?.data?.detail) {
        const d = err.response.data.detail;
        if (typeof d === 'string') return d;
        if (Array.isArray(d)) return d.map((x) => x.msg || x.message).join(', ');
        return JSON.stringify(d);
    }
    return err?.message || 'A network error occurred. Please try again.';
}

export async function login(username, password) {
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);
    const res = await client.post('/auth/login', params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return res.data;
}

export async function getStats() {
    const res = await client.get('/admin/stats');
    return res.data;
}

export async function getPendingPosts() {
    const res = await client.get('/admin/posts');
    return res.data;
}

export async function getAllPosts(status = 'all') {
    const res = await client.get('/admin/posts/all', {
        params: status !== 'all' ? { status } : {},
    });
    return res.data;
}

export async function getUsers() {
    const res = await client.get('/admin/users');
    return res.data;
}

export async function approvePost(postId) {
    const res = await client.post(`/admin/posts/${postId}/approve`);
    return res.data;
}

export async function revokePost(postId) {
    const res = await client.post(`/admin/posts/${postId}/revoke`);
    return res.data;
}

export async function deletePost(postId) {
    await client.delete(`/admin/posts/${postId}`);
    return true;
}

export async function getUploadRequests() {
    const res = await client.get('/admin/upload-requests');
    return res.data;
}

export async function grantUploadPermission(userId) {
    const res = await client.post(`/admin/users/${userId}/grant-upload`);
    return res.data;
}

export async function revokeUploadPermission(userId) {
    const res = await client.post(`/admin/users/${userId}/revoke-upload`);
    return res.data;
}

export async function getSettings() {
    const res = await client.get('/admin/settings');
    return res.data;
}

export async function updateSettings(payload) {
    const res = await client.put('/admin/settings', payload);
    return res.data;
}

export default client;

