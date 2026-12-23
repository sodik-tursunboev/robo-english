'use client';

import { useRef, useState } from 'react';
import {
  TextAa, BookmarkSimple, Article, Headphones, Microphone, PencilSimpleLine, ChatCircleDots,
  Fire, Lightning, ArrowRight, Smiley, GameController,
} from './ui/icons';
import { topTip, lobbyLine } from '@/lib/maxBrain';
import Max, { MaxAvatar } from './Max';
import { askMax } from '@/lib/maxBus';
import { useHero } from '@/lib/maxContext';
import { StreakCard, TrophyCard, StatsCard } from './Progress';
import { SpeakButton } from './ui/kit';
import { getDailyJoke } from '@/lib/jokes';
import { xpFrom, playerLevel, RANKS, XP_PER_LEVEL } from '@/lib/progress';

export const MISSIONS = [
  { id: 'basics', title: 'База', code: 'БАЗ', sub: 'Алфавит, звуки, первые фразы. Без этого никуда.', icon: TextAa },
  { id: 'vocab', title: 'Слова', code: 'СЛВ', sub: 'Слова — это патроны. Заряжайся.', icon: BookmarkSimple },
  { id: 'reading', title: 'Чтение', code: 'ЧТН', sub: 'Текст про то, что тебе реально интересно.', icon: Article },
  { id: 'listening', title: 'Аудирование', code: 'АУД', sub: 'Уши тоже надо качать.', icon: Headphones },
  { id: 'speaking', title: 'Говорение', code: 'ГОВ', sub: 'Скажи вслух. Макс не смеётся. Почти.', icon: Microphone },
  { id: 'writing', title: 'Письмо', code: 'ПИС', sub: 'Пиши — Макс правит ошибки без нотаций.', icon: PencilSimpleLine },
  { id: 'chat', title: 'Чат с Максом', code: 'ЧАТ', sub: 'Спроси что угодно. Даже как будет «кринж».', icon: ChatCircleDots },
  { id: 'games', title: 'Игровая', code: 'ИГР', sub: 'Блиц, Пары, Правда или ложь, Спаси Макса и ещё 2.', icon: GameController },
];

const rate = (n) => Math.min(99, 40 + n);

function attributes(stats) {
  const t = stats.byType || {};
  return [
    { code: 'СЛВ', value: rate(Math.floor(stats.wordCount / 2) + (t.vocabulary || 0) * 2) },
    { code: 'ЧТН', value: rate((t.reading || 0) * 3) },
    { code: 'АУД', value: rate((t.listening || 0) * 3) },
    { code: 'ГОВ', value: rate((t.speaking || 0) * 3) },
    { code: 'ПИС', value: rate((t.writing || 0) * 3) },
  ];
}

function statusLine(stats) {
  if (!stats.sessionCount) return 'Рейтинг 40 — это разминка. Первая тренировка всё изменит.';
  if (!stats.streak) return 'Серия сгорела. Макс делает вид, что не заметил.';
  if (stats.streak >= 7) return `${stats.streak} дней подряд. Это уже характер.`;
  return `Серия ${stats.streak} — не сливай.`;
}


function MaxTip({ hello, tip, onOpen }) {
  return (
    <section className="card p-4 sm:p-5 flex items-center gap-4 animate-rise">
      <MaxAvatar size={64} ring="bg-brand-soft" mood="happy" />
      <div className="flex-1 min-w-0 space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Макс советует</p>
        <p className="text-[13px] text-sub leading-snug">{hello}</p>
        <p className="text-[15px] font-semibold leading-snug">{tip.text}</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onOpen(tip.tab)} className="btn btn-primary btn-sm">{tip.cta} <ArrowRight size={16} weight="bold" /></button>
          <button onClick={() => askMax()} className="btn btn-soft btn-sm">Спросить его</button>
        </div>
      </div>
    </section>
  );
}

