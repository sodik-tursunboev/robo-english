// Макс's "brain": turns the learner's real progress into what Max says.
// Pure functions + one tiny module-level context, so any Max instance
// (lobby, mission hero, chat) talks about the same facts.
import { xpFrom, playerLevel, XP_PER_LEVEL, XP_PER_SESSION } from './progress';

const SKILLS = [
  { type: 'reading', tab: 'reading', name: 'чтение', cta: 'Прокачать чтение' },
  { type: 'listening', tab: 'listening', name: 'аудирование', cta: 'Прокачать уши' },
  { type: 'speaking', tab: 'speaking', name: 'говорение', cta: 'Сказать вслух' },
  { type: 'writing', tab: 'writing', name: 'письмо', cta: 'Прокачать письмо' },
  { type: 'vocabulary', tab: 'vocab', name: 'слова', cta: 'Учить слова' },
];

let ctx = { stats: null, name: '' };
let tapIndex = 0;
let pendingAnswer = null;

export function setMaxContext(stats, name) {
  ctx = { stats, name: name || '' };
}

export function getMaxContext() { return ctx; }

export function practicedToday(stats) {
  return (stats?.week || []).some((d) => d.today && d.sessions > 0);
}

/** The skill with the fewest sessions (ties → order above). */
export function weakestSkill(stats) {
  const t = stats?.byType || {};
  return SKILLS.reduce((min, s) => ((t[s.type] || 0) < (t[min.type] || 0) ? s : min), SKILLS[0]);
}

function greeting(name) {
  const h = new Date().getHours();
  const n = name ? `, ${name}` : '';
  if (h < 5) return `Ты чего не спишь${n}? Ладно, одно слово — и спать.`;
  if (h < 12) return `Доброе утро${n}! Мозг свежий — лучшее время для новых слов.`;
  if (h < 18) return `Привет${n}! Пара миссий — и день прожит не зря.`;
  return `Добрый вечер${n}! 10 минут английского перед сном — и слова запомнятся лучше.`;
}

/**
 * The single most useful thing to do right now, for the lobby card.
 * Returns { text, tab, cta }.
 */
export function topTip(stats, name = '') {
  if (!stats || !stats.sessionCount) {
    return { text: 'Начни с Базы: алфавит и звуки. Это 5 минут, и рейтинг сразу вырастет.', tab: 'basics', cta: 'Начать с Базы' };
  }
  const h = new Date().getHours();
  if (stats.streak > 0 && !practicedToday(stats) && h >= 17) {
    return { text: `Серия ${stats.streak} дн. сгорит в полночь. Одна миссия — и она спасена.`, tab: 'games', cta: 'Спасти серию' };
  }
  const weak = weakestSkill(stats);
  const count = stats.byType?.[weak.type] || 0;
  if (count === 0) {
    return { text: `Ты ещё ни разу не пробовал ${weak.name}. Там лёгкий старт — давай проверим.`, tab: weak.tab, cta: weak.cta };
  }
  const pl = playerLevel(xpFrom(stats));
  const left = XP_PER_LEVEL - pl.into;
  if (left <= XP_PER_SESSION * 2) {
    return { text: `До уровня ${pl.level + 1} всего ${left} XP. Одна-две тренировки — и ап.`, tab: weak.tab, cta: weak.cta };
  }
  return { text: `Слабое место сейчас — ${weak.name} (${count} трен.). Подтянем — и OVR вырастет.`, tab: weak.tab, cta: weak.cta };
}

/** A short line Max says when the lobby opens. */
export function lobbyLine(stats, name = '') {
  if (!stats?.sessionCount) return greeting(name);
  if (practicedToday(stats)) return 'Норма на сегодня есть. Бонусный раунд — для легенд.';
  return greeting(name);
}

function quizLine(stats) {
  const pairs = (stats?.recentPairs || []).filter((p) => p.word && p.meaning);
  if (!pairs.length) return null;
  const p = pairs[Math.floor(Math.random() * pairs.length)];
  // Alternate direction so it isn't always the easy way round.
  if (Math.random() < 0.5) {
    pendingAnswer = `«${p.word}» — это «${p.meaning}». Помнил?`;
    return `Блиц-вопрос: что значит «${p.word}»? Тапни меня — скажу ответ.`;
  }
  pendingAnswer = `«${p.meaning}» — это «${p.word}». Ну как?`;
  return `Блиц-вопрос: как по-английски «${p.meaning}»? Тапни — проверим.`;
}

const FALLBACK = [
  '10 минут в день сильнее, чем 2 часа раз в неделю.',
  'Ошибся? Нормально. Так и учатся.',
  'Читай вслух — так прокачивается произношение.',
  'Hi! How are you today? Ответь мне в чате!',
  'Совет: слово запоминается, если сказать его в своём предложении.',
];

/** What Max says when tapped: a quiz, its answer, or a useful fact. */
export function tapLine() {
  if (pendingAnswer) {
    const a = pendingAnswer;
    pendingAnswer = null;
    return { text: a, mood: 'happy' };
  }
  const stats = ctx.stats;
  tapIndex++;
  if (tapIndex % 2 === 1) {
    const q = quizLine(stats);
    if (q) return { text: q, mood: 'thinking' };
  }
  if (stats?.sessionCount) {
    const lines = [topTip(stats, ctx.name).text, lobbyLine(stats, ctx.name)];
    if (stats.streak >= 2) lines.push(`Серия ${stats.streak} дн. Я горжусь, но виду не подам.`);
    if (stats.wordCount) lines.push(`В твоей копилке ${stats.wordCount} слов. Каждое — +5 XP.`);
    lines.push(FALLBACK[tapIndex % FALLBACK.length]);
    return { text: lines[tapIndex % lines.length], mood: 'happy' };
  }
  return { text: FALLBACK[tapIndex % FALLBACK.length], mood: 'happy' };
}

/** Touching a part of him: null every other time, so the smart lines still come. */
const TOUCH = {
  head: [['По голове — это к пятёрке.', 'love', 'giggle'], ['Осторожно, там словарь на 10 000 слов.', 'happy', 'nod']],
  face: [['Эй, это экран! Теперь отпечатки…', 'surprised', 'shake'], ['Буп. Прямо в визор.', 'wink', 'giggle']],
  ear: [['Слышу тебя отлично. Speak!', 'listening', 'hear'], ['Наушники мои. Но музыкой поделюсь.', 'happy', 'dance']],
  belly: [['Ха-ха, щекотно! Там батарейка!', 'happy', 'giggle'], ['N — значит Никита. Гордо ношу.', 'proud', 'hips']],
  arm: [['Видал бицепс? Титан.', 'proud', 'flex']],
  hand: [['Дай пять! High five!', 'star', 'highfive'], ['Fist bump — «удар кулачками». Запомни.', 'happy', 'highfive']],
  foot: [['Ай, новые кроссовки! New sneakers!', 'surprised', 'hop'], ['Танцевать? Легко.', 'star', 'dance']],
};
let touches = 0;
export function touchLine(part) {
  const set = TOUCH[part];
  touches += 1;
  if (!set || touches % 2 === 0) return null;
  const [text, mood, gesture] = set[Math.floor(touches / 2) % set.length];
  return { text, mood, gesture };
}
