// Shared text generation, built to stay up on free tiers.
//
// Free quotas are counted PER MODEL, so instead of one model per provider we
// rotate through several: when one answers 429 (limit) or 5xx it is put on a
// short cooldown and the next model takes the request. Model names change
// often, so the list is discovered from each provider's /models endpoint
// (cached), with a static fallback list if discovery fails.
//
// Providers, in order (each only if its key is set):
//   GEMINI_API_KEY      Google AI Studio (free tier)
//   GROQ_API_KEY        Groq (free tier)
//   CEREBRAS_API_KEY    Cerebras (free tier)      — optional
//   OPENROUTER_API_KEY  OpenRouter ":free" models — optional
// Override the model order with GEMINI_MODELS / GROQ_MODELS / CEREBRAS_MODELS /
// OPENROUTER_MODELS (comma-separated).

const CALL_TIMEOUT_MS = 20000;
const TOTAL_BUDGET_MS = 50000;
const DISCOVERY_TTL_MS = 6 * 60 * 60 * 1000;

const cooldown = new Map(); // "provider:model" -> timestamp until which we skip it
const discovered = new Map(); // provider -> { at, models }

const STATIC = {
  gemini: ['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-flash-latest'],
  groq: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'],
  cerebras: ['gpt-oss-120b', 'llama-3.3-70b', 'qwen-3-32b', 'llama3.1-8b'],
  openrouter: ['openai/gpt-oss-120b:free', 'meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-3-27b-it:free'],
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, options = {}, timeout = CALL_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('timeout');
    throw err;
  } finally {
    clearTimeout(t);
  }
}

/* ---------------- model discovery ---------------- */

function envList(name) {
  const v = process.env[name];
  return v ? v.split(',').map((s) => s.trim()).filter(Boolean) : null;
}

function rankGemini(names) {
  const score = (n) => {
    let s = 0;
    if (/lite/.test(n)) s += 40; // biggest free quotas
    if (/preview|exp/.test(n)) s -= 30; // tighter limits
    const v = parseFloat((n.match(/gemini-(\d+(\.\d+)?)/) || [])[1] || '0');
    s += v * 5; // prefer newer
    if (/latest/.test(n)) s -= 5;
    return s;
  };
  return [...names].sort((a, b) => score(b) - score(a));
}

async function discoverGemini(key) {
  const { res, data } = await fetchJson('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } }, 8000);
  if (!res.ok) throw new Error('discovery failed');
  const names = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /^gemini-.*flash/.test(n) && !/(image|tts|audio|live|thinking|embedding|vision|computer)/.test(n));
  return rankGemini(names).slice(0, 5);
}

const OPENAI_STYLE = {
  groq: { base: 'https://api.groq.com/openai/v1', key: 'GROQ_API_KEY' },
  cerebras: { base: 'https://api.cerebras.ai/v1', key: 'CEREBRAS_API_KEY' },
  openrouter: { base: 'https://openrouter.ai/api/v1', key: 'OPENROUTER_API_KEY' },
};

const CHAT_PREF = [/gpt-oss-120b/, /llama-3\.3-70b/, /llama-4/, /qwen-?3/, /gpt-oss-20b/, /gemma/, /llama-?3\.1-8b/];
const NOT_CHAT = /(whisper|tts|guard|embed|vision|audio|playai|orpheus|compound|moderation|image)/;

async function discoverOpenAIStyle(provider, key) {
  const { base } = OPENAI_STYLE[provider];
  const headers = provider === 'openrouter' ? {} : { Authorization: `Bearer ${key}` };
  const { res, data } = await fetchJson(`${base}/models`, { headers }, 8000);
  if (!res.ok) throw new Error('discovery failed');
  let ids = (data.data || []).map((m) => m.id).filter((id) => !NOT_CHAT.test(id));
  if (provider === 'openrouter') ids = ids.filter((id) => id.endsWith(':free'));
  const rank = (id) => {
    const i = CHAT_PREF.findIndex((re) => re.test(id));
    return i === -1 ? CHAT_PREF.length : i;
  };
  return ids.sort((a, b) => rank(a) - rank(b)).filter((id) => rank(id) < CHAT_PREF.length).slice(0, 5);
}

async function modelsFor(provider, key) {
  const override = envList(`${provider.toUpperCase()}_MODELS`);
  if (override) return override;
  const hit = discovered.get(provider);
  if (hit && Date.now() - hit.at < DISCOVERY_TTL_MS) return hit.models;
  let models = [];
  try {
    models = provider === 'gemini' ? await discoverGemini(key) : await discoverOpenAIStyle(provider, key);
  } catch {
    models = [];
  }
  if (!models.length) models = STATIC[provider];
  discovered.set(provider, { at: Date.now(), models });
  return models;
}

/* ---------------- provider calls ---------------- */

