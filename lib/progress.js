// Game layer on top of the practice log: XP, player level and ranks.

export const XP_PER_SESSION = 20;
export const XP_PER_WORD = 5;
export const XP_PER_LEVEL = 200;

export const RANKS = {
  A1: { name: 'Rookie', ru: 'Начальный', tone: 'good' },
  A2: { name: 'Explorer', ru: 'Базовый', tone: 'cyan' },
  B1: { name: 'Pro', ru: 'Средний', tone: 'orange' },
  B2: { name: 'Legend', ru: 'Выше среднего', tone: 'violet' },
};

export function xpFrom({ sessionCount = 0, wordCount = 0 }) {
  return sessionCount * XP_PER_SESSION + wordCount * XP_PER_WORD;
}

export function playerLevel(xp) {
  return {
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    into: xp % XP_PER_LEVEL,
    progress: (xp % XP_PER_LEVEL) / XP_PER_LEVEL,
  };
}
