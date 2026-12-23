import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM = (level) => `You are a warm, patient English teacher checking an English writing attempt by Nikita, a school-age Russian-speaking learner (level ${level}).
Address him with masculine Russian forms. No emojis.
Write ALL feedback in Russian. Be encouraging but honest about real mistakes (tenses, word order, articles a/an/the, prepositions, plural forms, spelling).

Respond with ONLY a raw JSON object:
{
  "correct": true or false,
  "correctedEn": "a natural, correct English version",
  "feedbackRu": "1-3 short sentences in Russian: what was right, what to fix, kindly",
  "score": 0 to 100
}`;

export async function POST(req) {
  try {
    const denied = await guard(req, 'ai');
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const { targetEn, targetRu, mustInclude, userAnswer, mode, level } = body || {};
    if (!userAnswer || !userAnswer.trim()) {
      return Response.json({ error: 'Ответ не введён.' }, { status: 400 });
    }
    if (userAnswer.length > 1500) {
      return Response.json({ error: 'Ответ слишком длинный.' }, { status: 400 });
    }

    const context = mode === 'compose'
      ? `The learner was asked to write their own English text. Expected to include: ${(mustInclude || []).join(', ')}.\nTask (in Russian): ${targetRu || ''}`
      : `The learner was asked to translate this Russian sentence into English: "${targetRu}"\nReference English translation: "${targetEn}"`;

    const parsedJson = await generateJSON({
      system: SYSTEM(safeLevel(level)),
      messages: [{ role: 'user', content: `${context}\n\nLearner's English attempt: "${userAnswer.trim()}"` }],
      temperature: 0.5,
      maxTokens: 700,
      check: (d) => { if (typeof d?.correct !== "boolean" && typeof d?.score !== "number") throw new Error("bad check json"); },
    });
    return Response.json(parsedJson);
  } catch (err) {
    console.error('writing-check error', err);
    return Response.json({ error: 'Не удалось проверить.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
