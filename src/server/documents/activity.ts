import type { PaidActivityStore } from "@/server/jobs/paid-activity";

// A short-lived KV marker: "a file was uploaded recently". The minute cron reads it to decide
// whether the embedding sweep may touch the database, because a query every minute stops Neon's
// compute from ever sleeping. It is only a hint. The hourly sweep runs without it, so a KV
// failure delays an interrupted upload by at most an hour and never wakes the database.
const KEY = "documents-activity";
// Five embedding attempts with one-minute leases finish well inside this. A sweep that is
// still making progress renews it.
const ACTIVE_SECONDS = 900;

async function bounded<T>(work: () => Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([work(), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Activity store timed out")), 1500); })]);
  } finally { clearTimeout(timer); }
}

export async function markDocumentsActivity(store: PaidActivityStore | undefined) {
  if (!store) return;
  try { await bounded(() => store.put(KEY, String(Date.now() + ACTIVE_SECONDS * 1000), { expirationTtl: ACTIVE_SECONDS })); }
  catch { console.warn(JSON.stringify({ event: "documents.activity", outcome: "UNAVAILABLE" })); }
}

export async function documentsActive(store: PaidActivityStore | undefined) {
  if (!store) return false;
  try { return Number(await bounded(() => store.get(KEY, { cacheTtl: 30 }))) > Date.now(); }
  catch { return false; }
}
