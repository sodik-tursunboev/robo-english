'use client';

import { useEffect, useState } from 'react';
import { ArrowClockwise, Check, Play, Stop, Eye, EyeSlash } from './ui/icons';
import Confetti from './Confetti';
import { useMaxScreen } from '@/lib/maxContext';
import { TapHint } from './MaxCompanion';
import { describeQuiz, WHY, MissionHero, TopicBar, Loading, ErrorNote, QuizBlock, ResultCard } from './ui/kit';
import { logSession, logMistakes } from '@/lib/logSession';
import { speakEnglish, stopSpeaking } from '@/lib/speech';
import { friendlyError } from '@/lib/friendlyError';
import { XP_PER_SESSION } from '@/lib/progress';

function Equalizer({ active }) {
  const bars = [0.45, 0.8, 0.55, 1, 0.65, 0.35, 0.9, 0.5, 0.75, 0.6, 0.4, 0.85, 0.55, 0.7, 0.45, 0.95, 0.6, 0.4];
  return (
    <div className="flex items-center justify-center gap-[5px] h-16" aria-hidden="true">
      {bars.map((h, i) => (
        <span
          key={i}
          className={`w-[5px] rounded-full origin-center ${active ? 'bg-lime animate-eq' : 'bg-white/25'}`}
          style={{ height: `${h * 100}%`, animationDelay: `${(i % 6) * 0.12}s`, transform: active ? undefined : 'scaleY(0.35)' }}
        />
      ))}
    </div>
  );
}

const PLAY_LINES = [
  'Жми play. Слушай целиком, не паникуй на незнакомых словах.',
  'Первый раз — ловим общий смысл.',
  'Второй раз — ловим детали. Так делают все.',
  'Третий раз? Норм, профи тоже переслушивают.',
  'Окей, этот трек ты уже знаешь лучше автора.',
];

