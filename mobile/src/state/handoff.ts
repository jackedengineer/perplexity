// A question typed on the home screen is carried to the thread screen, which runs it.
export type Handoff = { conversationId: string; text: string; mode: 'FAST' | 'CHAT'; modelKey: string; documents: { id: string; title: string }[] };
let waiting: Handoff | null = null;
export const handOff = (next: Handoff) => { waiting = next; };
// Reading does not consume it, so a render that runs twice sees the same answer.
export const peekHandoff = (conversationId: string) => waiting?.conversationId === conversationId ? waiting : null;
export const clearHandoff = () => { waiting = null; };
