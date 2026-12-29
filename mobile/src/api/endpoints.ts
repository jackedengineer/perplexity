import { api } from './http';
import type { Billing, Clarification, Conversation, DocumentLimits, Feedback, HistoryItem, JobEvent, JobSummary, JobView, Memory, ModelAccess, UserDocument } from './types';

const query = (values: Record<string, string | number | boolean | undefined>) => {
  const parts = Object.entries(values).filter(([, value]) => value !== undefined && value !== '').map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};
export const conversations = {
  list: (options: { q?: string; pinned?: boolean; cursor?: string; limit?: number } = {}) =>
    api<{ items: Conversation[]; nextCursor: string | null }>(`/api/conversations${query({ limit: options.limit ?? 20, q: options.q, cursor: options.cursor, pinned: options.pinned ? 'true' : undefined })}`),
  // "New search" is the one title the server replaces with the first question.
  create: (clientRequestId: string, temporary: boolean) =>
    api<{ conversation: Conversation }>('/api/conversations', { method: 'POST', body: { title: 'New search', clientRequestId, ...(temporary ? { memory: false } : {}) } }).then(result => result.conversation),
  open: (id: string) => api<{ conversation: Conversation; messages: HistoryItem[]; nextBefore: number | null }>(`/api/conversations/${id}?limit=20`),
  older: (id: string, before: number) => api<{ items: HistoryItem[]; nextBefore: number | null }>(`/api/conversations/${id}/messages?before=${before}&limit=20`),
  rename: (id: string, title: string, expectedRevision: number) => api<{ conversation: Conversation }>(`/api/conversations/${id}`, { method: 'PATCH', body: { title, expectedRevision } }).then(result => result.conversation),
  pin: (id: string, pinned: boolean) => api<{ conversation: Conversation }>(`/api/conversations/${id}/pin`, { method: 'PATCH', body: { pinned } }).then(result => result.conversation),
  remove: (id: string) => api<void>(`/api/conversations/${id}`, { method: 'DELETE' }),
  exported: (id: string) => api<unknown>(`/api/conversations/${id}/export`),
};
export const models = () => api<ModelAccess>('/api/models');
export const memory = {
  read: () => api<{ data: Memory }>('/api/memory').then(result => result.data),
  update: (change: Partial<Memory>) => api<{ data: Memory }>('/api/memory', { method: 'PATCH', body: change }).then(result => result.data),
  clear: () => api<{ data: { deleted: number } }>('/api/memory', { method: 'DELETE' }).then(result => result.data.deleted),
};
export const feedback = {
  read: (messageId: string) => api<Feedback>(`/api/messages/${messageId}/feedback`),
  send: (messageId: string, rating: 'HELPFUL' | 'NOT_HELPFUL', reason: Feedback['reason'], expectedVersion: number) =>
    api<Feedback>(`/api/messages/${messageId}/feedback`, { method: 'PUT', body: { rating, reason, expectedVersion } }),
};
export const documents = {
  list: () => api<{ data: UserDocument[]; limits: DocumentLimits }>('/api/documents'),
  upload: (bytes: BodyInit, name: string) => api<{ data: UserDocument }>('/api/documents', { method: 'POST', timeout: 60_000, raw: { bytes, type: 'application/pdf', headers: { 'X-File-Name': encodeURIComponent(name) } } }).then(result => result.data),
  remove: (id: string) => api<void>(`/api/documents/${id}`, { method: 'DELETE' }),
};
export const jobs = {
  list: () => api<{ jobs: JobSummary[] }>('/api/jobs').then(result => result.jobs),
  start: (question: string, requestId: string, locale: string, continuation?: { jobId: string; answers: { id: Clarification['questions'][number]['id']; answer: string }[] }) =>
    api<{ id: string }>('/api/jobs', { method: 'POST', body: { version: 1, workflow: 'deep-research-v2', requestId, question, locale, ...(continuation ? { continuation } : {}) } }).then(result => result.id),
  read: (id: string, after: number) => api<{ job: JobView; events: JobEvent[] }>(`/api/jobs/${id}?after=${after}`),
  cancel: (id: string) => api<{ job: JobView }>(`/api/jobs/${id}/cancel`, { method: 'POST' }).then(result => result.job),
  remove: (id: string) => api<{ removed: true }>(`/api/jobs/${id}/delete`, { method: 'POST' }),
};
export const billing = () => api<Billing>('/api/billing');
