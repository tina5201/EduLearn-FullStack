// =============================================================================
// src/lib/api.ts  –  Centralised API client for EduLearn
// All calls attach JWT automatically; errors are thrown as Error objects.
// =============================================================================

const BASE = '/api';

// ── Token storage ──────────────────────────────────────────────────────────
const TOKEN_KEY = 'edulearn_jwt';
export const getToken  = () => localStorage.getItem(TOKEN_KEY);
export const setToken  = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// ── Core fetch ─────────────────────────────────────────────────────────────
async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method, headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.message || `Error ${res.status}`);
  return data as T;
}

export const api = {
  get:    <T>(p: string)              => req<T>('GET',    p),
  post:   <T>(p: string, b?: unknown) => req<T>('POST',   p, b),
  put:    <T>(p: string, b?: unknown) => req<T>('PUT',    p, b),
  delete: <T>(p: string)              => req<T>('DELETE', p),
};

// =============================================================================
// AUTH
// =============================================================================
export const authApi = {
  login:    (email: string, password: string) =>
    api.post<{token:string;user:any}>('/auth/login', {email, password}),
  register: (name: string, email: string, password: string, role?: string) =>
    api.post<{token:string;user:any}>('/auth/register', {name, email, password, role}),
  profile:  () => api.get<any>('/auth/profile'),
  updateProfile: (u: {name?:string;bio?:string}) => api.put<any>('/auth/profile', u),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<{message:string}>('/auth/change-password', {currentPassword, newPassword}),
};

// =============================================================================
// COURSES
// =============================================================================
export const coursesApi = {
  getAll: (p?: {search?:string;category?:string;level?:string;price?:string}) => {
    const q = p ? '?'+new URLSearchParams(
      Object.fromEntries(Object.entries(p).filter(([,v])=>v)) as any
    ).toString() : '';
    return api.get<any[]>(`/courses${q}`);
  },
  getById:      (id: string) => api.get<any>(`/courses/${id}`),
  getCategories: ()          => api.get<string[]>('/courses/categories'),
  create:       (d: any)     => api.post<any>('/courses', d),
  update:       (id: string, d: any) => api.put<any>(`/courses/${id}`, d),
  delete:       (id: string) => api.delete<any>(`/courses/${id}`),
  getLessons:   (cid: string) => api.get<any[]>(`/courses/${cid}/lessons`),
  addLesson:    (cid: string, d: any) => api.post<any>(`/courses/${cid}/lessons`, d),
  updateLesson: (cid: string, lid: string, d: any) => api.put<any>(`/courses/${cid}/lessons/${lid}`, d),
  deleteLesson: (cid: string, lid: string) => api.delete<any>(`/courses/${cid}/lessons/${lid}`),
};

// =============================================================================
// ENROLLMENTS
// =============================================================================
export const enrollmentsApi = {
  enroll:        (courseId: string) => api.post<any>('/enroll', {courseId}),
  getMyEnrollments: () => api.get<any[]>('/enrollments/my'),
  getAll:        ()              => api.get<any[]>('/enrollments'),
  getForCourse:  (cid: string)   => api.get<any[]>(`/enrollments/course/${cid}`),
};

// =============================================================================
// PROGRESS
// =============================================================================
export const progressApi = {
  getAll:           () => api.get<any[]>('/progress/all'),
  getCourseProgress: (cid: string) => api.get<any>(`/progress/${cid}`),
  completeLesson:   (cid: string, lid: string) => api.post<any>(`/progress/${cid}/complete/${lid}`),
};

// =============================================================================
// LIVE SESSIONS
// =============================================================================
export const liveSessionsApi = {
  getAll:     () => api.get<any[]>('/live-sessions'),
  getUpcoming: () => api.get<any[]>('/live-sessions/upcoming'),
  getById:    (id: string) => api.get<any>(`/live-sessions/${id}`),
  create:     (d: any) => api.post<any>('/live-sessions', d),
  update:     (id: string, d: any) => api.put<any>(`/live-sessions/${id}`, d),
  delete:     (id: string) => api.delete<any>(`/live-sessions/${id}`),
  join:       (id: string) => api.post<{meetingLink:string;message:string}>(`/live-sessions/${id}/join`),
};

// =============================================================================
// DISCUSSIONS
// =============================================================================
export const discussionsApi = {
  getThreads:   (cid: string) => api.get<any[]>(`/discussions/${cid}`),
  getReplies:   (cid: string, tid: string) => api.get<any[]>(`/discussions/${cid}/${tid}/replies`),
  createThread: (cid: string, d: {title:string;content:string}) => api.post<any>(`/discussions/${cid}`, d),
  reply:        (cid: string, tid: string, content: string) => api.post<any>(`/discussions/${cid}/${tid}/reply`, {content}),
  update:       (pid: string, content: string) => api.put<any>(`/discussions/post/${pid}`, {content}),
  delete:       (pid: string) => api.delete<any>(`/discussions/post/${pid}`),
};

// =============================================================================
// NOTIFICATIONS
// =============================================================================
export const notificationsApi = {
  getAll:     () => api.get<{notifications:any[];unreadCount:number}>('/notifications'),
  markRead:   (id: string) => api.put<any>(`/notifications/${id}/read`),
  markAllRead: () => api.put<any>('/notifications/read-all'),
  delete:     (id: string) => api.delete<any>(`/notifications/${id}`),
};

// =============================================================================
// PAYMENTS
// =============================================================================
export const paymentsApi = {
  createPayment: (d: {courseId:string;method:string;cardNumber?:string;expiry?:string;cvv?:string}) =>
    api.post<any>('/payments', d),
  getHistory:    () => api.get<any[]>('/payments/history'),
  getAll:        () => api.get<any[]>('/payments'),
  getStats:      () => api.get<any>('/payments/stats'),
};

// =============================================================================
// USERS (Admin)
// =============================================================================
export const usersApi = {
  getAll:  () => api.get<any[]>('/users'),
  getById: (id: string) => api.get<any>(`/users/${id}`),
  update:  (id: string, d: any) => api.put<any>(`/users/${id}`, d),
  delete:  (id: string) => api.delete<any>(`/users/${id}`),
};

// =============================================================================
// ADMIN
// =============================================================================
export const adminApi = {
  getStats:           () => api.get<any>('/admin/stats'),
  getInstructorStats: () => api.get<any>('/admin/instructor-stats'),
};
