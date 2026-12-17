const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_BASE}/api${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData ? {} : options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const error = new Error(payload?.error?.message || 'The request could not be completed.');
    error.status = response.status;
    error.code = payload?.error?.code;
    throw error;
  }
  return payload;
}

export const api = {
  me: () => request('/auth/me'),
  googleLogin: (credential) => request('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ credential }),
  }),
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  listLectures: (page = 1) => request(`/lectures?page=${page}`),
  retryLecture: (id) => request(`/lectures/${id}/retry`, { method: 'POST' }),
  getLecture: (id) => request(`/lectures/${id}`),
  processAudio: (formData) => request('/lectures/process', { method: 'POST', body: formData }),
  processText: (data) => request('/lectures/from-text', { method: 'POST', body: JSON.stringify(data) }),
  renameLecture: (id, title) => request(`/lectures/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }),
  deleteLecture: (id) => request(`/lectures/${id}`, { method: 'DELETE' }),
};
