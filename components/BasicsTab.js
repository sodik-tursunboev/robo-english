'use client';

import { useEffect, useState } from 'react';
import { SpeakerHigh, Lightbulb, Check, Play, ArrowClockwise } from './ui/icons';
import { MissionHero, SpeakButton } from './ui/kit';
import Confetti from './Confetti';
import { speakEnglish } from '@/lib/speech';
import { maxReact } from '@/lib/maxBus';
import { ALPHABET, SPECIAL_LETTERS, SOUND_RULES, FIRST_PHRASES, ARTICLE_RULE } from '@/lib/basics';

const SECTIONS = [
  { id: 'alphabet', label: 'Алфавит' },
  { id: 'game', label: 'Угадай букву' },
  { id: 'special', label: 'Трудные звуки' },
  { id: 'sounds', label: 'Сочетания' },
  { id: 'phrases', label: 'Фразы' },
  { id: 'articles', label: 'Артикли' },
];

const HEARD_KEY = 'robo_letters_heard';
const BEST_KEY = 'robo_letter_game_best';
const first = (s) => s.split('—')[0].trim();
const big = (l) => l.letter.split(' ')[0];

function SectionHead({ title, sub }) {
  return (
    <div className="px-1">
      <h3 className="h-display text-[18px]">{title}</h3>
      <p className="text-[14px] text-sub mt-0.5">{sub}</p>
    </div>
  );
}

function newRound() {
  const pool = [...ALPHABET].sort(() => Math.random() - 0.5).slice(0, 4);
  return { options: pool, answer: pool[Math.floor(Math.random() * 4)] };
}

