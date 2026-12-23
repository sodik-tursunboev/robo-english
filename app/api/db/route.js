// The only door to the database for the app. The browser never talks to
// Supabase directly any more: every operation is whitelisted, validated and
// runs here behind the signed session, with the server-only key.
import { serverDb } from '@/lib/supabaseServer';
import { guard } from '@/lib/serverAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SESSION_TYPES = new Set(['reading', 'listening', 'speaking', 'writing', 'vocabulary', 'chat', 'game', 'basics']);
const LEVELS = new Set(['A1', 'A2', 'B1', 'B2']);
const PAGE = 1000; // Supabase returns at most 1000 rows per request

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : null);
const int = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.round(Number(v)) : null);
const level = (v) => (LEVELS.has(v) ? v : null);

class BadInput extends Error {}

async function all(query) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query().range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE) return rows;
  }
}

const OPS = {
  async stats(db) {
    const sessions = await all(() => db.from('practice_sessions').select('created_at, type, score, total, topic').order('created_at', { ascending: false }));
    const { count, error } = await db.from('vocabulary').select('id', { count: 'exact', head: true });
    if (error) throw error;
    const { data: recent, error: e2 } = await db.from('vocabulary').select('word, meaning').order('created_at', { ascending: false }).limit(8);
    if (e2) throw e2;
    return {
      sessions: sessions
        .filter((s) => !s.type?.startsWith('probe_') && s.type !== 'debug_test')
        // topic only matters for games (which game); keep the payload small.
        .map((s) => ({ created_at: s.created_at, type: s.type, score: s.score, total: s.total, topic: s.type === 'game' ? s.topic : undefined })),
      wordCount: count || 0,
      recentWords: (recent || []).map((r) => r.word),
      recentPairs: (recent || []).filter((r) => r.meaning).map((r) => ({ word: r.word, meaning: r.meaning })),
    };
  },

  async logSession(db, b) {
    const type = str(b.type, 30);
    if (!SESSION_TYPES.has(type)) throw new BadInput('bad type');
    const { error } = await db.from('practice_sessions').insert({
      type, score: int(b.score), total: int(b.total), topic: str(b.topic, 200), level: level(b.level),
    });
    if (error) throw error;
    return { ok: true };
  },

  async chatList(db) {
    // Newest 100, returned oldest-first for display.
    const { data, error } = await db.from('chat_messages').select('role, text, created_at').order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    return { messages: (data || []).reverse() };
  },

  async chatAdd(db, b) {
    const role = b.role === 'assistant' ? 'assistant' : b.role === 'user' ? 'user' : null;
    const text = str(b.text, 4000);
    if (!role || !text) throw new BadInput('bad message');
    const { error } = await db.from('chat_messages').insert({ role, text });
    if (error) throw error;
    return { ok: true };
  },

  async vocabList(db) {
    const [{ data: topics, error: e1 }, { data: words, error: e2 }] = await Promise.all([
      db.from('vocab_topics').select('*').order('created_at', { ascending: false }).limit(30),
      db.from('vocabulary').select('id, word, meaning, created_at').order('created_at', { ascending: false }).limit(200),
    ]);
    if (e1) throw e1;
    if (e2) throw e2;
    const parsed = [];
    for (const t of topics || []) {
      try {
        const items = JSON.parse(t.items);
        if (Array.isArray(items) && items.length) parsed.push({ ...t, items });
      } catch {
        // skip a corrupted row instead of breaking the whole screen
      }
    }
    return { topics: parsed, words: words || [] };
  },

  async vocabAddTopic(db, b) {
    const items = Array.isArray(b.items) ? b.items.slice(0, 20).map((i) => ({ en: str(i?.en, 80), ru: str(i?.ru, 80), phonetic: str(i?.phonetic, 80) || '' })).filter((i) => i.en && i.ru) : [];
    const en_title = str(b.en_title, 80);
    const ru_title = str(b.ru_title, 80);
    if (!en_title || !ru_title || items.length < 4) throw new BadInput('bad topic');
    const { data, error } = await db.from('vocab_topics')
      .insert({ en_title, ru_title, emoji: '', level: level(b.level) || 'A1', items: JSON.stringify(items) })
      .select('*').single();
    if (error) throw error;
    return { topic: { ...data, items } };
  },

  async vocabAddWord(db, b) {
    const word = str(b.word, 80);
    if (!word) throw new BadInput('empty word');
    const { data, error } = await db.from('vocabulary').insert({ word, meaning: str(b.meaning, 120) || null }).select('id, word, meaning, created_at').single();
    if (error) throw error;
    return { word: data };
  },

  async vocabRemoveWord(db, b) {
    const id = str(b.id, 64);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) throw new BadInput('bad id');
    const { error } = await db.from('vocabulary').delete().eq('id', id);
    if (error) throw error;
    return { ok: true };
  },

  async mistakesAdd(db, b) {
    const rows = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map((m) => ({
      type: str(m?.type, 20) || 'other',
      question: str(m?.question, 500),
      correct_answer: str(m?.correct_answer, 300),
      user_answer: str(m?.user_answer, 300),
    })).filter((m) => m.question);
    if (!rows.length) return { ok: true };
    const { error } = await db.from('mistakes').insert(rows);
    if (error) throw error;
    return { ok: true };
  },
};

export async function POST(req) {
  const denied = await guard(req, 'db');
    if (denied) return denied;
  const body = await req.json().catch(() => null);
  const op = body && Object.prototype.hasOwnProperty.call(OPS, body.op) ? OPS[body.op] : null;
  if (!op) return Response.json({ error: 'Unknown operation.' }, { status: 400 });

  const db = serverDb();
  if (!db) return Response.json({ error: 'not-configured' }, { status: 503 });

  try {
    return Response.json(await op(db, body));
  } catch (err) {
    if (err instanceof BadInput) return Response.json({ error: err.message }, { status: 400 });
    console.error(`db ${body.op} failed`, err?.message || err);
    return Response.json({ error: 'db-error' }, { status: 500 });
  }
}
