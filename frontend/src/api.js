// Production always uses the same-origin Vercel /api service rewrite.
const API_BASE = import.meta.env.PROD ? '/api' : (import.meta.env.VITE_API_BASE || '/api');

async function request(path, options = {}) {
  const publicAuthAttempt = path === '/auth/login' || path === '/auth/register';
  const token = publicAuthAttempt ? null : localStorage.getItem('kizuna.token');
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      window.dispatchEvent(new CustomEvent('kizuna:unauthorized'));
    }
    throw new Error(payload?.message || `Request failed (${response.status}).`);
  }
  return payload;
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  health: () => request('/health', { cache: 'no-store' }),
  register: (body) => request('/auth/register', json('POST', body)),
  login: (body) => request('/auth/login', json('POST', body)),
  me: () => request('/auth/me'),
  updateMyName: (name) => request('/users/me', json('PATCH', { name })),
  deleteMyAccount: () => request('/users/me', { method: 'DELETE' }),
  internships: ({ q = '', page = 1, limit = 20, status } = {}) => {
    const query = new URLSearchParams({ q, page: String(page), limit: String(limit) });
    if (status) query.set('status', status);
    return request(`/internships?${query}`);
  },
  createInternship: (body) => request('/internships', json('POST', body)),
  updateInternship: (id, body) => request(`/internships/${id}`, json('PUT', body)),
  deleteInternship: (id) => request(`/internships/${id}`, { method: 'DELETE' }),
  apply: (body) => request('/applications', json('POST', body)),
  myApplications: () => request('/applications/my'),
  allApplications: () => request('/applications'),
  updateApplicationStatus: (id, status) => request(`/applications/${id}/status`, json('PATCH', { status })),
};
