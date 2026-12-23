// Progress facts and trophies, computed from the practice log.
// Pure functions: the same input always gives the same trophies, and
// trophies depend on records (best streak, totals), so once earned they
// never disappear when a streak breaks.

const DAY = 86400000;
const CORE = ['reading', 'listening', 'speaking', 'writing', 'vocabulary'];
export const GAME_IDS = ['blitz', 'scramble', 'savemax', 'dictation', 'pairs', 'truefalse'];

const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

/** Whole calendar days between two dates, DST-safe. */
function dayDiff(a, b) {
  return Math.round((startOfDay(a) - startOfDay(b)) / DAY);
}

export function summarize(sessions = [], now = new Date()) {
  const days = [...new Set(sessions.map((s) => dayKey(s.created_at)))];
  const dayDates = [...new Map(sessions.map((s) => [dayKey(s.created_at), startOfDay(s.created_at)])).values()].sort((a, b) => b - a);

  // Current streak: today or yesterday must be active.
  let streak = 0;
  if (dayDates.length && dayDiff(now, dayDates[0]) <= 1) {
    streak = 1;
    for (let i = 1; i < dayDates.length && dayDiff(dayDates[i - 1], dayDates[i]) === 1; i++) streak++;
  }
  // Best streak ever.
  let best = dayDates.length ? 1 : 0;
  let run = 1;
  for (let i = 1; i < dayDates.length; i++) {
    run = dayDiff(dayDates[i - 1], dayDates[i]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }

  const byType = {};
  let perfect = 0, night = 0, early = 0, games = 0;
  const gameKinds = new Set();
  const weekendDays = new Set();
  for (const s of sessions) {
    byType[s.type] = (byType[s.type] || 0) + 1;
    if (s.total > 0 && s.score === s.total) perfect++;
    const d = new Date(s.created_at);
    const h = d.getHours();
    if (h >= 22 || h < 4) night++;
    if (h >= 5 && h < 8) early++;
    if (d.getDay() === 0 || d.getDay() === 6) weekendDays.add(dayKey(d));
    if (s.type === 'game') { games++; if (s.topic) gameKinds.add(s.topic); }
  }

  // Last 35 days, oldest first, for the calendar.
  const counts = {};
  for (const s of sessions) { const k = dayKey(s.created_at); counts[k] = (counts[k] || 0) + 1; }
  const calendar = [];
  for (let i = 34; i >= 0; i--) {
    const d = startOfDay(now); d.setDate(d.getDate() - i);
    calendar.push({ date: d, count: counts[dayKey(d)] || 0, today: i === 0 });
  }

  const fav = Object.entries(byType).filter(([t]) => t !== 'probe').sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  return {
    streak,
    bestStreak: Math.max(best, streak),
    activeDays: days.length,
    byType,
    perfect,
    night,
    early,
    games,
    gameKinds: gameKinds.size,
    weekendDays: weekendDays.size,
    skillsTried: CORE.filter((t) => byType[t]).length,
    calendar,
    favourite: fav,
  };
}

/** Flame look for a streak length. */
export function streakTier(n) {
  if (n >= 30) return { name: 'Легендарный огонь', color: '#F5B700', bg: 'bg-[#FFF4CC]', ring: 'ring-[#F5B700]' };
  if (n >= 14) return { name: 'Фиолетовый огонь', color: '#8B5CF6', bg: 'bg-[#F1EBFF]', ring: 'ring-[#8B5CF6]' };
  if (n >= 7) return { name: 'Синий огонь', color: '#2B59FF', bg: 'bg-brand-soft', ring: 'ring-brand' };
  if (n >= 3) return { name: 'Горячая серия', color: '#FF6B1A', bg: 'bg-[#FFEDE1]', ring: 'ring-[#FF6B1A]' };
  if (n >= 1) return { name: 'Искра', color: '#FF9A3D', bg: 'bg-[#FFF3E8]', ring: 'ring-[#FF9A3D]' };
  return { name: 'Огонь погас', color: '#B9BCC6', bg: 'bg-mist', ring: 'ring-line' };
}

export const STREAK_STEPS = [3, 7, 14, 30, 60, 100, 365];

export function nextStreakGoal(n) {
  return STREAK_STEPS.find((s) => s > n) || null;
}

/*
 * Trophy families. Each step is one trophy; `value` is the stat it reads.
 * tier: 1 bronze, 2 silver, 3 gold, 4 legend.
 */
const FAMILIES = [
  { id: 'streak', icon: 'Fire', value: (f) => f.bestStreak, steps: [
    [3, 'Не сломался', '3 дня подряд'], [7, 'Машина', '7 дней подряд'], [14, 'Железная воля', '14 дней подряд'], [30, 'Месяц огня', '30 дней подряд'], [100, 'Бессмертный', '100 дней подряд']] },
  { id: 'words', icon: 'BookmarkSimple', value: (f) => f.wordCount, steps: [
    [10, 'Словарик', '10 слов'], [30, 'Ходячий словарь', '30 слов'], [100, 'Сотня', '100 слов'], [250, 'Профессор', '250 слов']] },
  { id: 'sessions', icon: 'Star', value: (f) => f.sessionCount, steps: [
    [10, 'Тренер доволен', '10 тренировок'], [25, 'Легенда района', '25 тренировок'], [50, 'Полтинник', '50 тренировок'], [100, 'Сотка', '100 тренировок'], [250, 'Киборг', '250 тренировок']] },
  { id: 'days', icon: 'CalendarCheck', value: (f) => f.activeDays, steps: [
    [7, 'Неделя с английским', '7 разных дней'], [30, 'Месяц с английским', '30 разных дней'], [100, '100 дней', '100 разных дней']] },
  { id: 'games', icon: 'GameController', value: (f) => f.games, steps: [
    [5, 'Геймер', '5 игр'], [25, 'Игроман', '25 игр'], [100, 'Киберспортсмен', '100 игр']] },
  { id: 'allgames', icon: 'Diamond', value: (f) => f.gameKinds, steps: [[6, 'Коллекционер', 'Сыграй во все 6 игр']] },
  { id: 'skills', icon: 'Sparkle', value: (f) => f.skillsTried, steps: [[5, 'Универсал', 'Все 5 навыков: чтение, аудио, речь, письмо, слова']] },
  { id: 'perfect', icon: 'Target', value: (f) => f.perfect, steps: [
    [1, 'Снайпер', '1 тест без ошибок'], [10, 'Перфекционист', '10 тестов без ошибок']] },
  { id: 'night', icon: 'Moon', value: (f) => f.night, steps: [[1, 'Ночная сова', 'Тренировка после 22:00']] },
  { id: 'early', icon: 'SunHorizon', value: (f) => f.early, steps: [[1, 'Ранняя пташка', 'Тренировка до 8 утра']] },
  { id: 'weekend', icon: 'Trophy', value: (f) => f.weekendDays, steps: [[5, 'Без выходных', '5 выходных дней с английским']] },
];

/** All trophies with earned flag and progress. */
export function trophies(facts) {
  const out = [];
  for (const fam of FAMILIES) {
    const v = fam.value(facts) || 0;
    fam.steps.forEach(([goal, label, hint], i) => {
      out.push({
        id: `${fam.id}${goal}`,
        family: fam.id,
        icon: fam.icon,
        label,
        hint,
        goal,
        value: Math.min(v, goal),
        earned: v >= goal,
        tier: fam.steps.length === 1 ? 3 : Math.min(4, i + 1),
      });
    });
  }
  return out;
}

/** The closest not-yet-earned trophy (highest % done). */
export function nextTrophy(list) {
  return list.filter((t) => !t.earned).sort((a, b) => b.value / b.goal - a.value / a.goal)[0] || null;
}
