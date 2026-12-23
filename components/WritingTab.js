'use client';

import { useEffect, useState } from 'react';
import { PencilSimpleLine, Translate, ArrowClockwise, Check, CircleNotch, Lightbulb } from './ui/icons';
import { MaxAvatar } from './Max';
import { maxReact } from '@/lib/maxBus';
import Confetti from './Confetti';
import { MissionHero, Loading, ErrorNote, SpeakButton, ScoreRing } from './ui/kit';
import { useMaxScreen } from '@/lib/maxContext';
import { logSession } from '@/lib/logSession';
import { friendlyError } from '@/lib/friendlyError';
import { XP_PER_SESSION } from '@/lib/progress';

const MODES = [
  { id: 'translate', title: 'Перевод', sub: 'Русский → английский', icon: Translate, tone: 'brand' },
  { id: 'compose', title: 'Своё письмо', sub: 'Пиши сам по заданию', icon: PencilSimpleLine, tone: 'violet' },
];

function writingVerdict(score, correct) {
  if (score === null || score === undefined) return correct ? { title: 'Верно!', text: 'Чисто сработано.' } : { title: 'Почти', text: 'Смотри правку ниже.' };
  if (score >= 90) return { title: 'Чисто', text: 'Как пенальти в девятку.' };
  if (score >= 70) return { title: 'Почти идеально', text: 'Пара мелочей — и будет топ.' };
  if (score >= 40) return { title: 'Смысл понятен', text: 'Но грамматика тихо плачет. Смотри правку.' };
  return { title: 'Макс завис', text: 'Давай ещё раз — разберём по шагам.' };
}

