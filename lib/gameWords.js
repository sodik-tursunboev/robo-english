// Word pool for the mini-games. Fully offline: games never call the AI, so
// they always work and cost nothing.
import { SEED_TOPICS } from './seedVocab';

const EXTRA = {
  A2: [
    ['coach', 'тренер'], ['team', 'команда'], ['winner', 'победитель'], ['score', 'счёт'], ['ticket', 'билет'],
    ['phone', 'телефон'], ['screen', 'экран'], ['message', 'сообщение'], ['friend', 'друг'], ['weekend', 'выходные'],
    ['homework', 'домашка'], ['lesson', 'урок'], ['teacher', 'учитель'], ['holiday', 'каникулы'], ['music', 'музыка'],
    ['bike', 'велосипед'], ['money', 'деньги'], ['hungry', 'голодный'], ['funny', 'смешной'], ['angry', 'злой'],
    ['tired', 'уставший'], ['fast', 'быстрый'], ['strong', 'сильный'], ['easy', 'лёгкий'], ['hard', 'трудный'],
    ['buy', 'покупать'], ['win', 'выигрывать'], ['lose', 'проигрывать'], ['run', 'бегать'], ['jump', 'прыгать'],
    ['kitchen', 'кухня'], ['bedroom', 'спальня'], ['window', 'окно'], ['street', 'улица'], ['city', 'город'],
    ['river', 'река'], ['mountain', 'гора'], ['island', 'остров'], ['weather', 'погода'], ['snow', 'снег'],
    ['rain', 'дождь'], ['summer', 'лето'], ['winter', 'зима'], ['jacket', 'куртка'], ['shoes', 'обувь'],
    ['clever', 'умный'], ['quiet', 'тихий'], ['loud', 'громкий'], ['dangerous', 'опасный'], ['expensive', 'дорогой'],
    ['cheap', 'дешёвый'], ['early', 'рано'], ['late', 'поздно'], ['always', 'всегда'], ['never', 'никогда'],
    ['travel', 'путешествовать'], ['forget', 'забывать'], ['answer', 'отвечать'], ['carry', 'нести'], ['catch', 'ловить'],
  ],
  B1: [
    ['champion', 'чемпион'], ['tournament', 'турнир'], ['skill', 'навык'], ['practice', 'тренировка'], ['challenge', 'вызов'],
    ['download', 'скачивать'], ['update', 'обновление'], ['password', 'пароль'], ['account', 'аккаунт'], ['battery', 'батарея'],
    ['planet', 'планета'], ['journey', 'путешествие'], ['adventure', 'приключение'], ['secret', 'секрет'], ['mistake', 'ошибка'],
    ['brave', 'смелый'], ['lucky', 'везучий'], ['famous', 'знаменитый'], ['honest', 'честный'], ['awesome', 'потрясающий'],
    ['improve', 'улучшать'], ['explain', 'объяснять'], ['remember', 'помнить'], ['decide', 'решать'], ['believe', 'верить'],
    ['goal', 'цель'], ['effort', 'усилие'], ['habit', 'привычка'], ['advice', 'совет'], ['reason', 'причина'],
    ['result', 'результат'], ['chance', 'шанс'], ['danger', 'опасность'], ['freedom', 'свобода'], ['success', 'успех'],
    ['equipment', 'снаряжение'], ['stadium', 'стадион'], ['referee', 'судья'], ['penalty', 'пенальти'], ['league', 'лига'],
    ['patient', 'терпеливый'], ['polite', 'вежливый'], ['serious', 'серьёзный'], ['proud', 'гордый'], ['nervous', 'нервный'],
    ['generous', 'щедрый'], ['lazy', 'ленивый'], ['ordinary', 'обычный'], ['narrow', 'узкий'], ['empty', 'пустой'],
    ['borrow', 'одолжить'], ['compare', 'сравнивать'], ['discover', 'открывать'], ['prepare', 'готовить'], ['protect', 'защищать'],
    ['invite', 'приглашать'], ['complain', 'жаловаться'], ['suggest', 'предлагать'], ['avoid', 'избегать'], ['repair', 'чинить'],
  ],
  B2: [
    ['achievement', 'достижение'], ['confident', 'уверенный'], ['opponent', 'соперник'], ['strategy', 'стратегия'], ['victory', 'победа'],
    ['experience', 'опыт'], ['knowledge', 'знания'], ['opinion', 'мнение'], ['research', 'исследование'], ['future', 'будущее'],
    ['curious', 'любопытный'], ['reliable', 'надёжный'], ['ambitious', 'амбициозный'], ['exhausted', 'измотанный'], ['genius', 'гений'],
    ['achieve', 'достигать'], ['persuade', 'убеждать'], ['recognise', 'узнавать'], ['succeed', 'добиться успеха'], ['predict', 'предсказывать'],
    ['environment', 'окружающая среда'], ['pollution', 'загрязнение'], ['evidence', 'доказательство'], ['influence', 'влияние'], ['society', 'общество'],
    ['responsibility', 'ответственность'], ['advantage', 'преимущество'], ['disadvantage', 'недостаток'], ['solution', 'решение'], ['consequence', 'последствие'],
    ['competition', 'соревнование'], ['audience', 'зрители'], ['performance', 'выступление'], ['technology', 'технология'], ['invention', 'изобретение'],
    ['obvious', 'очевидный'], ['essential', 'необходимый'], ['accurate', 'точный'], ['efficient', 'эффективный'], ['independent', 'независимый'],
    ['determined', 'решительный'], ['disappointed', 'разочарованный'], ['embarrassed', 'смущённый'], ['impressive', 'впечатляющий'], ['outstanding', 'выдающийся'],
    ['afford', 'позволить себе'], ['convince', 'убеждать в чём-то'], ['estimate', 'оценивать'], ['overcome', 'преодолевать'], ['require', 'требовать'],
    ['contribute', 'вносить вклад'], ['investigate', 'расследовать'], ['emphasise', 'подчёркивать'], ['negotiate', 'вести переговоры'], ['postpone', 'откладывать'],
  ],
};

