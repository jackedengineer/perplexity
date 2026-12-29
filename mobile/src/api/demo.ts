// Sample data for EXPO_PUBLIC_DEMO=1: lets the screens be reviewed with no server or account.
import type { ChatRequest, CommittedAnswer, Conversation, HistoryItem, PublicAnswer, Stage } from './types';

const now = () => new Date().toISOString();
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const answer: PublicAnswer = {
  kind: 'ANSWER',
  sources: [{ sourceId: 'S1', number: 1, url: 'https://www.noaa.gov/education/resource-collections/freshwater/water-cycle', title: 'Water cycle', domain: 'noaa.gov', supportStatus: 'NOT_CHECKED', contentKind: 'SEARCH_PASSAGE', retrievedAt: now(), publishedAt: null }],
  document: [
    { type: 'paragraph', children: [{ type: 'text', text: 'The water cycle moves water between the ocean, land and atmosphere. Heat from the Sun causes water to evaporate; plants also release vapor, a process called ' }, { type: 'strong', children: [{ type: 'text', text: 'transpiration' }] }, { type: 'text', text: '. As moist air rises and cools, vapor condenses into clouds.' }, { type: 'citation', number: 1 }] },
    { type: 'heading', depth: 2, children: [{ type: 'text', text: 'The main stages' }] },
    { type: 'list', ordered: false, children: ['Evaporation: liquid water becomes vapor.', 'Condensation: vapor forms cloud droplets.', 'Precipitation: water returns to Earth.'].map(text => ({ type: 'listItem' as const, children: [{ type: 'paragraph' as const, children: [{ type: 'strong' as const, children: [{ type: 'text' as const, text: text.split(':')[0] + ':' }] }, { type: 'text' as const, text: text.split(':')[1] }] }] })) },
    { type: 'paragraph', children: [{ type: 'text', text: 'Run ' }, { type: 'inlineCode', text: 'cycle.step()' }, { type: 'text', text: ' to model one pass.' }] },
  ],
};
const list: Conversation[] = [
  { id: id(1), title: 'How does the water cycle work?', revision: 1, createdAt: now(), updatedAt: now(), pinnedAt: null, memoryEnabled: true },
  { id: id(2), title: 'Compare usage-based and seat pricing for a developer tool', revision: 1, createdAt: now(), updatedAt: now(), pinnedAt: now(), memoryEnabled: true },
];
const history: Record<string, HistoryItem[]> = {
  [id(1)]: [
    { id: id(11), role: 'USER', kind: 'QUESTION', parts: [{ type: 'text', text: 'How does the water cycle work?' }], sequence: 1, createdAt: now() },
    { id: id(12), role: 'ASSISTANT', kind: 'ANSWER', parts: [{ type: 'text', text: 'The water cycle moves water…' }], answer, sequence: 2, createdAt: now() },
  ],
};
const window = (limit: number, remaining: number) => ({ limit, used: limit - remaining, reserved: 0, remaining, resetsAt: now() });
let counter = 100, memory = { paused: false, instructions: null as string | null };

export function demoRequest(method: string, path: string, body: unknown): unknown {
  const [route] = path.split('?');
  const conversationId = route.match(/^\/api\/conversations\/([^/]+)/u)?.[1];
  if (route === '/api/models') return { researchAvailable: true, documents: true, models: [
    { key: 'economy-nano', name: 'GPT-4.1 nano', credits: 2, band: 'ECONOMY' }, { key: 'economy-mistral', name: 'Mistral Small', credits: 2, band: 'ECONOMY' },
    { key: 'fast-default', name: 'GPT-4.1 mini', credits: 5, band: 'STANDARD' }, { key: 'standard-deepseek', name: 'DeepSeek V3', credits: 5, band: 'STANDARD' }],
    usage: { tier: 'FREE', subscription: null, answers: window(10, 8), period: window(600, 540), day: window(60, 40) } };
  if (route === '/api/conversations' && method === 'GET') {
    const q = decodeURIComponent(path.match(/[?&]q=([^&]*)/u)?.[1] ?? '').toLowerCase();
    return { items: list.filter(item => item.title.toLowerCase().includes(q) && (!path.includes('pinned=true') || item.pinnedAt)), nextCursor: null };
  }
  if (route === '/api/conversations' && method === 'POST') { const created: Conversation = { id: id(++counter), title: 'New search', revision: 0, createdAt: now(), updatedAt: now(), pinnedAt: null, memoryEnabled: (body as { memory?: false }).memory !== false }; list.unshift(created); history[created.id] = []; return { conversation: created }; }
  if (conversationId) {
    const found = list.find(item => item.id === conversationId)!;
    if (route.endsWith('/messages')) return { items: [], nextBefore: null };
    if (route.endsWith('/pin')) { found.pinnedAt = (body as { pinned: boolean }).pinned ? now() : null; return { conversation: found }; }
    if (method === 'PATCH') { found.title = (body as { title: string }).title; found.revision += 1; return { conversation: found }; }
    if (method === 'DELETE') { list.splice(list.indexOf(found), 1); return undefined; }
    return { conversation: found, messages: history[conversationId] ?? [], nextBefore: null };
  }
  if (route === '/api/memory') { if (method === 'PATCH') memory = { ...memory, ...(body as object) }; return { data: method === 'DELETE' ? { deleted: 3 } : memory }; }
  if (route.endsWith('/feedback')) return { rating: method === 'PUT' ? (body as { rating: string }).rating : null, reason: null, version: method === 'PUT' ? 1 : 0 };
  if (route === '/api/documents') return { data: [{ id: id(50), title: 'Aurora water report.pdf', status: 'READY', pageCount: 12, byteSize: 482_133, createdAt: now(), failure: null }], limits: { maxDocuments: 20, maxBytes: 10_485_760, maxPages: 300 } };
  if (route === '/api/jobs') return method === 'GET' ? { jobs: [] } : { id: id(70) };
  if (route === '/api/billing') return { amountPaise: 99_900, currency: 'INR', jobLimit: 7, access: null };
  return {};
}
export async function demoChat(request: ChatRequest, events: { onRun(runId: string, revision: number): void; onStage(stage: Stage): void }, signal: AbortSignal): Promise<CommittedAnswer> {
  const runId = id(++counter), revision = request.expectedRevision + 1;
  events.onRun(runId, revision);
  for (const stage of ['PLANNING', 'SEARCHING', 'PREPARING_ANSWER', 'CHECKING_ANSWER'] as const) {
    await new Promise(resolve => setTimeout(resolve, 900));
    if (signal.aborted) throw new Error('Research stopped.');
    events.onStage(stage);
  }
  const saved: CommittedAnswer = { runId, conversationId: request.conversationId, revision, messageId: id(++counter), text: 'The water cycle moves water…', answer, createdAt: now() };
  const found = list.find(item => item.id === request.conversationId);
  if (found) { found.revision = revision; if (found.title === 'New search') found.title = request.message.text.slice(0, 80); }
  (history[request.conversationId] ??= []).push(
    { id: id(++counter), role: 'USER', kind: 'QUESTION', parts: [{ type: 'text', text: request.message.text }], sequence: counter, createdAt: now() },
    { id: saved.messageId, role: 'ASSISTANT', kind: 'ANSWER', parts: [{ type: 'text', text: saved.text }], answer, sequence: counter + 1, createdAt: now() });
  return saved;
}