export default function WritingTab({ level }) {
  const [mode, setMode] = useState('translate');
  const [item, setItem] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [confetti, setConfetti] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => { setItem(null); setFeedback(null); setAnswer(''); setError(''); }, [level]);

  const generate = async (nextMode = mode) => {
    setLoading(true); setError(''); setFeedback(null); setAnswer(''); setShowHint(false);
    try {
      const res = await fetch('/api/writing', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: nextMode, level }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'writing generate', res.status));
      setItem(json);
    } catch (err) {
      setError(err.message || 'Не удалось создать задание.');
    } finally { setLoading(false); }
  };

  const check = async () => {
    if (!answer.trim() || !item) return;
    setChecking(true); setError('');
    try {
      const res = await fetch('/api/writing-check', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: item.mode,
          targetEn: item.en,
          targetRu: item.ru || item.promptRu,
          mustInclude: item.mustInclude,
          userAnswer: answer,
          level,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'writing check', res.status));
      setFeedback(json);
      maxReact(json.correct ? { mood: 'happy', arm: 'cheer', text: 'Верно! Ты красавчик.', ms: 2800 } : { mood: 'sad', text: 'Почти! Посмотри правку.', ms: 2800 });
      if (json.correct) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
      await logSession({ type: 'writing', score: json.score ?? null, total: 100, level });
    } catch (err) {
      setError(err.message || 'Не удалось проверить.');
    } finally { setChecking(false); }
  };

  const switchMode = (m) => { setMode(m); setItem(null); setFeedback(null); setAnswer(''); };
  const score = typeof feedback?.score === 'number' ? Math.max(0, Math.min(100, feedback.score)) : null;

  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const v = writingVerdict(score, feedback?.correct);

  useMaxScreen(item && !loading ? {
    title: (item.ru || item.promptRu || 'Письмо').slice(0, 70),
    text: [
      item.mode === 'translate' ? `Задание: перевести на английский: «${item.ru}».` : `Задание: написать по-английски: ${item.promptRu}. Обязательные слова: ${(item.mustInclude || []).join(', ')}.`,
      `Его текст сейчас: «${answer.slice(0, 1200) || 'пусто'}».`,
      feedback ? `Ответ проверен. Правильный вариант: ${feedback.correctedEn || 'тот же'}. Комментарий: ${feedback.feedbackRu}` : 'Ответ ЕЩЁ НЕ проверен: не пиши готовый перевод целиком.',
    ].join('\n'),
    asks: feedback
      ? [{ label: 'Объясни правки', ask: 'Объясни по пунктам, что я написал не так и какое правило запомнить.' }, { label: 'Скажи иначе', ask: 'Покажи ещё два естественных способа сказать это по-английски.' }]
      : [{ label: 'С чего начать?', ask: 'Подскажи, с чего начать: первые 2-3 слова и порядок слов. Без готового ответа.' }, { label: 'Нужные слова', ask: 'Дай слова и выражения для этого задания с переводом, но не всё предложение.' }, ...(answer.trim() ? [{ label: 'Глянь, пока не сдал', ask: 'Посмотри, что я написал. Скажи, сколько ошибок и где искать, но не исправляй за меня.' }] : [])],
    stuck: feedback || answer.trim() ? null : 'Не знаешь, с чего начать? Нажми.',
  } : null);

  return (
    <div className="space-y-4">
      <Confetti show={confetti} />
      <MissionHero n={6} code="ПИС" title="Письмо" sub="Пиши — Макс правит ошибки без нотаций. Почти без нотаций." />

      <div className="grid grid-cols-2 gap-2">
        {MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button key={m.id} onClick={() => switchMode(m.id)} className={`rounded-[20px] border p-4 text-left transition-colors ${active ? 'bg-ink text-white border-ink' : 'bg-white border-line hover:border-ink'}`}>
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-lime text-ink' : 'bg-mist text-ink'}`}><m.icon size={20} weight="bold" /></span>
              <p className="text-[15px] font-extrabold mt-3">{m.title}</p>
              <p className={`text-[12px] mt-0.5 ${active ? 'text-white/60' : 'text-sub'}`}>{m.sub}</p>
            </button>
          );
        })}
      </div>

      {!item && !loading && (
        <button onClick={() => generate()} className="btn btn-primary w-full">Дай задание</button>
      )}
      {loading && <div className="card p-5"><Loading lines={2} /></div>}
      <ErrorNote>{error}</ErrorNote>

      {item && !loading && (
        <>
          <div className="card p-5 sm:p-6 space-y-4">
            {item.mode === 'translate' ? (
              <div className="space-y-1.5">
                <p className="eyebrow !text-ink">Переведи на английский</p>
                <p className="h-display text-[22px] leading-snug">{item.ru}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="eyebrow !text-ink">Напиши по-английски</p>
                <p className="text-[18px] font-bold leading-snug">{item.promptRu}</p>
                {Array.isArray(item.mustInclude) && item.mustInclude.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-sub">Обязательно вставь:</span>
                    {item.mustInclude.map((w) => (
                      <span key={w} className={`chip border ${answer.toLowerCase().includes(w.toLowerCase()) ? 'bg-lime text-ink border-lime' : 'bg-white text-ink border-line'}`}>{w}</span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {item.hint && (showHint ? (
              <p className="flex gap-2 text-[14px] font-medium bg-mist rounded-2xl px-3.5 py-2.5 animate-rise">
                <Lightbulb size={18} weight="fill" className="shrink-0 mt-0.5" /> {item.hint}
              </p>
            ) : (
              <button onClick={() => setShowHint(true)} className="btn btn-soft btn-sm"><Lightbulb size={15} weight="fill" /> Подсказка (бесплатно, мы не жадные)</button>
            ))}
            <div className="relative">
              <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={4} placeholder="Type in English…" className="input resize-none text-[16px] pb-8" />
              <span className="absolute right-3 bottom-2.5 text-[11px] font-bold text-sub tabular-nums">{words} {words === 1 ? 'слово' : words >= 2 && words <= 4 ? 'слова' : 'слов'}</span>
            </div>
            {!feedback && (
              <button onClick={check} disabled={checking || !answer.trim()} className="btn btn-primary w-full">
                {checking ? <CircleNotch size={18} className="animate-spin" /> : <Check size={18} weight="bold" />}
                {checking ? 'Макс проверяет…' : 'Проверить'}
              </button>
            )}
          </div>

          {feedback && (
            <div className="player-card rounded-[28px] bg-ink text-white p-5 sm:p-6 space-y-4 animate-pop">
              <div className="flex items-center gap-4">
                {score !== null ? <ScoreRing score={score} total={100} dark /> : <MaxAvatar size={68} mood={feedback.correct ? 'happy' : 'sad'} />}
                <div className="flex-1">
                  <p className="h-display text-[20px] leading-tight">{v.title}</p>
                  <p className="text-[13px] text-white/60 mt-0.5">{v.text}</p>
                  <span className="chip bg-lime text-ink mt-2">+{XP_PER_SESSION} XP</span>
                </div>
              </div>
              <p className="text-[15px] font-medium text-white/90">{feedback.feedbackRu}</p>
              {feedback.correctedEn && (
                <div className="bg-white text-ink rounded-2xl p-4 space-y-1">
                  <p className="eyebrow">Как сказал бы англичанин</p>
                  <div className="flex items-center gap-3">
                    <p data-words="" className="text-[16px] font-bold flex-1">{feedback.correctedEn}</p>
                    <SpeakButton text={feedback.correctedEn} small />
                  </div>
                </div>
              )}
            </div>
          )}

          <button onClick={() => generate()} className="btn btn-outline w-full"><ArrowClockwise size={18} weight="bold" /> Следующее задание</button>
        </>
      )}
    </div>
  );
}
