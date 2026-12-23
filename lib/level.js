'use client';

export const LEVELS = [
  { id: 'A1', label: 'A1', ru: 'Начальный' },
  { id: 'A2', label: 'A2', ru: 'Базовый' },
  { id: 'B1', label: 'B1', ru: 'Средний' },
  { id: 'B2', label: 'B2', ru: 'Выше среднего' },
];

const STORAGE_KEY = 'roboEnglishLevel';

export function getStoredLevel() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    // A stale or hand-edited value would crash lookups like RANKS[level].
    return LEVELS.some((l) => l.id === v) ? v : 'A1';
  } catch {
    return 'A1';
  }
}

export function setStoredLevel(level) {
  try {
    localStorage.setItem(STORAGE_KEY, level);
  } catch {
    // storage unavailable — level just won't persist across visits
  }
}

export function levelLabel(id) {
  return LEVELS.find((l) => l.id === id)?.ru || 'Начальный';
}
