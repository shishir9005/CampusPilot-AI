import { apiClient } from './apiClient';

const unwrapList = (data) => (Array.isArray(data) ? data : data?.results || []);

export const authService = {
  login: (payload) => apiClient.post('/auth/login/', payload).then((r) => r.data),
  register: (payload) => apiClient.post('/auth/register/', payload).then((r) => r.data),
  logout: (refresh) => apiClient.post('/auth/logout/', { refresh }),
  me: () => apiClient.get('/auth/me/').then((r) => r.data),
  updateProfile: (payload) => apiClient.patch('/auth/me/', payload).then((r) => r.data),
  changePassword: (payload) => apiClient.post('/auth/change-password/', payload).then((r) => r.data),
};

export const categoryService = {
  list: (params) => apiClient.get('/categories/', { params }).then((r) => unwrapList(r.data)),
  create: (payload) => apiClient.post('/categories/', payload).then((r) => r.data),
  update: (id, payload) => apiClient.patch(`/categories/${id}/`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/categories/${id}/`),
};

export const serviceDirectoryApi = {
  list: (params) => apiClient.get('/services/', { params }).then((r) => r.data),
  get: (id) => apiClient.get(`/services/${id}/`).then((r) => r.data),
  create: (payload) => apiClient.post('/services/', payload).then((r) => r.data),
  update: (id, payload) => apiClient.patch(`/services/${id}/`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/services/${id}/`),
};

export const requestApi = {
  list: (params) => apiClient.get('/requests/', { params }).then((r) => r.data),
  get: (id) => apiClient.get(`/requests/${id}/`).then((r) => r.data),
  create: (payload) => {
    const isForm = payload instanceof FormData;
    return apiClient
      .post('/requests/', payload, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {})
      .then((r) => r.data);
  },
  update: (id, payload) => apiClient.patch(`/requests/${id}/`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/requests/${id}/`),
  addComment: (id, body) => apiClient.post(`/requests/${id}/comments/`, { body }).then((r) => r.data),
  uploadAttachment: (id, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient
      .post(`/requests/${id}/attachments/`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  exportCsv: (params) =>
    apiClient.get('/requests/export-csv/', { params, responseType: 'blob' }).then((r) => r.data),
};

export const announcementApi = {
  list: (params) => apiClient.get('/announcements/', { params }).then((r) => r.data),
  get: (id) => apiClient.get(`/announcements/${id}/`).then((r) => r.data),
  create: (payload) => apiClient.post('/announcements/', payload).then((r) => r.data),
  update: (id, payload) => apiClient.patch(`/announcements/${id}/`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/announcements/${id}/`),
};

export const notificationApi = {
  list: (params) => apiClient.get('/notifications/', { params }).then((r) => r.data),
  unreadCount: () => apiClient.get('/notifications/unread-count/').then((r) => r.data),
  markRead: (id) => apiClient.post(`/notifications/${id}/read/`).then((r) => r.data),
  markAllRead: () => apiClient.post('/notifications/mark-all-read/').then((r) => r.data),
};

export const supportChatApi = {
  getMessages: (markRead = false) =>
    apiClient.get('/support-chat/messages/', { params: markRead ? { mark_read: '1' } : {} }).then((r) => r.data),
  sendMessage: (payload) => {
    const isForm = payload instanceof FormData;
    const body = isForm ? payload : typeof payload === 'string' ? { body: payload } : payload;
    return apiClient
      .post('/support-chat/messages/', body, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {})
      .then((r) => r.data);
  },
  unreadCount: () =>
    apiClient.get('/support-chat/unread-count/').then((r) => r.data),
  adminThreads: () =>
    apiClient.get('/admin/support-chat/threads/').then((r) => r.data),
  adminGetThread: (studentId) =>
    apiClient.get(`/admin/support-chat/threads/${studentId}/`).then((r) => r.data),
  adminReply: (studentId, payload) => {
    const isForm = payload instanceof FormData;
    const body = isForm ? payload : typeof payload === 'string' ? { body: payload } : payload;
    return apiClient
      .post(`/admin/support-chat/threads/${studentId}/`, body, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {})
      .then((r) => r.data);
  },
};

export const callApi = {
  start: (payload) => apiClient.post('/calls/start/', payload).then((r) => r.data),
  pollActive: () => apiClient.get('/calls/active/').then((r) => r.data),
  get: (id) => apiClient.get(`/calls/${id}/`).then((r) => r.data),
  answer: (id, sdp_answer) => apiClient.post(`/calls/${id}/answer/`, { sdp_answer }).then((r) => r.data),
  sendIce: (id, candidate) => apiClient.post(`/calls/${id}/ice/`, { candidate }).then((r) => r.data),
  end: (id, status = 'ended', duration_seconds = 0) =>
    apiClient.post(`/calls/${id}/end/`, { status, duration_seconds }).then((r) => r.data),
};

