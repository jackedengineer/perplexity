import { sessionCookie } from './auth';
import { API_ORIGIN, API_URL, DEMO } from './config';
import { demoRequest } from './demo';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}
type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown; raw?: { bytes: BodyInit; type: string; headers?: Record<string, string> }; timeout?: number };

// The session cookie is attached by hand, and every request states the server's own origin:
// the API refuses changes from anywhere else.
export async function authHeaders(): Promise<Record<string, string>> {
  const cookie = await sessionCookie();
  return { Origin: API_ORIGIN, ...(cookie ? { Cookie: cookie } : {}) };
}
// The API has three error shapes; all of them reduce to a code and a sentence.
export async function failure(response: Response) {
  const body = await response.json().catch(() => null) as { error?: { code?: string; message?: string } | string } | null;
  const error = body?.error;
  const message = typeof error === 'string' ? error : error?.message;
  const fallback = response.status === 401 ? 'Your session ended. Please sign in again.' : response.status === 429 ? 'Too many requests. Please wait before trying again.' : 'Something went wrong. Please try again.';
  return new ApiError(response.status, typeof error === 'object' && error?.code || 'UNKNOWN', message || fallback);
}
let onSignedOut: () => void = () => {};
export const setSignedOutHandler = (handler: () => void) => { onSignedOut = handler; };

export async function api<T>(path: string, { method = 'GET', body, raw, timeout = 15_000 }: Options = {}): Promise<T> {
  if (DEMO) return demoRequest(method, path, body) as T;
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeout);
  const response = await fetch(API_URL + path, {
    method, credentials: 'omit', signal: controller.signal,
    headers: { ...await authHeaders(), ...(raw ? { 'Content-Type': raw.type, ...raw.headers } : body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: raw ? raw.bytes : body === undefined ? undefined : JSON.stringify(body),
  }).finally(() => clearTimeout(timer));
  if (!response.ok) { if (response.status === 401) onSignedOut(); throw await failure(response); }
  if (response.status === 204) return undefined as T;
  return await response.json() as T;
}
export const describe = (error: unknown) => error instanceof ApiError ? error.message : 'Could not reach the server. Check your connection and try again.';
