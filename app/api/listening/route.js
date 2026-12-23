import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';
import { pickOfflineTrack } from '@/lib/offlineListening';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM = (level) => `You create short English listening scripts for Nikita, a school-age Russian-speaking learner at ${level} level.
${guideFor(level)}
Length: A1 40-60 words, A2 60-90, B1 90-130, B2 130-180.
The "script" field must be ENTIRELY IN ENGLISH — it will be read aloud by text-to-speech, so no Russian inside it.

Respond with ONLY a raw JSON object (no markdown fences):
{
  "title": "short title in English with Russian translation in parentheses",
  "script": "the English script only, natural spoken style",
  "translation": "full Russian translation of the script",
  "questions": [
    {"question": "a comprehension question in Russian", "options": ["four options in Russian"], "answerIndex": 0}
  ]
}
Always exactly 4 questions.`;

export async function POST(req) {
  const denied = await guard(req, 'ai');
    if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const level = safeLevel(body?.level);
  const avoid = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
  try {
    const topic = (body?.topic || '').trim() || 'повседневная ситуация подростка (школа, футбол, игры, друзья, поездка, магазин)';
    const avoidText = avoid.length ? ` Do NOT reuse these recent titles: ${avoid.join(' | ')}.` : '';

    const parsedJson = await generateJSON({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `Topic: ${topic}.${avoidText} (random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 1400,
      check: (d) => {
        if (!d?.script || !Array.isArray(d.questions) || !d.questions.length) throw new Error('bad listening json');
      },
    });
    return Response.json(parsedJson);
  } catch (err) {
    // Every AI model is busy: serve a built-in track so Listening still works.
    console.error('listening: all AI failed, serving built-in track', err.attempts || err.message);
    return Response.json(pickOfflineTrack(level, avoid));
  }
}
