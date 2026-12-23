// Server-only: a short summary of the learner's real progress for the AI
// tutor's prompt. Read from the database here (never trusted from the
// browser), cached briefly, and skipped entirely if the DB is slow or down —
// chat must never wait on it.
import { serverDb } from './supabaseServer';

const TTL_MS = 3 * 60 * 1000;
const TIMEOUT_MS = 1500;
const SKILL_RU = { reading: 'чтение', listening: 'аудирование', speaking: 'говорение', writing: 'письмо', vocabulary: 'слова', game: 'игры', basics: 'база', chat: 'чат' };
const CORE = ['reading', 'listening', 'speaking', 'writing', 'vocabulary'];

let cache = { at: 0, text: '' };

async function build() {
  const db = serverDb();
  if (!db) return '';
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [words, sessions, mistakes] = await Promise.all([
    db.from('vocabulary').select('word, meaning').order('created_at', { ascending: false }).limit(12),
    db.from('practice_sessions').select('type, created_at').gte('created_at', since).limit(1000),
    db.from('mistakes').select('question, correct_answer, user_answer').order('created_at', { ascending: false }).limit(5),
  ]);
  const lines = [];

  const w = (words.data || []).map((r) => (r.meaning ? `${r.word} (${r.meaning})` : r.word));
  if (w.length) lines.push(`Recently saved words: ${w.join(', ')}.`);

  const s = sessions.data || [];
  if (s.length) {
    const by = {};
    for (const r of s) by[r.type] = (by[r.type] || 0) + 1;
    const weak = CORE.slice().sort((a, b) => (by[a] || 0) - (by[b] || 0))[0];
    lines.push(`Practice in the last 30 days: ${Object.entries(by).map(([k, v]) => `${SKILL_RU[k] || k} ${v}`).join(', ')}. Weakest skill: ${SKILL_RU[weak]}.`);
    const today = new Date().toDateString();
    lines.push(s.some((r) => new Date(r.created_at).toDateString() === today) ? 'He has already practised today.' : 'He has not practised yet today.');
  } else {
    lines.push('He is just starting: almost no practice yet.');
  }

  const m = (mistakes.data || []).filter((r) => r.question).map((r) => `"${String(r.question).slice(0, 90)}" — answered "${String(r.user_answer || '').slice(0, 40)}", correct "${String(r.correct_answer || '').slice(0, 40)}"`);
  if (m.length) lines.push(`Recent mistakes: ${m.join('; ')}.`);

  return lines.join('\n');
}

export async function learnerProfile() {
  if (Date.now() - cache.at < TTL_MS) return cache.text;
  try {
    const text = await Promise.race([build(), new Promise((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS))]);
    if (text === null) return cache.text; // slow DB: use the stale copy, don't block chat
    cache = { at: Date.now(), text };
    return text;
  } catch (err) {
    console.error('learnerProfile failed', err?.message);
    return cache.text;
  }
}
