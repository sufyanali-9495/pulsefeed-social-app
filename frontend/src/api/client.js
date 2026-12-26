const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const TOKEN_KEY = 'pulsefeed_auth_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

/**
 * Lightweight fetch wrapper that attaches the JWT Bearer token and normalizes errors.
 */
async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Cannot reach server. Please check your internet connection and try again.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : {};

  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {
  signup(payload) {
    return request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getMe() {
    return request('/auth/me');
  },
  getPosts({ page = 1, limit = 6, sort = 'latest', scope = 'all', search = '' } = {}) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort,
      scope,
    });
    if (search.trim()) {
      params.set('search', search.trim());
    }
    return request(`/posts?${params.toString()}`);
  },
  createPost(payload) {
    return request('/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  deletePost(postId) {
    return request(`/posts/${postId}`, {
      method: 'DELETE',
    });
  },
  toggleLike(postId) {
    return request(`/posts/${postId}/like`, {
      method: 'POST',
    });
  },
  addComment(postId, text) {
    return request(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },
  deleteComment(postId, commentId) {
    return request(`/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
    });
  },
};
