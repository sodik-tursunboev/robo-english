// Things Макс does himself, instantly and without AI: open a screen, change
// the level, translate, pronounce, dance, tell a joke.
import { LEVELS } from './level';

const TABS = [
  ['games', /игр|game/], ['basics', /баз|алфавит|букв/], ['vocab', /слова|словар|карточк|vocab/],
  ['reading', /чтени|читать|reading/], ['listening', /аудир|слушать|listening/],
  ['speaking', /говорени|говорить|speaking/], ['writing', /письм|писать|writing/],
  ['chat', /чат|chat/], ['lobby', /главн|домой|лобби|home/],
];
const MOVES = [
  ['dance', 'star', /танц|станцу|dance/], ['spin', 'happy', /покрутись|крутани|spin/],
  ['hop', 'happy', /прыг|jump/], ['flex', 'proud', /мышц|бицепс|силач|flex/],
  ['highfive', 'star', /дай пять|high ?five/], ['wave', 'happy', /помаши|wave/],
  ['clap', 'happy', /похлопай|clap/],
];
const strip = (s) => s.replace(/^[\s«"'“]+|[\s»"'”?!.]+$/g, '');

/** → { type, … } or null when it's a real question for the AI. */
export function parseCommand(input) {
  const raw = String(input || '').trim();
  const s = raw.toLowerCase().replace(/ё/g, 'е').replace(/^макс[,!\s]+/, '');
  if (!s || s.length > 160) return null;

  if (/^(открой|покажи|перейди|включи|запусти|пойдем|пошли|давай|хочу|го|open)(\s|$)/.test(s) && s.split(/\s+/).length <= 5) {
    const tab = TABS.find(([, re]) => re.test(s));
    if (tab) return { type: 'open', tab: tab[0] };
  }
  const lvl = s.match(/уровень\s+(?:на\s+)?([abав])\s?([12])/);
  if (lvl) {
    const id = `${{ а: 'A', a: 'A', в: 'B', b: 'B' }[lvl[1]]}${lvl[2]}`;
    if (LEVELS.some((l) => l.id === id)) return { type: 'level', level: id };
  }
  if (s.split(/\s+/).length <= 4) {
    const mv = MOVES.find(([, , re]) => re.test(s));
    if (mv) return { type: 'move', gesture: mv[0], mood: mv[1] };
    if (/шутк|анекдот|прикол|joke/.test(s)) return { type: 'joke' };
  }
  const own = raw.replace(/^макс[,!\s]+/i, '');
  const tr = own.match(/^(?:переведи(?:\s+слово)?|что значит|что означает|translate|как (?:будет|сказать|переводится)(?: по-английски)?)\s+(.+?)(?:\s+(?:по-английски|на английск\S+|по-русски|на русск\S+))?[?!.]*$/i);
  if (tr && !/^(это|этот|эту|текст|вопрос|предложение)/i.test(tr[1])) return { type: 'translate', text: strip(tr[1]) };
  const say = own.match(/^(?:скажи|произнеси|прочитай|say)\s+([a-z][a-z0-9 ,.'’!?-]*)$/i);
  if (say) return { type: 'say', text: strip(say[1]) };
  return null;
}
