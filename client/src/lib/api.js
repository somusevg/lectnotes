const API_BASE = import.meta.env.VITE_API_URL || '';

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

// Vercel's proxy is unsuitable for big uploads, so audio goes straight to the backend.
const UPLOAD_URL = import.meta.env.VITE_UPLOAD_URL;
if (UPLOAD_URL) {
  api.processAudio = async (body) => {
    const { token } = await request('/auth/upload-token');
    const response = await fetch(`${UPLOAD_URL.replace(/\/$/, '')}/api/lectures/process`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error?.message || 'Upload failed.');
    return data;
  };
}