export default function ListeningTab({ level }) {
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [showText, setShowText] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [playCount, setPlayCount] = useState(0);
  const [topic, setTopic] = useState('');
  const [recent, setRecent] = useState([]);
  const [confetti, setConfetti] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => { stopSpeaking(); setData(null); setSubmitted(false); setAnswers({}); setError(''); }, [level]);

  const generate = async (pick) => {
    const t = typeof pick === 'string' ? pick : topic;
    stopSpeaking();
    setLoading(true); setError(''); setSubmitted(false); setAnswers({}); setShowText(false); setPlayCount(0); setVoiceNote('');
    try {
      const res = await fetch('/api/listening', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: t.trim(), avoid: recent, level }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'listening generate', res.status));
      setData(json);
      setRecent((p) => [json.title, ...p].slice(0, 4));
    } catch (err) {
      setError(err.message || 'Не удалось загрузить аудио.');
    } finally { setLoading(false); }
  };

  const play = async () => {
    if (!data) return;
    setVoiceNote('');
    setSpeaking(true);
    setPlayCount((c) => c + 1);
    const result = await speakEnglish(data.script, speed);
    if (!result.ok) setVoiceNote(result.reason || 'Озвучка недоступна.');
    setSpeaking(false);
  };

  const stop = () => { stopSpeaking(); setSpeaking(false); };

  const submit = async () => {
    stop();
    setSubmitted(true);
    const score = data.questions.filter((q, i) => answers[i] === q.answerIndex).length;
    if (score === data.questions.length) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
    logSession({ type: 'listening', score, total: data.questions.length, topic: data.title, level });
    logMistakes(data.questions.map((q, i) => ({ q, i })).filter(({ q, i }) => answers[i] !== q.answerIndex)
      .map(({ q, i }) => ({ type: 'listening', question: q.question, correct_answer: q.options[q.answerIndex], user_answer: answers[i] !== undefined ? q.options[answers[i]] : '(нет ответа)' })));
  };

  const score = data && submitted ? data.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;
  const answeredCount = data ? data.questions.filter((_, i) => answers[i] !== undefined).length : 0;
  const firstOpen = data ? Math.max(0, data.questions.findIndex((_, i) => answers[i] === undefined)) : 0;
  const answeredAll = data ? answeredCount === data.questions.length : false;

  useMaxScreen(data && !loading ? {
    title: data.title,
    text: `Задание: аудирование.${showText || submitted ? '' : ' Текст трека от него СКРЫТ: не цитируй его дословно.'}\nТекст трека «${data.title}»:\n${String(data.script).slice(0, 2200)}\n\nВопросы:\n${describeQuiz(data.questions, answers, submitted)}`,
    asks: submitted
      ? [...(score < data.questions.length ? [{ label: 'Почему я ошибся?', ask: WHY }] : []), { label: 'Что я не расслышал?', ask: 'Какие слова или связки в этом треке труднее всего услышать и как они звучат в быстрой речи?' }]
      : [{ label: 'Подсказка', ask: `Дай подсказку к вопросу ${firstOpen + 1}, но без ответа.` }, { label: 'Что слушать?', ask: 'На какие слова мне обратить внимание, когда я включу трек ещё раз? Без ответов.' }, { label: 'Как лучше слушать?', ask: 'Дай 3 коротких совета, как понимать английский на слух на моём уровне.' }],
    stuck: submitted || speaking ? null : 'Не всё расслышал? Нажми — подскажу.',
  } : null);

  return (
    <div className="space-y-4">
      <Confetti show={confetti} />
      <MissionHero n={4} code="АУД" title="Аудирование" sub="Надень наушники. Мама подождёт." />
      <div className="card p-5 space-y-4">
        <TopicBar value={topic} onChange={setTopic} onGo={generate} loading={loading} placeholder="Своя тема или пусто" />
        {!data && !loading && <p className="text-[13px] text-sub">Выбери тему или оставь пусто — Макс запишет трек сам.</p>}
        {loading && <Loading text="Макс записывает трек…" />}
        <ErrorNote>{error}</ErrorNote>
      </div>

      {data && !loading && (
        <>
          <div className="player-card rounded-[28px] bg-ink text-white p-5 sm:p-6 space-y-5 relative overflow-hidden">
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">Трек · {level}</p>
                <p className="h-display text-[18px] leading-tight mt-1">{data.title}</p>
                {data.offline && <p className="text-[12px] text-lime/80 mt-1">Трек из запасов Макса — сеть занята, но тренировка та же.</p>}
              </div>
              <span className="chip bg-white/10 text-white/80 shrink-0 tabular-nums">▶ {playCount}</span>
            </div>
            <div className="relative"><Equalizer active={speaking} /></div>
            <div className="relative flex items-center gap-3">
              {!speaking ? (
                <button onClick={play} className="w-14 h-14 rounded-full bg-lime text-ink flex items-center justify-center active:scale-95 transition-transform" aria-label="Слушать">
                  <Play size={24} weight="fill" />
                </button>
              ) : (
                <button onClick={stop} className="w-14 h-14 rounded-full bg-white text-ink flex items-center justify-center active:scale-95 transition-transform" aria-label="Стоп">
                  <Stop size={22} weight="fill" />
                </button>
              )}
              <div className="flex-1 flex gap-1 bg-white/10 rounded-full p-1">
                {[0.75, 1, 1.25].map((s) => (
                  <button key={s} onClick={() => setSpeed(s)} className={`flex-1 h-9 rounded-full text-[13px] font-bold transition-colors ${speed === s ? 'bg-white text-ink' : 'text-white/70'}`}>{s}×</button>
                ))}
              </div>
            </div>
            <p className="relative text-[13px] text-white/60 min-h-[20px]">{PLAY_LINES[Math.min(playCount, PLAY_LINES.length - 1)]}</p>
            <button onClick={() => setShowText((v) => !v)} className={`relative w-full h-11 rounded-2xl border text-[13px] font-bold flex items-center justify-center gap-2 transition-colors ${showText ? 'bg-white text-ink border-white' : 'border-white/15 text-white/80 hover:border-white/40'}`}>
              {showText ? <EyeSlash size={18} weight="bold" /> : <Eye size={18} weight="bold" />}
              {showText ? 'Спрятать текст' : 'Чит-код: показать текст'}
            </button>
            {showText && (
              <div className="relative bg-white text-ink rounded-2xl p-4 space-y-2 animate-pop">
                <p data-words="" className="text-[15px] font-semibold leading-relaxed whitespace-pre-line">{data.script}</p>
                <TapHint />
                {data.translation && <p className="text-[13px] text-sub whitespace-pre-line border-t border-line pt-2">{data.translation}</p>}
              </div>
            )}
            {voiceNote && <p className="relative text-[13px] text-amber">{voiceNote}</p>}
          </div>

          <QuizBlock questions={data.questions} answers={answers} setAnswers={setAnswers} submitted={submitted} />

          {!submitted ? (
            <button onClick={submit} disabled={!answeredAll} className="btn btn-primary w-full">
              <Check size={18} weight="bold" /> {answeredAll ? 'Проверить' : `Ответь на все · ${answeredCount}/${data.questions.length}`}
            </button>
          ) : (
            <ResultCard score={score} total={data.questions.length} xp={XP_PER_SESSION} askWhy />
          )}

          <button onClick={generate} className="btn btn-outline w-full"><ArrowClockwise size={18} weight="bold" /> Следующий трек</button>
        </>
      )}
    </div>
  );
}
