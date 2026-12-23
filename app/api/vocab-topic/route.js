import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM = (level) => `You create an English vocabulary topic for Nikita, a school-age Russian-speaking learner at ${level} level.
${guideFor(level)}
Respond with ONLY a raw JSON object (no markdown fences):
{
  "en_title": "topic name in English",
  "ru_title": "topic name in Russian",
  "emoji": "one relevant emoji",
  "items": [{"en": "English word or short phrase; include a/an for nouns where natural (e.g. 'a table')", "ru": "Russian meaning", "phonetic": "simple Cyrillic pronunciation guide"}]
}
Include exactly 10 items. Russian speakers have no articles in their language, so show a/an with singular countable nouns. For verbs use the 'to ...' form.`;

export async function POST(req) {
  try {
    const denied = await guard(req, 'ai');
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const existing = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const avoidText = existing.length
      ? `\n\nThese topics ALREADY EXIST — do NOT generate any of these or anything closely similar: ${existing.join(', ')}.\nPick something genuinely different.`
      : '';

    const parsedJson = await generateJSON({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `Generate one new topic for level ${level}.${avoidText}\n(random seed: ${Math.random()})` }],
      temperature: 1.1,
      maxTokens: 1400,
      check: (d) => { if (!d?.en_title || !Array.isArray(d.items) || !d.items.length) throw new Error("bad vocab json"); },
    });

    const parsed = parsedJson;
    if (!parsed.en_title || !Array.isArray(parsed.items)) throw new Error('Неверный формат ответа AI.');
    return Response.json(parsed);
  } catch (err) {
    console.error('vocab-topic error', err);
    return Response.json({ error: 'Не удалось создать тему.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
