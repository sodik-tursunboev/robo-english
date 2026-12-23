'use client';

import { SpeakerHigh, MagnifyingGlass, Check, X, Lightning } from './icons';
import { speakEnglish } from '@/lib/speech';
import { useEffect, useRef, useState } from 'react';
import { useHero } from '@/lib/maxContext';
import Max, { MaxAvatar } from '../Max';
import { maxReact, maxCalm } from '@/lib/maxBus';

// Full class strings (not built dynamically) so Tailwind keeps them.
export const TONES = {
  brand: { soft: 'bg-brand-soft', fg: 'text-brand', solid: 'bg-brand' },
  good: { soft: 'bg-good-soft', fg: 'text-good', solid: 'bg-good' },
  bad: { soft: 'bg-bad-soft', fg: 'text-bad', solid: 'bg-bad' },
  amber: { soft: 'bg-amber-soft', fg: 'text-amber', solid: 'bg-amber' },
  violet: { soft: 'bg-violet-soft', fg: 'text-violet', solid: 'bg-violet' },
  cyan: { soft: 'bg-cyan-soft', fg: 'text-cyan', solid: 'bg-cyan' },
  orange: { soft: 'bg-orange-soft', fg: 'text-orange', solid: 'bg-orange' },
  lime: { soft: 'bg-lime-soft', fg: 'text-ink', solid: 'bg-lime' },
};

export function IconChip({ icon: Icon, tone = 'brand', size = 'md' }) {
  const t = TONES[tone];
  const box = size === 'lg' ? 'w-14 h-14 rounded-2xl' : size === 'sm' ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-[14px]';
  const ico = size === 'lg' ? 28 : size === 'sm' ? 18 : 22;
  return (
    <span className={`inline-flex items-center justify-center shrink-0 bg-ink text-lime ${box}`} data-tone={t ? tone : undefined}>
      <Icon size={ico} weight="bold" />
    </span>
  );
}

