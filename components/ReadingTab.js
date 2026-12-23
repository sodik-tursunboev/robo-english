'use client';

import { useEffect, useState } from 'react';
import { Article, ArrowClockwise, Check } from './ui/icons';
import Confetti from './Confetti';
import { useMaxScreen } from '@/lib/maxContext';
import { TapHint } from './MaxCompanion';
import { describeQuiz, WHY, MissionHero, TopicBar, Loading, ErrorNote, QuizBlock, ResultCard, SpeakButton } from './ui/kit';
import { logSession, logMistakes } from '@/lib/logSession';
import { friendlyError } from '@/lib/friendlyError';
import { XP_PER_SESSION } from '@/lib/progress';

// The passage mixes English with Russian in two different ways depending on
// level: A1/A2 put a full Russian translation on its own line under each
// English sentence; B1/B2 put small (word) glosses INSIDE an English sentence.
// Strip bracketed Cyrillic glosses first, THEN drop a line only if what's
// left is still mostly Cyrillic (a standalone translation line).
function englishOnly(passage) {
  const kept = [];
  for (const rawLine of String(passage || '').split('\n')) {
    const stripped = rawLine.replace(/[([][^)\]]*[а-яё][^)\]]*[)\]]/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (!stripped) continue;
    const cyrillic = (stripped.match(/[а-яё]/gi) || []).length;
    const latin = (stripped.match(/[a-z]/gi) || []).length;
    if (cyrillic > 0 && cyrillic >= latin) continue;
    kept.push(stripped);
  }
  return kept.join(' ').trim();
}

/** Renders the passage with Russian translation lines visually de-emphasised. */
function Passage({ text }) {
  return (
    <div className="space-y-1.5">
      {String(text || '').split('\n').filter((l) => l.trim()).map((line, i) => {
        const cyr = (line.match(/[а-яё]/gi) || []).length;
        const lat = (line.match(/[a-z]/gi) || []).length;
        const isRu = cyr > 0 && cyr >= lat;
        return (
          <p key={i} className={isRu ? 'text-[14px] text-sub -mt-1 mb-3' : 'text-[18px] leading-relaxed font-semibold'}>
            {line}
          </p>
        );
      })}
    </div>
  );
}

export default function ReadingTab({ level }) {
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [topic, setTopic] = useState('');
  const [recent, setRecent] = useState([]);
  const [confetti, setConfetti] = useState(false);

  // Switching level should never leave a mismatched-level passage on screen.
  useEffect(() => { setData(null); setSubmitted(false); setAnswers({}); setError(''); }, [level]);

  const generate = async (pick) => {
    const t = typeof pick === 'string' ? pick : topic;
    setLoading(true); setError(''); setSubmitted(false); setAnswers({});
    try {
      const res = await fetch('/api/reading', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: t.trim(), avoid: recent, level }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'reading generate', res.status));
      setData(json);
      setRecent((p) => [json.title, ...p].slice(0, 4));
    } catch (err) {
      setError(err.message || 'Не удалось загрузить текст.');
    } finally { setLoading(false); }
  };

  const submit = async () => {
    setSubmitted(true);
    const score = data.questions.filter((q, i) => answers[i] === q.answerIndex).length;
    if (score === data.questions.length) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
    logSession({ type: 'reading', score, total: data.questions.length, topic: data.title, level });
    logMistakes(data.questions.map((q, i) => ({ q, i })).filter(({ q, i }) => answers[i] !== q.answerIndex)
      .map(({ q, i }) => ({ type: 'reading', question: q.question, correct_answer: q.options[q.answerIndex], user_answer: answers[i] !== undefined ? q.options[answers[i]] : '(нет ответа)' })));
  };

  const score = data && submitted ? data.questions.filter((q, i) => answers[i] === q.answerIndex).length : 0;
  const answeredCount = data ? data.questions.filter((_, i) => answers[i] !== undefined).length : 0;
  const firstOpen = data ? Math.max(0, data.questions.findIndex((_, i) => answers[i] === undefined)) : 0;
  const answeredAll = data ? answeredCount === data.questions.length : false;

  useMaxScreen(data && !loading ? {
    title: data.title,
    text: `Задание: чтение.\nТекст «${data.title}»:\n${String(data.passage).slice(0, 2200)}\n\nВопросы:\n${describeQuiz(data.questions, answers, submitted)}`,
    asks: submitted
      ? [...(score < data.questions.length ? [{ label: 'Почему я ошибся?', ask: WHY }] : []), { label: 'Разбери грамматику', ask: 'Найди в тексте одно интересное грамматическое правило и объясни на примере из текста.' }, { label: 'Проверь меня', ask: 'Задай мне один новый вопрос по этому тексту и жди мой ответ.' }]
      : [{ label: 'Подсказка', ask: `Дай подсказку к вопросу ${firstOpen + 1}, но без ответа.` }, { label: 'О чём текст?', ask: 'Перескажи этот текст по-русски в двух предложениях, без ответов на вопросы.' }, { label: 'Сложные слова', ask: 'Выбери из текста 5 самых сложных слов и дай перевод.' }],
    stuck: submitted ? null : 'Застрял? Нажми на меня — подскажу.',
  } : null);

  return (
    <div className="space-y-4">
      <Confetti show={confetti} />
      <MissionHero n={3} code="ЧТН" title="Чтение" sub="Текст + 4 вопроса. Читай, как будто это переписка с другом." />
      <div className="card p-5 space-y-4">
        <TopicBar value={topic} onChange={setTopic} onGo={generate} loading={loading} placeholder="Своя тема или пусто" />
        {!data && !loading && <p className="text-[13px] text-sub">Оставь поле пустым — Макс выберет тему сам.</p>}
        {loading && <Loading text="Макс пишет текст…" />}
        <ErrorNote>{error}</ErrorNote>
      </div>

      {data && !loading && (
        <>
          <article className="card p-5 sm:p-7 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Текст · {level}</p>
                <h3 className="h-display text-[20px] leading-tight mt-1">{data.title}</h3>
              </div>
              <SpeakButton text={englishOnly(data.passage) || data.passage} />
            </div>
            <div data-words=""><Passage text={data.passage} /></div>
            <TapHint />
          </article>

          <QuizBlock questions={data.questions} answers={answers} setAnswers={setAnswers} submitted={submitted} />

          {!submitted ? (
            <button onClick={submit} disabled={!answeredAll} className="btn btn-primary w-full">
              <Check size={18} weight="bold" /> Проверить · {answeredCount} из {data.questions.length}
            </button>
          ) : (
            <ResultCard score={score} total={data.questions.length} xp={XP_PER_SESSION} askWhy />
          )}

          <button onClick={generate} className="btn btn-outline w-full"><ArrowClockwise size={18} weight="bold" /> Новый текст</button>
        </>
      )}
    </div>
  );
}
