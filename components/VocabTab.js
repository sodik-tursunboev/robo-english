'use client';

import { useEffect, useRef, useState } from 'react';
import { BookmarkSimple, Cards, Target, Trash, Plus, CircleNotch, ArrowClockwise, ArrowLeft, ArrowRight, Check, X } from './ui/icons';
import { MaxAvatar } from './Max';
import { maxReact } from '@/lib/maxBus';
import Confetti from './Confetti';
import { MissionHero, Loading, ErrorNote, SpeakButton, StepBar, verdict, ScoreRing, XpChip, TONES } from './ui/kit';
import { useMaxScreen } from '@/lib/maxContext';
import { db } from '@/lib/db';
import { logSession } from '@/lib/logSession';
import { SEED_TOPICS } from '@/lib/seedVocab';
import { friendlyError } from '@/lib/friendlyError';
import { RANKS, XP_PER_SESSION } from '@/lib/progress';

export default function VocabTab({ level }) {
  const [topics, setTopics] = useState([]);
  const [active, setActive] = useState(null);
  const [mode, setMode] = useState(null); // null | 'cards' | 'quiz'
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [quizItems, setQuizItems] = useState([]);
  const [quizOptions, setQuizOptions] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [confetti, setConfetti] = useState(false);

  const [vault, setVault] = useState([]);
  const [newWord, setNewWord] = useState('');
  const [newMeaning, setNewMeaning] = useState('');

  useEffect(() => { load(); }, []);

  // Auto-create one topic for a level that has none yet (once per level).
  // Remembered for the whole browser session, not just this mount, so leaving
  // and re-opening the screen doesn't spend another AI request each time.
  const attemptedLevels = useRef(new Set());
  useEffect(() => {
    if (loading || generating) return;
    const key = `robo_autotopic_${level}`;
    let tried = attemptedLevels.current.has(level);
    try { tried = tried || sessionStorage.getItem(key) === '1'; } catch { /* ignore */ }
    if (tried) return;
    const hasForLevel = topics.some((t) => t.level === level);
    if (!hasForLevel) {
      attemptedLevels.current.add(level);
      try { sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
      generateTopic();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, topics, level]);

  const [saveNote, setSaveNote] = useState('');

  const load = async () => {
    setLoading(true);
    let dbTopics = [];
    try {
      const { topics: saved, words } = await db('vocabList');
      dbTopics = saved;
      setVault(words);
    } catch {
      setSaveNote('Словарь сейчас не сохраняется — но учить слова можно.');
    }
    setTopics((cur) => {
      // keep topics generated this visit that the database didn't store
      const local = cur.filter((t) => t.localOnly);
      return [...local, ...dbTopics, ...SEED_TOPICS];
    });
    setLoading(false);
  };

  const generateTopic = async () => {
    setGenerating(true); setError('');
    try {
      const res = await fetch('/api/vocab-topic', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level, avoid: topics.map((t) => t.en_title) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'vocab topic', res.status));
      try {
        const { topic } = await db('vocabAddTopic', { en_title: json.en_title, ru_title: json.ru_title, level, items: json.items });
        setTopics((cur) => [topic, ...cur]);
      } catch {
        // Not saved, but don't throw away a topic the AI already made.
        setTopics((cur) => [{ id: `local-${Date.now()}`, en_title: json.en_title, ru_title: json.ru_title, level, items: json.items, localOnly: true }, ...cur]);
      }
    } catch (err) {
      setError(err.message || 'Не удалось создать тему.');
    } finally { setGenerating(false); }
  };

  const addWord = async () => {
    if (!newWord.trim()) return;
    try {
      const { word } = await db('vocabAddWord', { word: newWord, meaning: newMeaning });
      setVault((p) => [word, ...p]);
      setNewWord(''); setNewMeaning(''); setError('');
    } catch {
      setError('Не удалось сохранить слово. Попробуй ещё раз.');
    }
  };

  const removeWord = async (id) => {
    const before = vault;
    setVault((p) => p.filter((w) => w.id !== id));
    try {
      await db('vocabRemoveWord', { id });
    } catch {
      setVault(before); // put it back: the delete didn't happen
      setError('Не удалось удалить слово.');
    }
  };

  const buildOptions = (topic, correct) => {
    const wrong = topic.items.filter((i) => i.en !== correct.en).sort(() => Math.random() - 0.5).slice(0, 3).map((i) => i.ru);
    return [...wrong, correct.ru].sort(() => Math.random() - 0.5);
  };

  const startCards = (t) => { setActive(t); setMode('cards'); setCardIndex(0); setFlipped(false); };
  const startQuiz = (t) => {
    const items = [...t.items].sort(() => Math.random() - 0.5);
    setActive(t);
    setQuizItems(items);
    // Options are fixed per question up front so they don't reshuffle on re-render.
    setQuizOptions(items.map((it) => buildOptions(t, it)));
    setQuizIndex(0); setQuizScore(0); setQuizDone(false); setSelected(null); setMode('quiz');
  };

  const answerQuiz = (opt, correctRu) => {
    if (selected) return;
    setSelected(opt);
    const hit = opt === correctRu;
    if (hit) setQuizScore((s) => s + 1);
    maxReact(hit ? { mood: 'happy', arm: 'cheer', ms: 850 } : { mood: 'sad', text: `Правильно: ${correctRu}`, ms: 1800 });
    setTimeout(() => {
      if (quizIndex + 1 < quizItems.length) { setQuizIndex((i) => i + 1); setSelected(null); }
      else {
        setQuizDone(true);
        const finalScore = quizScore + (hit ? 1 : 0);
        maxReact(finalScore / quizItems.length >= 0.6 ? { mood: 'happy', arm: 'cheer', text: `${finalScore} из ${quizItems.length}! Слова заходят.`, ms: 3200 } : { mood: 'sad', text: 'Повтори карточки и попробуй ещё раз.', ms: 3200 });
        if (finalScore === quizItems.length) { setConfetti(true); setTimeout(() => setConfetti(false), 2000); }
        logSession({ type: 'vocabulary', score: finalScore, total: quizItems.length, topic: active.en_title, level });
      }
    }, 850);
  };

  const card = mode === 'cards' ? active?.items[cardIndex] : null;
  const asked = mode === 'quiz' && !quizDone ? quizItems[quizIndex] : null;
  useMaxScreen(card ? {
    title: `${active.en_title}: ${card.en}`,
    text: `Карточка слова: ${card.en} — ${card.ru}. Тема: ${active.en_title}.`,
    asks: [
      { label: 'Как запомнить?', ask: `Придумай смешную ассоциацию, чтобы запомнить слово «${card.en}».` },
      { label: 'Пример', ask: `Дай два коротких примера со словом «${card.en}» с переводом.` },
    ],
  } : asked ? {
    title: `Тест: ${asked.en}`,
    text: `Тест по словам. Вопрос: что значит «${asked.en}»? Варианты: ${(quizOptions[quizIndex] || []).join(' / ')}. ${selected ? `Проверено: правильно «${asked.ru}».` : 'Ответ ЕЩЁ НЕ проверен.'}`,
    asks: [{ label: 'Подсказка', ask: `Намекни на значение слова «${asked.en}», не называя перевод.` }],
    stuck: selected ? null : 'Намекнуть? Нажми на меня.',
  } : null);

  if (loading) return <div className="card p-5"><Loading text="Загружаем словарь…" /></div>;

  if (mode === 'cards' && active) {
    const item = active.items[cardIndex];
    const last = cardIndex + 1 >= active.items.length;
    return (
      <div className="space-y-4">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button onClick={() => setMode(null)} className="btn btn-soft btn-sm"><ArrowLeft size={16} weight="bold" /> Темы</button>
            <p className="text-[14px] font-bold truncate">{active.en_title}</p>
          </div>
          <StepBar current={cardIndex + 1} total={active.items.length} />
        </div>

        <button className="block w-full" onClick={() => setFlipped((f) => !f)} style={{ perspective: '1400px' }} aria-label="Перевернуть карточку">
          <div className="relative w-full h-72 transition-transform duration-500" style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'none' }}>
            <div className="absolute inset-0 card flex flex-col items-center justify-center p-6 text-center" style={{ backfaceVisibility: 'hidden' }}>
              <span className="absolute top-4 left-4 chip bg-brand-soft text-brand">English</span>
              <p className="h-display text-[38px] leading-tight break-words">{item.en}</p>
              {item.phonetic && <p className="text-[16px] text-sub font-semibold mt-2">[{item.phonetic}]</p>}
              <p className="absolute bottom-4 text-[12px] font-semibold text-sub/70">Нажми, чтобы перевернуть</p>
            </div>
            <div className="absolute inset-0 rounded-[28px] bg-ink text-white flex flex-col items-center justify-center p-6 text-center" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
              <span className="absolute top-4 left-4 chip bg-lime text-ink">Русский</span>
              <p className="h-display text-[34px] leading-tight">{item.ru}</p>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button onClick={() => { if (cardIndex > 0) { setCardIndex((i) => i - 1); setFlipped(false); } }} disabled={cardIndex === 0} className="btn btn-outline btn-icon" aria-label="Назад"><ArrowLeft size={18} weight="bold" /></button>
          <SpeakButton text={item.en} className="!w-12 !h-12" />
          <button onClick={() => { if (!last) { setCardIndex((i) => i + 1); setFlipped(false); } else setMode(null); }} className="btn btn-primary flex-1">
            {last ? <><Check size={18} weight="bold" /> Готово</> : <>Дальше <ArrowRight size={18} weight="bold" /></>}
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'quiz' && active) {
    if (quizDone) {
      const v = verdict(quizScore, quizItems.length);
      return (
        <div className="card p-6 sm:p-8 text-center space-y-4">
          <Confetti show={confetti} />
          <div className="flex justify-center"><ScoreRing score={quizScore} total={quizItems.length} size={120} tone={v.tone} /></div>
          <div>
            <p className="h-display text-[28px]">{v.title}</p>
            <p className="text-[15px] text-sub mt-1">{v.text}</p>
          </div>
          <XpChip xp={XP_PER_SESSION} />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button onClick={() => startQuiz(active)} className="btn btn-outline"><ArrowClockwise size={18} weight="bold" /> Ещё раз</button>
            <button onClick={() => setMode(null)} className="btn btn-primary">Готово</button>
          </div>
        </div>
      );
    }
    const q = quizItems[quizIndex];
    const options = quizOptions[quizIndex] || [];
    return (
      <div className="space-y-4">
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button onClick={() => setMode(null)} className="btn btn-soft btn-sm"><ArrowLeft size={16} weight="bold" /> Темы</button>
            <span className="chip bg-good-soft text-good">Верно: {quizScore}</span>
          </div>
          <StepBar current={quizIndex + 1} total={quizItems.length} />
        </div>

        <div className="card p-6 sm:p-8 text-center space-y-2">
          <p className="eyebrow">Что значит это слово?</p>
          <div className="flex items-center justify-center gap-3">
            <p className="h-display text-[34px] leading-tight">{q.en}</p>
            <SpeakButton text={q.en} small />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {options.map((opt, oi) => {
            const ok = opt === q.ru;
            const sel = selected === opt;
            let look = 'border-line bg-white hover:border-ink/25';
            if (selected) look = ok ? 'border-good bg-good-soft' : sel ? 'border-bad bg-bad-soft' : 'border-line bg-white opacity-50';
            return (
              <button key={opt} onClick={() => answerQuiz(opt, q.ru)} disabled={!!selected} className={`flex items-center gap-3 rounded-2xl border-[1.5px] px-4 py-4 text-left text-[16px] font-bold transition-colors ${look}`}>
                <span className="w-7 h-7 rounded-full bg-mist text-sub text-[12px] font-bold flex items-center justify-center shrink-0">{oi + 1}</span>
                <span className="flex-1">{opt}</span>
                {selected && ok && <Check size={20} weight="bold" className="text-good" />}
                {selected && sel && !ok && <X size={20} weight="bold" className="text-bad" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <MissionHero n={2} code="СЛВ" title="Слова" sub="Слова — это патроны. Выбери тему, прокачай карточками, сдай тест." />
      <div className="card p-5 space-y-4">
        <button onClick={generateTopic} disabled={generating} className="btn btn-primary w-full">
          {generating ? <CircleNotch size={18} className="animate-spin" /> : <Plus size={18} weight="bold" />}
          {generating ? 'Макс собирает тему…' : `Новая тема для ${level}`}
        </button>
        <ErrorNote>{error}</ErrorNote>
        {saveNote && <p className="text-[13px] text-sub">{saveNote}</p>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {topics.map((t) => {
          const tone = TONES[(RANKS[t.level] || RANKS.A1).tone];
          return (
            <div key={t.id} className="card p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[17px] font-extrabold leading-tight">{t.en_title}</p>
                  <p className="text-[13px] text-sub mt-0.5">{t.ru_title} · {t.items.length} слов</p>
                </div>
                <span className={`chip ${tone.soft} ${tone.fg} shrink-0`}>{t.level}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => startCards(t)} className="btn btn-soft btn-sm"><Cards size={16} weight="bold" /> Карточки</button>
                <button onClick={() => startQuiz(t)} className="btn btn-primary btn-sm"><Target size={16} weight="bold" /> Тест</button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-extrabold">Мой словарь</h3>
          <span className="chip bg-mist text-ink">{vault.length}</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={newWord} onChange={(e) => setNewWord(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addWord()} placeholder="Слово (a skateboard)" className="input flex-1" />
          <div className="flex gap-2 flex-1">
            <input value={newMeaning} onChange={(e) => setNewMeaning(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addWord()} placeholder="Перевод" className="input flex-1" />
            <button onClick={addWord} className="btn btn-primary btn-icon" aria-label="Добавить"><Plus size={20} weight="bold" /></button>
          </div>
        </div>
        <div className="divide-y divide-line max-h-80 overflow-y-auto scrollbar-thin -mx-1 px-1">
          {vault.length === 0 && (
            <div className="flex items-center gap-3 py-3">
              <MaxAvatar size={48} />
              <p className="text-[14px] text-sub">Пусто. Добавь первое слово — +5 XP.</p>
            </div>
          )}
          {vault.map((w) => (
            <div key={w.id} className="flex items-center gap-3 py-2.5">
              <SpeakButton text={w.word} small />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold leading-tight">{w.word}</p>
                {w.meaning && <p className="text-[13px] text-sub">{w.meaning}</p>}
              </div>
              <button onClick={() => removeWord(w.id)} className="w-8 h-8 rounded-full text-sub hover:bg-bad-soft hover:text-bad flex items-center justify-center" aria-label="Удалить"><Trash size={16} weight="bold" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