export default function DashboardTab({ stats, loading, error, onOpen, level, username = 'Никита' }) {
  const [showPunch, setShowPunch] = useState(false);
  const heroRef = useRef(null);
  useHero(heroRef);
  const joke = getDailyJoke();
  const xp = xpFrom(stats);
  const pl = playerLevel(xp);
  const rank = RANKS[level] || RANKS.A1;
  const attrs = attributes(stats);
  const ovr = Math.round(attrs.reduce((a, x) => a + x.value, 0) / attrs.length);
  const qi = joke.en.indexOf('?');
  const question = joke.en.slice(0, qi + 1);
  const punch = joke.en.slice(qi + 2);


  return (
    <div className="space-y-4 sm:space-y-5">

      {/* Player card */}
      <section ref={heroRef} className="player-card relative overflow-hidden rounded-[28px] bg-ink text-white p-5 sm:p-7">
        <div className="relative flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="text-center leading-none">
              <p className="h-display text-[44px] sm:text-[52px] text-lime tabular-nums">{loading ? '--' : ovr}</p>
              <p className="text-[10px] font-bold tracking-[0.2em] text-white/50 mt-1">OVR</p>
            </div>
            <div className="w-px h-12 bg-white/15" />
            <div className="leading-tight">
              <p className="h-display text-[20px]">{level}</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">{rank.name}</p>
            </div>
          </div>
          <span className="chip bg-white/10 text-white !h-8"><Fire size={15} weight="fill" className="text-orange" /> {loading ? '–' : stats.streak} дн.</span>
        </div>

        <h1 className="relative h-display uppercase text-[clamp(30px,9.4vw,56px)] leading-none mt-5 whitespace-nowrap">{username}</h1>
        <p className="relative text-[14px] text-white/70 mt-2 max-w-[340px]">{loading ? '…' : statusLine(stats)}</p>

        <div className="relative grid grid-cols-5 gap-1.5 mt-5 max-w-[420px]">
          {attrs.map((a) => (
            <div key={a.code} className="rounded-xl bg-white/[0.06] border border-white/10 py-2 text-center">
              <p className="h-display text-[19px] tabular-nums leading-none">{loading ? '--' : a.value}</p>
              <p className="text-[10px] font-bold tracking-[0.12em] text-white/50 mt-1">{a.code}</p>
            </div>
          ))}
        </div>

        <div className="relative mt-5 max-w-[56%] sm:max-w-[420px] min-h-[150px] sm:min-h-0 flex flex-col justify-end items-start gap-3">
          <div className="w-full space-y-1.5">
            <div className="flex justify-between text-[12px] font-semibold text-white/60">
              <span>Уровень {pl.level}</span>
              <span className="tabular-nums">{pl.into}/{XP_PER_LEVEL} XP</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-lime transition-[width] duration-700" style={{ width: `${Math.max(3, pl.progress * 100)}%` }} />
            </div>
          </div>
          <button onClick={() => onOpen(stats.sessionCount ? 'vocab' : 'basics')} className="btn btn-lime">
            {stats.sessionCount ? 'Играть дальше' : 'Первая тренировка'} <ArrowRight size={18} weight="bold" />
          </button>
        </div>

        <div className="absolute right-0 sm:right-8 bottom-[8px] sm:bottom-[10px] z-10 sm:scale-[1.8] origin-bottom-right"><Max size={130} bubbleAlign="right" /></div>
      </section>

      {!loading && !error && <MaxTip hello={lobbyLine(stats, username)} tip={topTip(stats, username)} onOpen={onOpen} />}

      {error && <div className="rounded-2xl bg-amber-soft text-[#93370D] px-4 py-3 text-[14px] font-semibold">{error}</div>}

      {/* Games promo */}
      <button onClick={() => onOpen('games')} className="group w-full rounded-[24px] bg-lime p-4 sm:p-5 flex items-center gap-4 text-left active:scale-[0.99] transition-transform">
        <span className="w-14 h-14 rounded-2xl bg-ink text-lime flex items-center justify-center shrink-0 group-hover:rotate-[-8deg] transition-transform"><GameController size={30} weight="fill" /></span>
        <span className="flex-1 min-w-0">
          <span className="block h-display text-[19px] leading-tight">Игровая</span>
          <span className="block text-[13px] font-semibold text-ink/70">6 мини-игр. Без лимитов — работают, даже когда ИИ занят.</span>
        </span>
        <ArrowRight size={22} weight="bold" />
      </button>

      {/* Training list */}
      <section className="space-y-3 pt-1">
        <div className="flex items-end justify-between">
          <h2 className="h-display text-[22px]">Тренировки</h2>
          <span className="chip bg-ink text-lime"><Lightning size={13} weight="fill" /> +20 XP каждая</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {MISSIONS.map((m, i) => {
            const a = attrs.find((x) => x.code === m.code);
            return (
              <button key={m.id} onClick={() => onOpen(m.id)} className="group card !rounded-[20px] p-3.5 sm:p-4 flex items-center gap-3.5 text-left hover:border-ink transition-colors">
                <span className="h-display text-[22px] w-9 text-center text-ink/20 group-hover:text-ink tabular-nums transition-colors">{String(i + 1).padStart(2, '0')}</span>
                <span className="w-11 h-11 rounded-[14px] bg-ink text-lime flex items-center justify-center shrink-0 group-hover:rotate-[-6deg] transition-transform"><m.icon size={22} weight="bold" /></span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="text-[16px] font-extrabold">{m.title}</span>
                    {i === 0 && !stats.sessionCount && <span className="chip bg-lime text-ink !h-5 !text-[10px] uppercase tracking-wider">старт</span>}
                  </span>
                  <span className="block text-[13px] text-sub leading-snug">{m.sub}</span>
                </span>
                {a && <span className="text-right leading-none shrink-0"><span className="block h-display text-[15px] tabular-nums">{loading ? '--' : a.value}</span><span className="text-[9px] font-bold tracking-[0.14em] text-sub">{a.code}</span></span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* Streak + trophies + stats */}
      <div className="grid md:grid-cols-2 gap-4 items-start">
        <StreakCard stats={stats} loading={loading} />
        <TrophyCard stats={stats} loading={loading} />
      </div>
      <StatsCard stats={stats} loading={loading} />

      {/* Joke of the day */}
      <section className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <p className="eyebrow flex items-center gap-1.5 !text-ink"><Smiley size={15} weight="fill" /> Шутка дня от Макса</p>
          <SpeakButton text={joke.en} small />
        </div>
        <p className="text-[17px] font-bold leading-snug">{question}</p>
        {showPunch ? (
          <div className="space-y-2 animate-rise">
            <p className="text-[17px] font-bold leading-snug bg-lime rounded-xl px-3 py-2 inline-block">{punch}</p>
            <p className="text-[14px] text-sub">{joke.ru}</p>
          </div>
        ) : (
          <button onClick={() => setShowPunch(true)} className="btn btn-primary btn-sm">Показать ответ</button>
        )}
      </section>

      {stats.recentWords.length > 0 && (
        <section className="card p-5 space-y-3">
          <h2 className="text-[16px] font-extrabold">Свежие слова</h2>
          <div className="flex flex-wrap gap-2">
            {stats.recentWords.map((w, i) => <span key={i} className="chip bg-mist text-ink !h-8 !px-3 !text-[13px]">{w}</span>)}
          </div>
        </section>
      )}
    </div>
  );
}
