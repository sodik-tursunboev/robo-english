import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM = (level) => `You create short English reading lessons for Nikita, a school-age Russian-speaking learner at ${level} level.
${guideFor(level)}
Length: A1 60-90 words, A2 90-130, B1 130-180, B2 180-240.

Respond with ONLY a raw JSON object (no markdown fences):
{
  "title": "short title in English, with Russian translation in parentheses",
  "passage": "the English reading text, formatted with Russian translations as described above",
  "questions": [
    {"question": "a comprehension question written in Russian", "options": ["four short answer options in Russian"], "answerIndex": 0}
  ]
}
Always exactly 4 questions, each with exactly 4 options and one correct answerIndex (0-3).`;

export async function POST(req) {
  try {
    const denied = await guard(req, 'ai');
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const topic = (body?.topic || '').trim() || 'жизнь подростка (школа, спорт, игры, друзья, технологии, путешествия)';
    const avoid = Array.isArray(body?.avoid) ? body.avoid.filter(Boolean) : [];
    const avoidText = avoid.length ? ` Do NOT reuse or closely resemble these recent titles: ${avoid.join(' | ')}.` : '';

    const parsedJson = await generateJSON({
      system: SYSTEM(level),
      messages: [{ role: 'user', content: `Topic: ${topic}.${avoidText} (random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 1600,
      check: (d) => { if (!d?.passage || !Array.isArray(d.questions) || !d.questions.length || d.questions.some((q) => !Array.isArray(q?.options) || q.options.length < 2 || !Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex >= q.options.length)) throw new Error("bad reading json"); },
    });
    return Response.json(parsedJson);
  } catch (err) {
    console.error('reading route error', err);
    return Response.json({ error: 'Не удалось создать текст.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
