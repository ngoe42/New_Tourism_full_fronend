import apiClient from './client'

export const blogApi = {
  // Public
  list: () => apiClient.get('/blog').then((r) => r.data),
  getBySlug: (slug) => apiClient.get(`/blog/${encodeURIComponent(slug)}`).then((r) => r.data),

  // Admin
  listAll: () => apiClient.get('/blog/admin/all').then((r) => r.data),
  getById: (id) => apiClient.get(`/blog/admin/${id}`).then((r) => r.data),
  create: (data) => apiClient.post('/blog', data).then((r) => r.data),
  update: (id, data) => apiClient.put(`/blog/${id}`, data).then((r) => r.data),
  remove: (id) => apiClient.delete(`/blog/${id}`),
}
