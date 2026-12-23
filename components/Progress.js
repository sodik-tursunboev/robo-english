'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Fire, Medal, BookmarkSimple, Star, CalendarCheck, GameController, Diamond, Sparkle, Target, Moon, SunHorizon, Trophy, ChartBar, CaretDown,
} from './ui/icons';
import Confetti from './Confetti';
import { streakTier, nextStreakGoal, trophies, nextTrophy } from '@/lib/achievements';
import { maxReact } from '@/lib/maxBus';

const ICONS = { Fire, BookmarkSimple, Star, CalendarCheck, GameController, Diamond, Sparkle, Target, Moon, SunHorizon, Trophy };
const TIER = {
  1: { bg: 'bg-[#F6E7DA]', fg: 'text-[#9A5B2B]', name: 'Бронза' },
  2: { bg: 'bg-[#E9ECF2]', fg: 'text-[#5B6577]', name: 'Серебро' },
  3: { bg: 'bg-lime', fg: 'text-ink', name: 'Золото' },
  4: { bg: 'bg-[#EADFFF]', fg: 'text-[#6D3FE0]', name: 'Легенда' },
};
const SKILL_RU = { reading: 'Чтение', listening: 'Аудирование', speaking: 'Говорение', writing: 'Письмо', vocabulary: 'Слова', game: 'Игры', basics: 'База', chat: 'Чат' };
const SEEN_KEY = 'robo_trophies_seen';

function Bar({ value, goal, className = 'bg-ink' }) {
  return (
    <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
      <div className={`h-full rounded-full ${className}`} style={{ width: `${Math.max(4, Math.min(100, (value / goal) * 100))}%` }} />
    </div>
  );
}

/* ---------- Streak ---------- */
export function StreakCard({ stats, loading }) {
  const tier = streakTier(stats.streak);
  const goal = nextStreakGoal(stats.streak);
  const max = Math.max(1, ...stats.calendar.map((d) => d.count));
  const today = stats.calendar[stats.calendar.length - 1];
  return (
    <section className="card p-5 space-y-4">
      <div className="flex items-center gap-4">
        <span className={`w-16 h-16 rounded-[20px] flex items-center justify-center shrink-0 ring-2 ${tier.bg} ${tier.ring}`}>
          <Fire size={38} weight="fill" style={{ color: tier.color }} className={stats.streak ? 'animate-[pulse_2.4s_ease-in-out_infinite]' : ''} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="h-display text-[30px] leading-none tabular-nums">{loading ? '–' : stats.streak} <span className="text-[16px]">дн.</span></p>
          <p className="text-[13px] font-bold mt-1" style={{ color: stats.streak ? tier.color : undefined }}>{tier.name}</p>
        </div>
        <div className="text-right leading-tight">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sub">Рекорд</p>
          <p className="h-display text-[20px] tabular-nums">{loading ? '–' : stats.bestStreak}</p>
        </div>
      </div>

      {goal && !loading && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-semibold text-sub">
            <span>Следующий огонь: {goal} дней</span>
            <span className="tabular-nums">ещё {goal - stats.streak}</span>
          </div>
          <Bar value={stats.streak} goal={goal} className="bg-[linear-gradient(90deg,#FF9A3D,#FF6B1A)]" />
        </div>
      )}

      {/* 5 weeks, oldest first; darker = more sessions that day */}
      {!loading && (
        <div className="grid grid-cols-7 gap-1.5" aria-label="Календарь тренировок за 5 недель">
          {stats.calendar.map((d, i) => {
            const k = d.count ? Math.ceil((d.count / max) * 3) : 0;
            const shade = ['bg-mist', 'bg-[#FFD9BF]', 'bg-[#FF9A3D]', 'bg-[#FF6B1A]'][k];
            return (
              <div
                key={i}
                title={`${d.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}: ${d.count} трен.`}
                className={`aspect-square rounded-[8px] ${shade} ${d.today ? 'ring-2 ring-ink ring-offset-1' : ''}`}
              />
            );
          })}
        </div>
      )}
      <p className="text-[13px] text-sub">
        {today?.count ? 'Сегодня отметился. Огонь не погаснет.' : stats.streak ? 'Сегодня ещё пусто — тренировка до полуночи сохранит серию.' : 'Одна тренировка — и огонь загорится снова.'}
      </p>
    </section>
  );
}