const ORDER = ['A1', 'A2', 'B1', 'B2'];

const bare = (en) => en.replace(/^(a|an|the|to)\s+/i, '').trim();

function rawWords(lv) {
  const seed = SEED_TOPICS.filter((t) => t.level === lv).flatMap((t) => t.items.map((i) => ({ en: bare(i.en), ru: i.ru })));
  const extra = (EXTRA[lv] || []).map(([en, ru]) => ({ en, ru }));
  return [...seed, ...extra].map((w) => ({ ...w, level: lv }));
}

function dedupe(list) {
  const seen = new Set();
  return list.filter((w) => {
    const k = w.en.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Words for the learner's level: the whole current level, the whole level
 * below (review), and only a small sample of older levels. So switching to
 * B2 really means B2 words, not mostly A1 ones.
 */
export function wordPool(level = 'A1') {
  const li = Math.max(0, ORDER.indexOf(level));
  const current = rawWords(ORDER[li]);
  const below = li > 0 ? rawWords(ORDER[li - 1]) : [];
  const older = ORDER.slice(0, Math.max(0, li - 1)).flatMap(rawWords);
  // Stable sample of older words so the pool doesn't reshuffle every render.
  const sample = older.filter((_, i) => i % 4 === 0);
  return dedupe([...current, ...below, ...sample]);
}

/** Single words that only use letters — for spelling games. */
export function spellingPool(level, min = 3, max = 10) {
  // Higher levels have longer words: let them in, or B2 spelling is A1 again.
  const cap = max + ({ B1: 2, B2: 4 }[level] || 0);
  return wordPool(level).filter((w) => /^[a-z]+$/i.test(w.en) && w.en.length >= min && w.en.length <= cap);
}

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