function cleanText(text) {
  return String(text || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

async function callGemini({ key, model, system, messages, temperature, maxTokens }) {
  const generationConfig = { temperature, maxOutputTokens: maxTokens };
  // 2.5 Flash "thinks" by default and spends the token budget on it.
  if (/2\.5-flash(?!-lite)/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  else if (!/lite/.test(model)) generationConfig.maxOutputTokens = maxTokens + 1024;

  const { res, data } = await fetchJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        systemInstruction: { parts: [{ text: system }] },
        generationConfig,
      }),
    }
  );
  if (!res.ok) throw Object.assign(new Error(`${res.status}: ${data?.error?.message || 'request failed'}`), { status: res.status });
  const c = data?.candidates?.[0];
  const text = cleanText((c?.content?.parts || []).map((p) => p.text || '').join(''));
  if (!text) throw Object.assign(new Error(`empty (finishReason: ${c?.finishReason || 'unknown'})`), { status: 502 });
  return text;
}

async function callOpenAIStyle(provider, { key, model, system, messages, temperature, maxTokens }) {
  const body = {
    model,
    messages: [{ role: 'system', content: system }, ...messages],
    temperature,
    max_tokens: maxTokens,
  };
  // GPT-OSS emits reasoning text by default, which eats the budget and breaks JSON.
  if (/gpt-oss/.test(model)) {
    body.reasoning_effort = 'low';
    if (provider === 'groq') body.include_reasoning = false;
  }
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
  if (provider === 'openrouter') headers['X-Title'] = 'English trainer';
  const { res, data } = await fetchJson(`${OPENAI_STYLE[provider].base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw Object.assign(new Error(`${res.status}: ${data?.error?.message || 'request failed'}`), { status: res.status });
  const text = cleanText(data.choices?.[0]?.message?.content);
  if (!text) throw Object.assign(new Error('empty response'), { status: 502 });
  return text;
}

/* ---------------- orchestration ---------------- */

function coolFor(err) {
  const s = err.status;
  if (s === 429) {
    const m = /retry in ([\d.]+)s/i.exec(err.message);
    return Math.min(10 * 60 * 1000, m ? Number(m[1]) * 1000 + 1000 : 60 * 1000);
  }
  if (s === 404 || (s === 400 && /model|not found|not supported|decommission/i.test(err.message))) return 60 * 60 * 1000;
  if (s >= 500 || err.message === 'timeout') return 20 * 1000;
  return 0;
}

const PROVIDERS = [
  { id: 'gemini', env: 'GEMINI_API_KEY', call: callGemini },
  { id: 'groq', env: 'GROQ_API_KEY', call: (a) => callOpenAIStyle('groq', a) },
  { id: 'cerebras', env: 'CEREBRAS_API_KEY', call: (a) => callOpenAIStyle('cerebras', a) },
  { id: 'openrouter', env: 'OPENROUTER_API_KEY', call: (a) => callOpenAIStyle('openrouter', a) },
];

/**
 * Returns text from the first model that answers. `validate(text)` may throw
 * (e.g. broken JSON) — then the next model is tried. Throws only when every
 * configured model failed; err.attempts lists why.
 */
export async function generateText({ system, messages, temperature = 0.8, maxTokens = 800, validate }) {
  const started = Date.now();
  const attempts = [];
  const active = PROVIDERS.filter((p) => process.env[p.env]);
  if (!active.length) {
    const err = new Error('AI service not configured.');
    err.attempts = PROVIDERS.map((p) => `${p.env}: not set`);
    throw err;
  }

  // Two passes: the second one ignores cooldowns, in case everything was cooling.
  for (let pass = 0; pass < 2; pass++) {
    for (const p of active) {
      const key = process.env[p.env];
      const models = await modelsFor(p.id, key);
      for (const model of models) {
        if (Date.now() - started > TOTAL_BUDGET_MS) break;
        const tag = `${p.id}:${model}`;
        if (pass === 0 && (cooldown.get(tag) || 0) > Date.now()) continue;
        try {
          const text = await p.call({ key, model, system, messages, temperature, maxTokens });
          if (validate) validate(text);
          cooldown.delete(tag);
          return text;
        } catch (err) {
          attempts.push(`${tag} → ${err.message}`.slice(0, 220));
          const ms = coolFor(err);
          if (ms) cooldown.set(tag, Date.now() + ms);
          if (err.status === 401 || err.status === 403) break; // bad key: skip this provider's other models
        }
      }
    }
    if (pass === 0 && attempts.length) await sleep(600);
  }

  console.error('all AI models failed', attempts);
  const finalErr = new Error('All AI models failed.');
  finalErr.attempts = attempts;
  throw finalErr;
}

/** generateText + JSON.parse, trying the next model if the JSON is broken. */
export async function generateJSON(opts) {
  let parsed;
  await generateText({
    ...opts,
    validate: (text) => {
      parsed = JSON.parse(stripJsonFences(text));
      if (opts.check) opts.check(parsed);
    },
  });
  return parsed;
}

/** Extracts the real JSON object/array even if the model wrapped it in
 *  fences or added stray prose around it. */
export function stripJsonFences(text) {
  let cleaned = text.replace(/```json|```/g, '').trim();
  const fb = cleaned.indexOf('{');
  const fbr = cleaned.indexOf('[');
  let start = -1;
  if (fb === -1) start = fbr;
  else if (fbr === -1) start = fb;
  else start = Math.min(fb, fbr);
  if (start === -1) return cleaned;
  const closer = cleaned[start] === '{' ? '}' : ']';
  const end = cleaned.lastIndexOf(closer);
  if (end === -1 || end < start) return cleaned;
  return cleaned.slice(start, end + 1);
}
