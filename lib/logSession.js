import { db } from './db';

const FAIL_KEY = 'lastLogFailure';

/** Logs one completed practice activity (fire-and-forget; never throws). */
export async function logSession({ type, score = null, total = null, topic = null, level = null }) {
  try {
    await db('logSession', { type, score, total, topic, level });
    try { localStorage.removeItem(FAIL_KEY); } catch {}
  } catch (err) {
    try { localStorage.setItem(FAIL_KEY, String(err?.code || err)); } catch {}
  }
}

/** Saves wrong answers for later review (fire-and-forget). */
export async function logMistakes(items) {
  if (!items?.length) return;
  try { await db('mistakesAdd', { items }); } catch { /* not critical */ }
}

export function getLastLogFailure() {
  try { return localStorage.getItem(FAIL_KEY); } catch { return null; }
}