export const knowledgeBaseApi = {
  listFaqs: (params) => apiClient.get('/faqs/', { params }).then((r) => r.data),
  createFaq: (payload) => apiClient.post('/faqs/', payload).then((r) => r.data),
  updateFaq: (id, payload) => apiClient.patch(`/faqs/${id}/`, payload).then((r) => r.data),
  removeFaq: (id) => apiClient.delete(`/faqs/${id}/`),
  listArticles: (params) => apiClient.get('/articles/', { params }).then((r) => r.data),
  getArticle: (id) => apiClient.get(`/articles/${id}/`).then((r) => r.data),
  createArticle: (payload) => apiClient.post('/articles/', payload).then((r) => r.data),
  updateArticle: (id, payload) => apiClient.patch(`/articles/${id}/`, payload).then((r) => r.data),
  removeArticle: (id) => apiClient.delete(`/articles/${id}/`),
};

export const adminApi = {
  statistics: () => apiClient.get('/admin/statistics/').then((r) => r.data),
  listUsers: (params) => apiClient.get('/admin/users/', { params }).then((r) => r.data),
  getUser: (id) => apiClient.get(`/admin/users/${id}/`).then((r) => r.data),
  updateUser: (id, payload) => apiClient.patch(`/admin/users/${id}/`, payload).then((r) => r.data),
  auditLogs: (params) => apiClient.get('/admin/audit-logs/', { params }).then((r) => r.data),
  listSettings: () => apiClient.get('/settings/').then((r) => unwrapList(r.data)),
  updateSetting: (key, payload) => apiClient.patch(`/settings/${key}/`, payload).then((r) => r.data),
};

export const studentProfileApi = {
  getDashboard: () => apiClient.get('/student-profile/dashboard/').then((r) => r.data),
  globalSearch: (q) => apiClient.get('/student-profile/search/', { params: { q } }).then((r) => r.data),
  getMe: (reveal = false) =>
    apiClient.get('/student-profile/me/', { params: reveal ? { reveal: 'true' } : {} }).then((r) => r.data),
  updateSection: (section, payload) =>
    apiClient.patch(`/student-profile/me/${section}/`, payload).then((r) => r.data),
  uploadPhoto: (blob, filename = 'avatar.jpg') => {
    const fd = new FormData();
    fd.append('photo', blob, filename);
    return apiClient
      .post('/student-profile/me/photo/', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  removePhoto: () => apiClient.delete('/student-profile/me/photo/'),
  fetchProtectedBlob: (url) => {
    // Strip leading /api/v1 if present because apiClient already has baseURL
    const normalized = url.replace(/^\/api\/v1/, '');
    return apiClient.get(normalized, { responseType: 'blob' }).then((r) => r.data);
  },
  addEmergencyContact: (payload) =>
    apiClient.post('/student-profile/me/emergency-contacts/', payload).then((r) => r.data),
  updateEmergencyContact: (id, payload) =>
    apiClient.patch(`/student-profile/me/emergency-contacts/${id}/`, payload).then((r) => r.data),
  deleteEmergencyContact: (id) =>
    apiClient.delete(`/student-profile/me/emergency-contacts/${id}/`),
  uploadDocument: (category, file, { title = '', expiration_date = '' } = {}) => {
    const fd = new FormData();
    fd.append('category', category);
    fd.append('file', file);
    if (title) fd.append('title', title);
    if (expiration_date) fd.append('expiration_date', expiration_date);
    return apiClient
      .post('/student-profile/me/documents/', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  deleteDocument: (id) => apiClient.delete(`/student-profile/me/documents/${id}/`),
  // Admin
  adminList: (params) => apiClient.get('/admin/student-profiles/', { params }).then((r) => r.data),
  adminGet: (userId, reveal = false) =>
    apiClient.get(`/admin/student-profiles/${userId}/`, { params: reveal ? { reveal: 'true' } : {} }).then((r) => r.data),
  adminUpdateAcademic: (userId, payload) =>
    apiClient.patch(`/admin/student-profiles/${userId}/`, payload).then((r) => r.data),
  adminVerifyDocument: (docId, payload) =>
    apiClient.post(`/admin/student-documents/${docId}/verify/`, payload).then((r) => r.data),
  adminRunReminders: () =>
    apiClient.post('/admin/student-profiles/run-reminders/').then((r) => r.data),
};
