// English pronunciation.
//
// Primary source is the server TTS proxy (/api/tts-english) — a real English
// voice engine that sounds the same on every device. Browser voices are only
// an offline fallback, since their availability varies wildly by device/OS.
//
// IMPORTANT: the underlying TTS engine only accepts ~200 characters per
// request. Listening scripts are far longer than that, so long text is split
// into sentence-sized chunks and played back-to-back. Without this, every
// listening exercise failed outright.

import { setSpeaking } from './maxBus';

const audioCache = new Map();
let currentAudio = null;
let playToken = 0; // invalidates an in-flight sequence when the user hits stop

const MAX_CHUNK = 180;

/** Splits text into ≤MAX_CHUNK pieces, breaking at sentence ends where
 *  possible so the speech doesn't cut mid-thought. */
export function chunkText(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= MAX_CHUNK) return [clean];

  const sentences = clean.match(/[^.!?]+[.!?]*\s*/g) || [clean];
  const chunks = [];
  let buffer = '';

  for (const sentence of sentences) {
    if ((buffer + sentence).length <= MAX_CHUNK) {
      buffer += sentence;
      continue;
    }
    if (buffer) chunks.push(buffer.trim());
    if (sentence.length <= MAX_CHUNK) {
      buffer = sentence;
    } else {
      // A single sentence longer than the limit — split on word boundaries.
      let rest = sentence;
      while (rest.length > MAX_CHUNK) {
        let cut = rest.lastIndexOf(' ', MAX_CHUNK);
        if (cut <= 0) cut = MAX_CHUNK;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut);
      }
      buffer = rest;
    }
  }
  if (buffer.trim()) chunks.push(buffer.trim());
  return chunks.filter(Boolean);
}

function getVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices();
}

function findEnglishVoice(voices) {
  return (
    voices.find((v) => v.lang?.toLowerCase().replace('_', '-') === 'en-us') ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('en')) ||
    voices.find((v) => /english/i.test(v.name || '')) ||
    null
  );
}

function waitForVoices() {
  return new Promise((resolve) => {
    const existing = getVoices();
    if (existing.length > 0) return resolve(existing);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return resolve([]);
    let settled = false;
    const finish = (list) => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.onvoiceschanged = null;
      clearTimeout(timer);
      resolve(list);
    };
    window.speechSynthesis.onvoiceschanged = () => finish(getVoices());
    const timer = setTimeout(() => finish(getVoices()), 1500);
  });
}

export function warmUpEnglishVoice() {
  waitForVoices();
}

export function stopSpeaking() {
  playToken += 1; // any running sequence sees a stale token and halts
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
  setSpeaking(false);
}

const CACHE_NAME = 'robo-tts-v1';

async function fromCacheStorage(text) {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(`/tts-cache/${encodeURIComponent(text)}`);
    return hit ? await hit.blob() : null;
  } catch {
    return null;
  }
}

async function toCacheStorage(text, blob) {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(`/tts-cache/${encodeURIComponent(text)}`, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
  } catch {
    // storage full or blocked: memory cache still works
  }
}

/** Audio URL for a chunk: memory cache → saved on device → server proxy (1 retry). */
async function fetchChunkUrl(text) {
  const cached = audioCache.get(text);
  if (cached) return cached;
  let blob = await fromCacheStorage(text);
  if (!blob) {
    for (let i = 0; i < 2 && !blob; i++) {
      try {
        const res = await fetch(`/api/tts-english?text=${encodeURIComponent(text)}`);
        if (res.ok) blob = await res.blob();
        else if (res.status === 401) break;
      } catch {
        // network hiccup — retry once
      }
      if (!blob && i === 0) await new Promise((r) => setTimeout(r, 500));
    }
    if (!blob) throw new Error('tts unavailable');
    toCacheStorage(text, blob);
  }
  const url = URL.createObjectURL(blob);
  audioCache.set(text, url);
  return url;
}

/** Same free voice, requested straight from the browser (uses the learner's own
 *  connection instead of the server's, so server-side limits don't matter). */
function directGoogleUrl(text) {
  return `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=en&client=gtx&q=${encodeURIComponent(text)}`;
}

function playUrl(url, rate) {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.playbackRate = rate;
    currentAudio = audio;
    audio.onended = resolve;
    audio.onerror = () => reject(new Error('playback failed'));
    audio.onplaying = () => { if (currentAudio === audio) setSpeaking(true); };
    audio.play().catch(reject);
  });
}

async function speakWithBrowser(text, rate) {
  const voices = await waitForVoices();
  const voice = findEnglishVoice(voices);
  if (!voice) return { ok: false, reason: 'На этом устройстве не найден английский голос. Попробуй браузер Chrome.' };
  window.speechSynthesis.cancel();
  await new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = rate * 0.9;
    utter.voice = voice;
    utter.onstart = () => setSpeaking(true);
    utter.onend = resolve;
    utter.onerror = resolve;
    // Safety net: some browsers never fire onend.
    setTimeout(resolve, Math.max(4000, text.length * 120));
    window.speechSynthesis.speak(utter);
  });
  return { ok: true };
}

/** Plays one chunk: server voice → direct voice → device voice. */
async function playChunk(chunk, rate, nextUrlPromise, token) {
  try {
    const url = await (nextUrlPromise || fetchChunkUrl(chunk));
    await playUrl(url, rate);
    return { ok: true };
  } catch {
    // fall through
  }
  if (token !== playToken) return { ok: true };
  try {
    await playUrl(directGoogleUrl(chunk), rate);
    return { ok: true };
  } catch {
    // fall through
  }
  if (token !== playToken) return { ok: true };
  return speakWithBrowser(chunk, rate);
}

/**
 * Speaks English text with a real English accent. Handles text of any length
 * by chunking, prefetches the next chunk while the current one plays, and
 * falls back per chunk, so one failed request never stops the whole track.
 * Returns { ok, reason } so callers can tell the user honestly.
 */
export async function speakEnglish(text, rate = 1) {
  const chunks = chunkText(text);
  if (chunks.length === 0) return { ok: false, reason: 'Нет текста для озвучки.' };

  stopSpeaking();
  const myToken = playToken;
  let next = fetchChunkUrl(chunks[0]);
  next.catch(() => {});

  for (let i = 0; i < chunks.length; i++) {
    if (myToken !== playToken) return { ok: true }; // user pressed stop
    const current = next;
    if (i + 1 < chunks.length) {
      next = fetchChunkUrl(chunks[i + 1]);
      next.catch(() => {});
    }
    const r = await playChunk(chunks[i], rate, current, myToken);
    if (!r.ok) { if (myToken === playToken) setSpeaking(false); return r; }
  }
  if (myToken === playToken) setSpeaking(false);
  return { ok: true };
}
