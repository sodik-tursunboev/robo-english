import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM = (level) => `You are a warm, encouraging English teacher giving feedback to Nikita, a school-age Russian-speaking learner at ${level} level, based on a speech-to-text transcript of the learner's spoken English.
The transcript may contain small speech-recognition errors — be forgiving of obvious transcription glitches and focus on the learner's actual language use.
Write ALL feedback in Russian, using masculine forms when addressing him. No emojis.

Respond with ONLY a raw JSON object:
{
  "corrected": "a natural, correct English version of what the learner was trying to say",
  "strengths": "1-2 sentences in Russian on what went well",
  "improvements": "1-2 sentences in Russian on the single most useful thing to fix",
  "encouragement": "one short encouraging sentence in Russian, coach-style, no emojis, masculine forms (ты молодец, ты справился)"
}`;

export async function POST(req) {
  try {
    const denied = await guard(req, 'ai');
    if (denied) return denied;
    const { topic, transcript, level } = await req.json();
    if (!transcript || transcript.trim().length < 3) {
      return Response.json({ error: 'Речь не распознана. Попробуй ещё раз.' }, { status: 400 });
    }

    const parsedJson = await generateJSON({
      system: SYSTEM(safeLevel(level)),
      messages: [{ role: 'user', content: `Тема: ${topic}\n\nОтвет ученика: ${transcript}` }],
      temperature: 0.5,
      maxTokens: 700,
      check: (d) => { if (typeof d?.corrected !== "string") throw new Error("bad feedback json"); },
    });
    return Response.json(parsedJson);
  } catch (err) {
    console.error('speaking-feedback error', err);
    return Response.json({ error: 'Не удалось проверить ответ.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
