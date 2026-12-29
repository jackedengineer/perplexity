// Shapes of the web app's JSON API, as its route handlers return them.
export type Conversation = { id: string; title: string; revision: number; createdAt: string; updatedAt: string; pinnedAt?: string | null; memoryEnabled?: boolean };
export type AnswerNode = {
  type: 'paragraph' | 'heading' | 'text' | 'strong' | 'emphasis' | 'blockquote' | 'list' | 'listItem' | 'code' | 'inlineCode' | 'break' | 'thematicBreak' | 'citation';
  text?: string; depth?: number; ordered?: boolean; start?: number; number?: number; children?: AnswerNode[];
};
export type Source = {
  sourceId: string; number: number; url: string; title: string; domain: string; supportStatus: 'NOT_CHECKED';
  retrievedAt?: string; publishedAt?: string | null; contentKind?: 'SEARCH_PASSAGE' | 'EXTRACTED_PAGE' | 'DOCUMENT_PAGE';
};
export type PublicAnswer = { kind: 'ANSWER' | 'NO_EVIDENCE' | 'CLARIFICATION' | 'CHAT'; document: AnswerNode[]; sources: Source[]; additionalSources?: Source[] };
export type HistoryItem = {
  id: string; role: 'USER' | 'ASSISTANT'; kind: 'QUESTION' | 'ANSWER' | 'CLARIFICATION'; parts: { type: 'text'; text: string }[];
  answer?: PublicAnswer; attachments?: { id: string; title: string }[]; sequence: number; createdAt: string;
};
export type ModelKey = string;
export type RunMode = 'FAST' | 'CHAT';
export type Mode = RunMode | 'DEEP';
export type Model = { key: ModelKey; name: string; credits: number; band: 'ECONOMY' | 'STANDARD' };
type Window = { limit: number; used: number; reserved: number; remaining: number; resetsAt: string };
export type Usage = { tier: 'GUEST' | 'FREE'; subscription: { plan: 'PRO'; endsAt: string; reportsRemaining: number } | null; answers: Window; period: Window; day: Window };
export type ModelAccess = { models: Model[]; usage: Usage; researchAvailable: boolean; documents: boolean };
export type Stage = 'PLANNING' | 'SEARCHING' | 'PREPARING_ANSWER' | 'CHECKING_ANSWER' | 'SAVING_ANSWER';
export const STAGE_LABELS: Record<Stage, string> = {
  PLANNING: 'Understanding your question', SEARCHING: 'Searching the web', PREPARING_ANSWER: 'Preparing an answer',
  CHECKING_ANSWER: 'Checking the answer', SAVING_ANSWER: 'Saving the answer',
};
export type CommittedAnswer = { runId: string; conversationId: string; revision: number; messageId: string; text: string; answer: PublicAnswer; createdAt: string };
export type RunState = {
  runId: string; conversationId: string; revision: number;
  state: 'CHECKING_REQUEST' | 'PLANNING' | 'SEARCHING' | 'PREPARING_ANSWER' | 'CHECKING_ANSWER' | 'COMPLETED' | 'NEEDS_CLARIFICATION' | 'UNAVAILABLE';
  answer?: CommittedAnswer; terminalReason?: 'CANCELLED' | 'TIMED_OUT';
};
export type ChatRequest = { conversationId: string; clientRequestId: string; expectedRevision: number; message: { text: string }; mode: RunMode; modelKey: ModelKey; documentIds?: string[] };
export type Memory = { paused: boolean; instructions: string | null };
export type Feedback = { rating: 'HELPFUL' | 'NOT_HELPFUL' | null; reason: 'MISSING_EVIDENCE' | 'WRONG_INTERPRETATION' | 'FALSE_REFUSAL' | null; version: number };
export type UserDocument = { id: string; title: string; status: 'PROCESSING' | 'READY' | 'FAILED'; pageCount: number; byteSize: number; createdAt: string; failure: 'UNREADABLE' | 'EMBEDDING_FAILED' | null };
export type DocumentLimits = { maxDocuments: number; maxBytes: number; maxPages: number };
export type JobState = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'CANCELLED' | 'FAILED' | 'EXPIRED' | 'NEEDS_INPUT';
export type Clarification = { questions: { id: 'Q1' | 'Q2'; question: string; options: string[] }[]; canContinue: boolean };
export type ReportSection = { title: string; markdown: string; answer: PublicAnswer };
export type Report = { question: string; createdAt: string; sections: ReportSection[] };
export type JobView = { id: string; state: JobState; createdAt: string; deadlineAt: string; cursor: number; question?: string; locale?: string; notice?: string; clarification?: Clarification; report?: Report };
export type JobEvent = { sequence: number; code: string; step: string | null; createdAt: string };
export type JobSummary = { id: string; state: JobState; createdAt: string; question: string | null };
export type Billing = { amountPaise: number; currency: 'INR'; jobLimit: number; access: { endsAt: string; remaining: number } | null };
export type SessionUser = { id: string; name: string; email: string; isAnonymous?: boolean | null };
export const JOB_LABEL: Record<JobState, string> = { QUEUED: 'Queued', RUNNING: 'Researching', COMPLETED: 'Report ready', CANCELLED: 'Stopped', FAILED: 'Couldn’t finish', EXPIRED: 'Ran out of time', NEEDS_INPUT: 'Needs a detail' };