function LetterGame() {
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    setRound(newRound());
    setBest(Number(localStorage.getItem(BEST_KEY) || 0));
  }, []);

  if (!round) return null;

  const play = () => speakEnglish(big(round.answer));

  const pick = (l) => {
    if (picked) return;
    setPicked(l);
    const hit = l.letter === round.answer.letter;
    if (hit) {
      const next = streak + 1;
      setStreak(next);
      if (next > best) { setBest(next); localStorage.setItem(BEST_KEY, String(next)); }
      maxReact(next % 5 === 0
        ? { mood: 'happy', arm: 'cheer', text: `${next} подряд! Уши у тебя что надо.`, ms: 2200 }
        : { mood: 'happy', ms: 800 });
    } else {
      setStreak(0);
      maxReact({ mood: 'sad', text: `Это была ${big(round.answer)}. Серия с нуля.`, ms: 2200 });
    }
    setTimeout(() => {
      const r = newRound();
      setRound(r); setPicked(null);
      speakEnglish(big(r.answer));
    }, 1100);
  };

  return (
    <div className="space-y-3">
      <SectionHead title="Угадай букву" sub="Макс говорит букву — ты жмёшь правильную. Без подсказок, только уши." />
      <div className="card p-5 space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={play} className="w-16 h-16 rounded-2xl bg-ink text-lime flex items-center justify-center active:scale-95 transition-transform" aria-label="Послушать букву">
            <Play size={28} weight="fill" />
          </button>
          <div className="flex-1">
            <p className="text-[15px] font-extrabold">Жми и слушай</p>
            <p className="text-[13px] text-sub">Можно сколько угодно раз. Никто не считает. Почти.</p>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {round.options.map((l) => {
            const isAnswer = l.letter === round.answer.letter;
            const look = !picked
              ? 'bg-white border-line hover:border-ink'
              : isAnswer
                ? 'bg-good-soft border-good'
                : picked.letter === l.letter
                  ? 'bg-bad-soft border-bad'
                  : 'bg-white border-line opacity-50';
            return (
              <button key={l.letter} onClick={() => pick(l)} className={`h-20 rounded-2xl border-[1.5px] h-display text-[32px] transition-colors ${look}`}>
                {big(l)}
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[13px] font-bold">
          <span className="chip bg-ink text-lime !h-8 !px-3">Серия: {streak}</span>
          <span className="text-sub">Рекорд: {best}</span>
        </div>
      </div>
    </div>
  );
}

export default function BasicsTab() {
  const [section, setSection] = useState('alphabet');
  const [heard, setHeard] = useState([]);
  const [confetti, setConfetti] = useState(false);

  useEffect(() => {
    try { setHeard(JSON.parse(localStorage.getItem(HEARD_KEY) || '[]')); } catch { /* ignore */ }
  }, []);

  const hear = (l) => {
    speakEnglish(big(l));
    maxReact({ mood: 'talking', ms: 900 });
    if (heard.includes(l.letter)) return;
    const next = [...heard, l.letter];
    setHeard(next);
    try { localStorage.setItem(HEARD_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    if (next.length === ALPHABET.length) {
      setConfetti(true); setTimeout(() => setConfetti(false), 2500);
      maxReact({ mood: 'happy', arm: 'cheer', text: 'Все 26 букв! Алфавит закрыт. Теперь — «Угадай букву».', ms: 3500 });
    }
  };

  const pct = Math.round((heard.length / ALPHABET.length) * 100);

  return (
    <div className="space-y-4">
      <Confetti show={confetti} />
      <MissionHero n={1} code="БАЗ" title="База" sub="Фундамент. Скучно? Зато без него дом падает.">
        <div className="max-w-[360px] space-y-1.5">
          <div className="flex justify-between text-[12px] font-semibold text-white/60">
            <span>Буквы услышаны</span>
            <span className="tabular-nums">{heard.length}/{ALPHABET.length}</span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-lime transition-[width] duration-500" style={{ width: `${Math.max(3, pct)}%` }} />
          </div>
        </div>
      </MissionHero>

      <div className="flex gap-2 overflow-x-auto scrollbar-none -mx-1 px-1">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className={`shrink-0 h-10 px-4 rounded-full text-[13px] font-bold border transition-colors ${section === s.id ? 'bg-ink text-lime border-ink' : 'bg-white text-ink border-line hover:border-ink'}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === 'alphabet' && (
        <div className="space-y-3">
          <SectionHead title="Алфавит · 26 букв" sub="Жми на букву — услышишь её. Каждая новая закрашивается." />
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {ALPHABET.map((l) => {
              const done = heard.includes(l.letter);
              return (
                <button key={l.letter} onClick={() => hear(l)} className={`group relative rounded-[18px] border p-3 text-left transition-colors ${done ? 'bg-ink text-white border-ink' : 'bg-white border-line hover:border-ink'}`}>
                  <span className="flex items-start justify-between">
                    <span className="h-display text-[26px] leading-none">{l.letter}</span>
                    {done
                      ? <span className="w-5 h-5 rounded-full bg-lime text-ink flex items-center justify-center"><Check size={12} weight="bold" /></span>
                      : <SpeakerHigh size={15} weight="fill" className="text-ink/20 group-hover:text-ink transition-colors" />}
                  </span>
                  <span className={`block text-[13px] font-bold mt-2 ${done ? 'text-lime' : 'text-ink'}`}>[{l.name}]</span>
                  <span className={`block text-[11px] leading-snug mt-0.5 ${done ? 'text-white/60' : 'text-sub'}`}>{l.note}</span>
                </button>
              );
            })}
          </div>
          {heard.length > 0 && (
            <button onClick={() => { setHeard([]); localStorage.removeItem(HEARD_KEY); }} className="btn btn-soft btn-sm"><ArrowClockwise size={15} weight="bold" /> Пройти заново</button>
          )}
        </div>
      )}

      {section === 'game' && <LetterGame />}

      {section === 'special' && (
        <div className="space-y-3">
          <SectionHead title="Звуки, которых нет в русском" sub="Тут спотыкаются все. Ты — не будешь. Слушай и повторяй." />
          <div className="grid sm:grid-cols-2 gap-2.5">
            {SPECIAL_LETTERS.map((l) => (
              <div key={l.letter} className="card !rounded-[20px] p-4 flex gap-3.5">
                <span className="w-14 h-14 rounded-2xl bg-ink text-lime h-display text-[20px] flex items-center justify-center shrink-0">{l.letter}</span>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="chip bg-mist text-ink font-mono">/{l.name}/</span>
                    <SpeakButton text={first(l.example)} small className="ml-auto" />
                  </div>
                  <p className="text-[14px] text-sub">{l.note}</p>
                  <p className="text-[14px] font-bold">{l.example}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'sounds' && (
        <div className="space-y-3">
          <SectionHead title="Сочетания букв" sub="Выучи эти правила — и прочитаешь почти любое слово. Читерство, но легальное." />
          <div className="card divide-y divide-line overflow-hidden">
            {SOUND_RULES.map((r) => (
              <div key={r.combo} className="flex items-center gap-3 px-4 py-3">
                <span className="h-display text-[15px] min-w-[72px] text-center bg-ink text-lime rounded-xl py-1.5 px-2">{r.combo}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold">читается как {r.sound}</p>
                  <p className="text-[13px] text-sub">{r.example} · [{r.exampleRu}]</p>
                </div>
                <SpeakButton text={first(r.example)} small />
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'phrases' && (
        <div className="space-y-3">
          <SectionHead title="Первые фразы" sub="Набор для старта: поздороваться, представиться и не растеряться." />
          <div className="grid sm:grid-cols-2 gap-2">
            {FIRST_PHRASES.map((p) => (
              <div key={p.en} className="card !rounded-[20px] flex items-center gap-3 px-4 py-3">
                <SpeakButton text={p.en} small />
                <div className="flex-1 min-w-0">
                  <p data-words="" className="text-[16px] font-extrabold leading-tight">{p.en}</p>
                  <p className="text-[13px] text-sub">{p.ru} · [{p.phonetic}]</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'articles' && (
        <div className="space-y-3">
          <div className="card p-5">
            <h3 className="h-display text-[18px]">{ARTICLE_RULE.title}</h3>
            <p className="text-[14px] text-sub leading-relaxed mt-1">{ARTICLE_RULE.body}</p>
          </div>
          <div className="card divide-y divide-line overflow-hidden">
            {ARTICLE_RULE.items.map((i, idx) => (
              <div key={idx} className="flex items-center gap-3 px-4 py-3">
                <span className="h-display text-[20px] w-14 h-12 shrink-0 bg-ink text-lime rounded-xl flex items-center justify-center">{i.article}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold">{i.gender}</p>
                  <p className="text-[13px] text-sub">{i.example}</p>
                </div>
                <SpeakButton text={first(i.example)} small />
              </div>
            ))}
          </div>
          <p className="flex gap-2.5 rounded-[20px] bg-ink text-white px-4 py-3.5 text-[14px] font-medium">
            <Lightbulb size={20} weight="fill" className="text-lime shrink-0" />
            <span>Лайфхак: учи слово сразу с артиклем — не «table», а «<b className="text-lime">a</b> table». Мозг сам запомнит.</span>
          </p>
        </div>
      )}
    </div>
  );
}
