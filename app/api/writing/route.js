import { guard } from '@/lib/serverAuth';
import { generateJSON } from '@/lib/aiProvider';
import { guideFor, safeLevel } from '@/lib/levelGuide';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const SYSTEM_TRANSLATE = (level) => `You write ONE English practice sentence for a Russian-speaking learner at level ${level}, for a TRANSLATION exercise. The learner is a school-age learner: prefer sentences about school, sport, games, friends, family, travel, tech.
${guideFor(level)}
Respond with ONLY a raw JSON object: {"en": "the English sentence", "ru": "accurate Russian translation", "hint": "one short grammar or vocabulary note in Russian"}`;

const SYSTEM_COMPOSE = (level) => `You give a Russian-speaking English learner at level ${level} ONE short writing prompt, asking him to compose his own original English sentence or short paragraph. The learner is a school-age learner: pick themes he'd enjoy (sport, games, school, friends, films, travel). Address him with masculine Russian forms.
${guideFor(level)}
Respond with ONLY a raw JSON object: {"promptRu": "instructions in Russian describing what to write in English", "mustInclude": ["1-2 English words/phrases to use"], "hint": "one short helpful note in Russian"}`;

export async function POST(req) {
  try {
    const denied = await guard(req, 'ai');
    if (denied) return denied;
    const body = await req.json().catch(() => ({}));
    const level = safeLevel(body?.level);
    const mode = body?.mode === 'compose' ? 'compose' : 'translate';
    const system = mode === 'compose' ? SYSTEM_COMPOSE(level) : SYSTEM_TRANSLATE(level);

    const parsedJson = await generateJSON({
      system,
      messages: [{ role: 'user', content: `Generate one, level ${level}. (random seed: ${Math.random()})` }],
      temperature: 1,
      maxTokens: 500,
      check: (d) => { if (mode === "compose" ? !d?.promptRu : !(d?.en && d?.ru)) throw new Error("bad writing json"); if (mode === "compose" && !Array.isArray(d.mustInclude)) d.mustInclude = []; },
    });
    const parsed = parsedJson;
    return Response.json({ ...parsed, mode, level });
  } catch (err) {
    console.error('writing route error', err);
    return Response.json({ error: 'Не удалось создать задание.', details: process.env.NODE_ENV === 'production' ? undefined : err.attempts || [err.message] }, { status: 500 });
  }
}
