import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM = (level) => `You generate ONE English speaking-practice question for Nikita, a school-age Russian-speaking learner at ${level} level.
${guideFor(level)}
A1: a very simple question answerable in 1-2 short sentences. A2: 3-4 sentences. B1: 4-6 sentences with an opinion. B2: open-ended, developed answer.

Write the question itself in Russian (so the learner understands what to talk about), and include 2-3 useful English words/phrases the learner could use.

Respond with ONLY a raw JSON object: {"question": "the Russian prompt telling the learner what to speak about in English, no emojis, use masculine Russian forms when addressing him", "helperWords": ["English word — Russian meaning", "English word — Russian meaning"]}`;

export async function POST(req) {
  try {
    const denied = await guard(req, 'ai');
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const hint = (body?.hint || '').trim();
    const avoid = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const hintText = hint ? `Base the topic loosely on: "${hint}".` : 'Pick a varied theme a school-age learner would enjoy talking about (sport, games, school, friends, films, travel, tech).';
    const avoidText = avoid.length ? `\nDo NOT reuse these recent topics: ${avoid.join(' | ')}` : '';

    const parsedJson = await generateJSON({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `${hintText}${avoidText}\n(random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 500,
      check: (d) => { if (typeof d?.question !== "string" || !d.question.trim()) throw new Error("bad speaking json"); if (!Array.isArray(d.helperWords)) d.helperWords = []; },
    });
    return Response.json(parsedJson);
  } catch (err) {
    console.error('speaking route error', err);
    return Response.json({ error: 'Не удалось создать вопрос.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
