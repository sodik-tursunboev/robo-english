// Word and phrase translation for "tap a word". Free at every step:
// own dictionary → Google's free endpoint from the browser → our server
// (same endpoint, then the free AI models).
import { wordPool } from './gameWords';

const cache = new Map();
let dict = null;
function local(q) {
  if (!dict) {
    dict = new Map();
    for (const l of ['A1', 'A2', 'B1', 'B2']) for (const w of wordPool(l)) dict.set(w.en.toLowerCase(), w.ru);
  }
  return dict.get(q.toLowerCase());
}

export const isCyrillic = (s) => /[а-яё]/i.test(s);

/** Google's answer → { main, more: [other meanings] } or null. */
export function parseGoogle(json, q) {
  const main = (Array.isArray(json?.[0]) ? json[0] : []).map((r) => r?.[0] || '').join('').trim();
  if (!main || main.toLowerCase() === q.toLowerCase()) return null;
  const more = (Array.isArray(json?.[1]) ? json[1] : []).flatMap((r) => (Array.isArray(r?.[1]) ? r[1].slice(0, 3) : []));
  return { main, more: [...new Set(more)].filter((m) => m.toLowerCase() !== main.toLowerCase()).slice(0, 4) };
}

export const googleUrl = (q, to) =>
  `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${to === 'ru' ? 'en' : 'ru'}&tl=${to}&dt=t&dt=bd&q=${encodeURIComponent(q)}`;

async function direct(q, to) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 3500);
  try {
    const res = await fetch(googleUrl(q, to), { signal: ctrl.signal, credentials: 'omit' });
    return res.ok ? parseGoogle(await res.json(), q) : null;
  } catch {
    return null;
  } finally { clearTimeout(t); }
}

/** Translates to Russian, or to English when the text is Russian. */
export async function translate(text) {
  const q = String(text || '').trim().slice(0, 300);
  if (!q) return null;
  const to = isCyrillic(q) ? 'en' : 'ru';
  const key = q.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const own = to === 'ru' ? local(q) : null;
  let out = own ? { main: own, more: [] } : await direct(q, to);
  if (!out) {
    try {
      const res = await fetch(`/api/word?q=${encodeURIComponent(q)}`);
      if (res.ok) out = await res.json();
    } catch { /* offline */ }
  }
  if (out) cache.set(key, out);
  return out;
}