export function ModeTitle({ icon, title, sub, tone = 'brand' }) {
  return (
    <div className="flex items-center gap-3.5">
      <IconChip icon={icon} tone={tone} size="lg" />
      <div className="min-w-0">
        <h2 className="h-display text-[22px] leading-tight">{title}</h2>
        {sub && <p className="text-[14px] text-sub mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

/** Dark banner that opens every mission screen (same look as the lobby player card). */
export function MissionHero({ n, code, title, sub, children }) {
  // The live Max lives here on every mission screen: big, full body, and
  // reacting to everything the tab does via lib/maxBus.
  const ref = useRef(null);
  useHero(ref);
  return (
    <section ref={ref} className="player-card relative rounded-[28px] bg-ink text-white p-5 sm:p-6 min-h-[176px] sm:min-h-[212px]">
      <div className="relative flex items-center gap-3 pr-[112px] sm:pr-[170px]">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">Миссия {String(n).padStart(2, '0')}</p>
        {code && <span className="chip bg-white/10 text-white/80 !h-6 tracking-[0.12em]">{code}</span>}
      </div>
      <h2 className="relative h-display uppercase text-[clamp(26px,8vw,40px)] leading-none mt-2.5 pr-[112px] sm:pr-[170px]">{title}</h2>
      {sub && <p className="relative text-[14px] text-white/70 mt-2 max-w-[460px] pr-[112px] sm:pr-[170px]">{sub}</p>}
      {children && <div className="relative mt-4 pr-[112px] sm:pr-[170px]">{children}</div>}
      <div className="absolute right-1 sm:right-4 bottom-0 z-30 sm:scale-[1.3] origin-bottom-right">
        <Max size={124} bubbleAlign="under" />
      </div>
    </section>
  );
}

export function SpeakButton({ text, small = false, className = '' }) {
  return (
    <button
      type="button"
      aria-label="Прослушать"
      onClick={(e) => { e.stopPropagation(); speakEnglish(text); maxReact({ mood: 'talking', ms: 1600 }); }}
      className={`inline-flex items-center justify-center rounded-full bg-brand-soft text-brand hover:bg-brand hover:text-white transition-colors shrink-0 ${small ? 'w-8 h-8' : 'w-11 h-11'} ${className}`}
    >
      <SpeakerHigh size={small ? 16 : 20} weight="fill" />
    </button>
  );
}

export const TEEN_TOPICS = ['Football', 'Gaming', 'Space', 'Cars', 'Movies', 'School', 'Music', 'Travel', 'Food', 'Superheroes', 'Animals', 'Tech'];

export function TopicBar({ value, onChange, onGo, loading, placeholder }) {
  return (
    <div className="space-y-3">
    <div className="relative">
      <MagnifyingGlass size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onGo()}
        placeholder={placeholder}
        className="input pl-11 pr-28"
      />
      <button onClick={onGo} disabled={loading} className="btn btn-primary btn-sm absolute right-1.5 top-1/2 -translate-y-1/2">
        Создать
      </button>
    </div>
      <div className="flex gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible scrollbar-none -mx-1 px-1 pb-0.5">
        {TEEN_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            disabled={loading}
            onClick={() => { onChange(t); onGo(t); }}
            className={`chip !h-8 !px-3 border transition-colors ${value === t ? 'bg-ink text-lime border-ink' : 'bg-white text-ink border-line hover:border-ink'}`}
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Skeleton lines instead of a spinner. */
const LOADING_LINES = [
  'Макс заряжает мозги…',
  'Ищу слова под диваном…',
  'Прогреваю процессор…',
  'Спрашиваю у англичан…',
  'Собираю текст по кусочкам…',
  'Секунду, Макс думает. Это громко.',
];

export function Loading({ text, lines = 3 }) {
  const [line] = useState(() => text || LOADING_LINES[Math.floor(Math.random() * LOADING_LINES.length)]);
  useEffect(() => {
    maxReact({ mood: 'thinking', ms: 0 });
    return () => maxCalm();
  }, []);
  const bar = 'h-3.5 rounded-full bg-[linear-gradient(90deg,#EEF0F4_0%,#E2E5EC_50%,#EEF0F4_100%)] bg-[length:200%_100%] animate-shimmer';
  return (
    <div className="space-y-3 py-1" aria-live="polite">
      <div className="flex items-center gap-2.5">
        <MaxAvatar size={40} mood="thinking" />
        <p className="text-[13px] font-semibold text-sub">{line}</p>
      </div>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={bar} style={{ width: `${[92, 78, 60, 84][i % 4]}%` }} />
      ))}
    </div>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return <div className="rounded-2xl bg-bad-soft text-bad px-4 py-3 text-[14px] font-semibold">{children}</div>;
}

export function StepBar({ current, total }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-mist overflow-hidden">
        <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${(current / total) * 100}%` }} />
      </div>
      <span className="text-[13px] font-bold text-sub tabular-nums">{current} / {total}</span>
    </div>
  );
}

/** Multiple-choice questions shared by Reading and Listening. */
export function QuizBlock({ questions, answers, setAnswers, submitted }) {
  return (
    <div className="space-y-3">
      {questions.map((q, i) => (
        <div key={i} className="card p-4 sm:p-5 space-y-3">
          <div className="flex gap-3">
            <span className="h-display text-[12px] bg-ink text-lime rounded-lg h-6 px-2 flex items-center shrink-0 tabular-nums">{i + 1}/{questions.length}</span>
            <p data-words="" className="font-bold text-[16px] leading-snug">{q.question}</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {q.options.map((opt, oi) => {
              const sel = answers[i] === oi;
              const ok = submitted && oi === q.answerIndex;
              const wrong = submitted && sel && oi !== q.answerIndex;
              const look = ok
                ? 'border-good bg-good-soft'
                : wrong
                  ? 'border-bad bg-bad-soft line-through decoration-bad/60'
                  : sel
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white hover:border-ink';
              return (
                <button
                  key={oi}
                  disabled={submitted}
                  onClick={() => { setAnswers((p) => ({ ...p, [i]: oi })); maxReact({ mood: 'idle', gesture: 'nod', ms: 700 }); }}
                  className={`flex items-center gap-3 text-left text-[14px] font-semibold rounded-2xl px-3.5 py-3 border-[1.5px] transition-colors ${look}`}
                >
                  <span className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${sel && !submitted ? 'bg-lime text-ink' : ok ? 'bg-good text-white' : wrong ? 'bg-bad text-white' : 'bg-mist text-sub'}`}>{'ABCD'[oi]}</span>
                  <span className="flex-1">{opt}</span>
                  {ok && <Check size={18} weight="bold" className="text-good" />}
                  {wrong && <X size={18} weight="bold" className="text-bad" />}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export const WHY = 'Объясни мои ошибки: почему мой ответ неправильный и где в тексте правильный.';

/** What Макс sees of a quiz. Correct answers are included only once checked. */
export function describeQuiz(questions, answers, submitted) {
  return questions.map((q, i) => {
    const mine = answers[i] !== undefined ? q.options[answers[i]] : 'нет ответа';
    return `${i + 1}. ${q.question} Варианты: ${q.options.join(' / ')}. Его ответ: ${mine}.${submitted ? ` Правильно: ${q.options[q.answerIndex]}.` : ''}`;
  }).join('\n') + (submitted ? '\nОтветы проверены.' : '\nОтветы ЕЩЁ НЕ проверены.');
}

export function verdict(score, total) {
  const pct = total ? score / total : 0;
  if (pct === 1) return { title: 'Ты машина', text: 'Ноль ошибок, Никита. Макс в шоке и немного завидует.', tone: 'good' };
  if (pct >= 0.75) return { title: 'Красава', text: 'Почти идеально. Ещё чуть-чуть — и легенда.', tone: 'brand' };
  if (pct >= 0.5) return { title: 'Норм, но можешь лучше', text: 'Половина есть. Реванш — и будет топ.', tone: 'amber' };
  return { title: 'Ну, бывает', text: 'Даже Роналду мажет. Разбери ошибки и в реванш.', tone: 'orange' };
}

/** Circular score ring. */
export function ScoreRing({ score, total, size = 72, tone = 'brand', dark = false }) {
  const pct = total ? score / total : 0;
  const r = 30, c = 2 * Math.PI * r;
  const color = dark ? '#D4FF3A' : ({ good: '#12B76A', brand: '#0B0D12', amber: '#F79009', orange: '#FF6A13' }[tone] || '#0B0D12');
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke={dark ? 'rgba(255,255,255,0.12)' : '#ECEBE5'} strokeWidth="7" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center h-display text-[17px] ${dark ? 'text-white' : ''}`}>{score}/{total}</span>
    </div>
  );
}

export function ResultCard({ score, total, xp, askWhy = false }) {
  const v = verdict(score, total);
  useEffect(() => {
    const good = total ? score / total >= 0.6 : false;
    maxReact(good
      ? { mood: 'happy', arm: 'cheer', text: `${score} из ${total}! Красава, так держать.`, ms: 3200 }
      : { mood: 'sad', text: `${score} из ${total}. Ничего, разберём ошибки и ещё раз.`, ms: 3200 });
    // Then he offers to go through the mistakes.
    if (!askWhy || score === total) return undefined;
    const t = setTimeout(() => maxReact({ mood: 'idle', arm: 'point', text: 'Объяснить ошибки? Нажми.', ask: WHY, ms: 7000 }), 3600);
    return () => clearTimeout(t);
  }, [score, total, askWhy]);
  return (
    <div className="player-card rounded-[24px] bg-ink text-white p-4 sm:p-5 flex items-center gap-4 animate-pop">
      <ScoreRing score={score} total={total} dark />
      <div className="flex-1 min-w-0">
        <p className="h-display text-[20px] leading-tight">{v.title}</p>
        <p className="text-[14px] text-white/70 font-medium mt-0.5">{v.text}</p>
        {xp ? <span className="chip bg-lime text-ink mt-2"><Lightning size={13} weight="fill" /> +{xp} XP</span> : null}
      </div>
    </div>
  );
}

export function XpChip({ xp }) {
  return <span className="chip bg-ink text-lime"><Lightning size={13} weight="fill" /> +{xp} XP</span>;
}
