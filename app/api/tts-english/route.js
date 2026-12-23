import { guard } from '@/lib/serverAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Free English text-to-speech, server-proxied (no API key). Two Google
// endpoints are tried in turn, each with one retry, and the audio is cached
// at the CDN for a month, so a word that was spoken once never costs another
// upstream request. The browser has its own fallbacks on top (lib/speech.js).
const SOURCES = [
  (q) => `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${q}`,
  (q) => `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=en&client=gtx&q=${q}`,
];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function tryFetch(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return buf.byteLength > 200 ? buf : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function GET(req) {
  const denied = await guard(req, 'tts');
    if (denied) return denied;
  const { searchParams } = new URL(req.url);
  const text = (searchParams.get('text') || '').trim();
  if (!text) return Response.json({ error: 'Нужен текст.' }, { status: 400 });
  if (text.length > 250) return Response.json({ error: 'Текст слишком длинный.' }, { status: 400 });

  const q = encodeURIComponent(text);
  for (let round = 0; round < 2; round++) {
    for (const src of SOURCES) {
      const audio = await tryFetch(src(q));
      if (audio) {
        return new Response(audio, {
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'public, max-age=2592000, s-maxage=2592000, stale-while-revalidate=86400, immutable',
          },
        });
      }
    }
    if (round === 0) await new Promise((r) => setTimeout(r, 400));
  }
  return Response.json({ error: 'Озвучка временно недоступна.' }, { status: 503 });
}