/* ---------- Trophies ---------- */
export function TrophyCard({ stats, loading }) {
  const [all, setAll] = useState(false);
  const [fresh, setFresh] = useState(null);
  const list = trophies(stats);
  const earned = list.filter((t) => t.earned);
  const next = nextTrophy(list);

  // Celebrate trophies earned since the last visit (silently remember the
  // ones that existed before this feature, so there's no flood on day one).
  useEffect(() => {
    if (loading) return;
    try {
      const raw = localStorage.getItem(SEEN_KEY);
      const ids = earned.map((t) => t.id);
      if (raw) {
        const seen = new Set(JSON.parse(raw));
        const neu = earned.filter((t) => !seen.has(t.id));
        if (neu.length) {
          setFresh({ ...neu[neu.length - 1], more: neu.length - 1 });
          maxReact({ mood: 'happy', arm: 'cheer', ms: 2400 });
        }
      }
      localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
    } catch { /* storage blocked */ }
  }, [loading, earned.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Earned first (best tier first), then the closest locked ones.
  const sorted = [...earned.sort((a, b) => b.tier - a.tier), ...list.filter((t) => !t.earned).sort((a, b) => b.value / b.goal - a.value / a.goal)];
  const shown = all ? sorted : sorted.slice(0, 9);

  return (
    <section className="card p-5 space-y-4">
      <Confetti show={!!fresh} />
      {fresh && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-ink/50 backdrop-blur-sm p-4" onClick={() => setFresh(null)}>
          <div className="w-full max-w-sm card p-7 text-center space-y-3 animate-pop" onClick={(e) => e.stopPropagation()}>
            {(() => { const I = ICONS[fresh.icon] || Trophy; const t = TIER[fresh.tier]; return <div className={`mx-auto w-20 h-20 rounded-[24px] flex items-center justify-center ${t.bg} ${t.fg}`}><I size={42} weight="fill" /></div>; })()}
            <p className="eyebrow">Новый трофей · {TIER[fresh.tier].name}</p>
            <h2 className="h-display text-[26px] leading-tight">{fresh.label}</h2>
            <p className="text-[15px] text-sub">{fresh.hint}. Макс уже вешает его на стену.</p>
            {fresh.more > 0 && <p className="chip bg-lime text-ink mx-auto">+ ещё {fresh.more} — смотри в «Трофеях»</p>}
            <button onClick={() => setFresh(null)} className="btn btn-primary w-full">Забрать</button>
          </div>
        </div>,
        document.body,
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-extrabold flex items-center gap-2"><Medal size={20} weight="bold" /> Трофеи</h2>
        <span className="chip bg-ink text-lime !h-7 tabular-nums">{earned.length}/{list.length}</span>
      </div>

      {next && !loading && (
        <div className="rounded-2xl bg-mist p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px]"><span className="font-bold text-sub">Следующий:</span> <span className="font-extrabold">{next.label}</span></p>
            <span className="text-[12px] font-bold tabular-nums text-sub">{next.value}/{next.goal}</span>
          </div>
          <Bar value={next.value} goal={next.goal} className="bg-brand" />
          <p className="text-[12px] text-sub">{next.hint}</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {shown.map((t) => {
          const I = ICONS[t.icon] || Trophy;
          const tier = TIER[t.tier];
          return (
            <div key={t.id} className={`rounded-2xl p-2.5 text-center flex flex-col items-center ${t.earned ? 'bg-ink text-white' : 'bg-mist'}`} title={t.hint}>
              <span className={`w-10 h-10 rounded-full flex items-center justify-center ${t.earned ? `${tier.bg} ${tier.fg}` : 'bg-white text-ink/20'}`}>
                <I size={20} weight="fill" />
              </span>
              <p className={`text-[11px] font-bold mt-1.5 leading-tight ${t.earned ? '' : 'text-ink/50'}`}>{t.label}</p>
              {t.earned
                ? <p className="text-[10px] mt-0.5 leading-tight text-white/50">{tier.name}</p>
                : <div className="w-full mt-1.5 space-y-1"><Bar value={t.value} goal={t.goal} className="bg-ink/40" /><p className="text-[10px] text-sub tabular-nums">{t.value}/{t.goal}</p></div>}
            </div>
          );
        })}
      </div>
      {sorted.length > 9 && (
        <button onClick={() => setAll((v) => !v)} className="w-full btn btn-outline btn-sm">
          {all ? 'Свернуть' : `Все трофеи (${sorted.length})`} <CaretDown size={14} weight="bold" className={all ? 'rotate-180' : ''} />
        </button>
      )}
    </section>
  );
}

/* ---------- Stats ---------- */
export function StatsCard({ stats, loading }) {
  const tiles = [
    ['Тренировок', stats.sessionCount],
    ['Дней с английским', stats.activeDays],
    ['Рекорд серии', `${stats.bestStreak} дн.`],
    ['Слов в копилке', stats.wordCount],
    ['Игр сыграно', stats.games],
    ['Тестов без ошибок', stats.perfect],
  ];
  return (
    <section className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-extrabold flex items-center gap-2"><ChartBar size={20} weight="bold" /> Статистика</h2>
        {stats.favourite && !loading && <span className="chip bg-mist text-ink !h-7">Любимое: {SKILL_RU[stats.favourite] || stats.favourite}</span>}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {tiles.map(([label, v]) => (
          <div key={label} className="rounded-2xl bg-mist px-3.5 py-3">
            <p className="h-display text-[22px] leading-none tabular-nums">{loading ? '–' : v}</p>
            <p className="text-[12px] font-semibold text-sub mt-1.5">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
