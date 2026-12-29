import { fetch as streamingFetch } from 'expo/fetch';
import { Platform } from 'react-native';
import { API_URL, DEMO } from './config';
import { demoChat } from './demo';
import { api, authHeaders, failure } from './http';
import type { ChatRequest, CommittedAnswer, RunState, Stage } from './types';

export type RunEvents = { onRun(runId: string, revision: number): void; onStage(stage: Stage): void };
export class RunFailure extends Error {}

// One question, start to finish. The server sends stages, then the whole checked answer at once
// (answers are never streamed word by word). Resolves with the saved answer or throws RunFailure.
export async function runQuestion(request: ChatRequest, events: RunEvents, signal: AbortSignal): Promise<CommittedAnswer> {
  if (DEMO) return demoChat(request, events, signal);
  const send = Platform.OS === 'web' ? fetch : streamingFetch as unknown as typeof fetch;
  const response = await send(API_URL + '/api/chat', { method: 'POST', credentials: 'omit', signal, headers: { ...await authHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
  const runId = response.headers.get('x-run-id'), revision = Number(response.headers.get('x-run-revision'));
  if (runId && Number.isSafeInteger(revision)) events.onRun(runId, revision);
  if (!response.ok) throw await failure(response);
  const reader = response.body?.getReader();
  if (!reader) throw new RunFailure('Research is temporarily unavailable. Please try again later.');
  const decoder = new TextDecoder();
  let buffer = '', answer: CommittedAnswer | null = null, problem = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let end: number;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const line = buffer.slice(0, end).trim(); buffer = buffer.slice(end + 2);
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') continue;
      let chunk: { type?: string; data?: unknown; errorText?: string };
      try { chunk = JSON.parse(payload); } catch { continue; }
      if (chunk.type === 'data-run') { const run = chunk.data as { runId: string; revision: number }; events.onRun(run.runId, run.revision); }
      else if (chunk.type === 'data-stage') events.onStage((chunk.data as { stage: Stage }).stage);
      else if (chunk.type === 'data-answer') answer = chunk.data as CommittedAnswer;
      else if (chunk.type === 'error') problem = chunk.errorText || 'Research is temporarily unavailable. Please try again later.';
    }
  }
  if (answer && answer.conversationId === request.conversationId) return answer;
  throw new RunFailure(problem || 'The connection dropped before the answer arrived.');
}
export const runState = (runId: string) => api<RunState>(`/api/runs/${runId}`, { timeout: 8000 });
export const cancelRun = (runId: string) => api<RunState>(`/api/runs/${runId}/cancellation`, { method: 'POST', timeout: 8000 });

// After a dropped stream the run may still finish on the server: ask for its saved state until it settles.
export async function recoverRun(runId: string, onStage: (stage: Stage | null) => void, signal: AbortSignal): Promise<RunState | null> {
  let pause = 1000;
  const deadline = Date.now() + 50_000;
  while (!signal.aborted && Date.now() < deadline) {
    let state: RunState;
    try { state = await runState(runId); } catch { return null; }
    if (['COMPLETED', 'NEEDS_CLARIFICATION', 'UNAVAILABLE'].includes(state.state)) return state;
    onStage(state.state === 'CHECKING_REQUEST' ? null : state.state as Stage);
    await new Promise(resolve => setTimeout(resolve, pause));
    pause = Math.min(5000, pause * 1.5);
  }
  return null;
}
