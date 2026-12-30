import axios from 'axios'

const apiBaseURL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

const api = axios.create({
  baseURL: apiBaseURL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sb_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Clear session on 401 without forcing a hard full-page reload
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register')

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem('sb_token')
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    return Promise.reject(error)
  }
)

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
}

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersAPI = {
  getMe: () => api.get('/users/me'),
  updateMe: (data) => api.put('/users/me', data),
  addSkill: (skillId) => api.post(`/users/me/skills/${skillId}`),
  removeSkill: (skillId) => api.delete(`/users/me/skills/${skillId}`),
  getUser: (id) => api.get(`/users/${id}`),
}

// ── Skills ───────────────────────────────────────────────────────────────────
export const skillsAPI = {
  list: (category) => api.get('/skills', { params: category ? { category } : {} }),
  create: (data) => api.post('/skills', data),
  categories: () => api.get('/skills/categories'),
}

// ── Help Requests ────────────────────────────────────────────────────────────
export const requestsAPI = {
  list: (params) => api.get('/requests', { params }),
  myRequests: () => api.get('/requests/my'),
  myVolunteering: () => api.get('/requests/volunteering'),
  get: (id) => api.get(`/requests/${id}`),
  create: (data) => api.post('/requests', data),
  accept: (id) => api.post(`/requests/${id}/accept`),
  confirm: (id) => api.post(`/requests/${id}/confirm`),
  cancel: (id) => api.delete(`/requests/${id}`),
}

// ── Matching ─────────────────────────────────────────────────────────────────
export const matchingAPI = {
  getMatches: (requestId) => api.get(`/matching/${requestId}`),
}

// ── Contributions ────────────────────────────────────────────────────────────
export const contributionsAPI = {
  portfolio: () => api.get('/contributions/portfolio'),
  userPortfolio: (userId) => api.get(`/contributions/history/${userId}`),
  submitFeedback: (id, data) => api.post(`/contributions/${id}/feedback`, data),
  pendingFeedback: () => api.get('/contributions/pending-feedback'),
}

// ── Badges ───────────────────────────────────────────────────────────────────
export const badgesAPI = {
  definitions: () => api.get('/badges/definitions'),
  mine: () => api.get('/badges/mine'),
  userBadges: (userId) => api.get(`/badges/user/${userId}`),
}

// ── Recommendations ──────────────────────────────────────────────────────────
export const recommendationsAPI = {
  get: () => api.get('/recommendations'),
}

// ── Analytics ────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  community: () => api.get('/analytics/community'),
}

export default api

