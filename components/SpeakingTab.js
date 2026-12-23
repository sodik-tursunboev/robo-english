'use client';

import { useEffect, useRef, useState } from 'react';
import { Microphone, Stop, Shuffle, CircleNotch, Check, Lightning } from './ui/icons';
import { MaxAvatar } from './Max';
import { maxReact, maxCalm } from '@/lib/maxBus';
import { MissionHero, TopicBar, Loading, ErrorNote, SpeakButton, XpChip } from './ui/kit';
import { useMaxScreen } from '@/lib/maxContext';
import { logSession } from '@/lib/logSession';
import { friendlyError } from '@/lib/friendlyError';
import { XP_PER_SESSION } from '@/lib/progress';

export default function SpeakingTab({ level }) {
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [topic, setTopic] = useState('');
  const [recent, setRecent] = useState([]);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [grading, setGrading] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');
  const recordingRef = useRef(false);

  useEffect(() => { setQuestion(null); setFeedback(null); setTranscript(''); setError(''); }, [level]);

  // Leaving the tab mid-answer must release the mic; otherwise onend keeps
  // restarting recognition in the background forever.
  useEffect(() => () => {
    recordingRef.current = false;
    try { recognitionRef.current?.abort(); } catch {}
    maxCalm();
  }, []);

  const generate = async (pick) => {
    const t = typeof pick === 'string' ? pick : topic;
    setLoading(true); setError(''); setFeedback(null); setTranscript(''); transcriptRef.current = '';
    try {
      const res = await fetch('/api/speaking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hint: t.trim(), avoid: recent, level }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'speaking question', res.status));
      setQuestion(json);
      setRecent((p) => [json.question, ...p].slice(0, 4));
    } catch (err) {
      setError(err.message || 'Не удалось создать вопрос.');
    } finally { setLoading(false); }
  };

  const startRecording = () => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setUnsupported(true); return; }
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          transcriptRef.current += ' ' + e.results[i][0].transcript;
          setTranscript(transcriptRef.current.trim());
        }
      }
    };
    recognition.onerror = () => { recordingRef.current = false; setRecording(false); };
    // Browsers stop recognition after a short silence. Restart while the mic
    // is still meant to be open, otherwise a pause silently ends the answer.
    recognition.onend = () => {
      if (recordingRef.current) {
        try { recognition.start(); } catch { /* already restarting */ }
      }
    };
    recognitionRef.current = recognition;
    transcriptRef.current = '';
    setTranscript('');
    setFeedback(null);
    recordingRef.current = true;
    setRecording(true);
    maxReact({ mood: 'listening', text: 'Слушаю тебя…', ms: 0 });
    try { recognition.start(); } catch {}
  };

  const stopAndGrade = async () => {
    recordingRef.current = false;
    setRecording(false);
    recognitionRef.current?.stop();
    maxCalm();
    const text = transcriptRef.current.trim();
    if (!text) { setError('Речь не распознана. Говори ближе к микрофону и попробуй ещё раз.'); return; }
    setGrading(true); setError('');
    try {
      const res = await fetch('/api/speaking-feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: question?.question, transcript: text, level }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(friendlyError(json, 'speaking feedback', res.status));
      setFeedback(json);
      maxReact({ mood: 'happy', arm: 'cheer', text: 'Хорошо сказал! Смотри разбор ниже.', ms: 3000 });
      logSession({ type: 'speaking', topic: question?.question?.slice(0, 120) || null, level });
    } catch (err) {
      setError(err.message || 'Не удалось проверить ответ.');
    } finally { setGrading(false); }
  };

  useMaxScreen(question && !loading ? {
    title: question.question,
    text: `Задание: ответить вслух на вопрос «${question.question}». Слова-подсказки: ${(question.helperWords || []).join('; ')}.\n${transcript ? `Его ответ: «${transcript.slice(0, 1200)}».` : 'Он ещё не ответил.'}${feedback ? `\nПроверено. Правильнее: ${feedback.corrected}. Прокачать: ${feedback.improvements}` : ''}`,
    asks: feedback
      ? [{ label: 'Объясни ошибки', ask: 'Объясни простыми словами, что исправить в моём ответе и почему.' }, { label: 'Ответ круче', ask: 'Покажи, как мой ответ сказал бы ровесник из Англии. Коротко.' }]
      : [{ label: 'Идея ответа', ask: 'Подкинь две идеи, что ответить на этот вопрос, и начало первой фразы по-английски.' }, { label: 'Переведи вопрос', ask: `Переведи вопрос «${question.question}» и объясни, что от меня хотят.` }, { label: 'Полезные фразы', ask: 'Дай 4 короткие фразы, с которых удобно начинать ответ на такой вопрос, с произношением.' }],
    stuck: feedback || recording ? null : 'Нужна идея для ответа? Нажми.',
  } : null);

  return (
    <div className="space-y-4">
      <MissionHero n={5} code="ГОВ" title="Говорение" sub="Говори вслух. Соседи привыкнут." />
      <div className="card p-5 space-y-4">
        <TopicBar value={topic} onChange={setTopic} onGo={generate} loading={loading} placeholder="Своя тема или пусто" />
        {!question && !loading && <p className="text-[13px] text-sub">Оставь поле пустым — Макс выберет тему сам.</p>}
        {loading && <Loading text="Макс придумывает вопрос…" lines={2} />}
        <ErrorNote>{error}</ErrorNote>
      </div>

      {question && !loading && (
        <>
          <div className="card p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <MaxAvatar size={52} />
              <div className="bg-mist rounded-2xl rounded-tl-md px-4 py-3 flex-1">
                <p data-words="" className="text-[17px] font-bold leading-snug">{question.question}</p>
              </div>
            </div>
            {Array.isArray(question.helperWords) && question.helperWords.length > 0 && (
              <div className="space-y-2">
                <p className="eyebrow">Слова-подсказки</p>
                <div className="flex flex-wrap gap-2">
                  {question.helperWords.map((w, i) => (
                    <span key={i} className="inline-flex items-center gap-2 bg-white border border-line rounded-full pl-1 pr-3 py-1 text-[13px] font-semibold">
                      <SpeakButton text={String(w).split('—')[0].trim()} small />
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {unsupported ? (
              <ErrorNote>Запись голоса не поддерживается в этом браузере — открой приложение в Chrome.</ErrorNote>
            ) : (
              <div className="flex flex-col items-center gap-3 pt-3 pb-1">
                <div className="relative">
                  {recording && (
                    <>
                      <span className="absolute inset-0 rounded-full bg-bad/40 animate-ring" />
                      <span className="absolute inset-0 rounded-full bg-bad/30 animate-ring" style={{ animationDelay: '0.7s' }} />
                    </>
                  )}
                  <button
                    onClick={recording ? stopAndGrade : startRecording}
                    disabled={grading}
                    aria-label={recording ? 'Остановить запись' : 'Начать запись'}
                    className={`relative w-24 h-24 rounded-full flex items-center justify-center text-white shadow-lift active:scale-95 transition-transform disabled:opacity-60 ${recording ? 'bg-ink' : 'bg-bad'}`}
                  >
                    {grading ? <CircleNotch size={36} className="animate-spin" /> : recording ? <Stop size={34} weight="fill" /> : <Microphone size={38} weight="fill" />}
                  </button>
                </div>
                <p className="text-[14px] font-bold text-sub">
                  {grading ? 'Макс слушает твой ответ…' : recording ? 'Идёт запись · нажми, чтобы закончить' : 'Нажми и говори'}
                </p>
              </div>
            )}

            {transcript && (
              <div className="well px-4 py-3">
                <p className="eyebrow">Распознано</p>
                <p className="text-[14px] font-medium mt-1">«{transcript.slice(0, 220)}{transcript.length > 220 ? '…' : ''}»</p>
              </div>
            )}
          </div>

          {feedback && (
            <div className="card p-5 sm:p-6 space-y-4 animate-pop">
              <div className="flex items-center gap-3">
                <MaxAvatar size={56} ring="bg-good-soft" />
                <div className="flex-1">
                  <p className="h-display text-[18px] leading-tight">Раунд пройден</p>
                  <p className="text-[13px] text-sub">Разбор от Макса</p>
                </div>
                <XpChip xp={XP_PER_SESSION} />
              </div>
              {feedback.corrected && (
                <div className="rounded-2xl bg-brand-soft p-4 space-y-1.5">
                  <p className="eyebrow !text-brand">Как сказать правильно</p>
                  <div className="flex items-center gap-3">
                    <p data-words="" className="text-[16px] font-bold flex-1">{feedback.corrected}</p>
                    <SpeakButton text={feedback.corrected} small />
                  </div>
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-3 text-[14px] font-medium">
                <div className="rounded-2xl bg-good-soft p-3.5"><p className="flex items-center gap-1.5 font-bold text-good mb-1"><Check size={16} weight="bold" /> Получилось</p>{feedback.strengths}</div>
                <div className="rounded-2xl bg-amber-soft p-3.5"><p className="flex items-center gap-1.5 font-bold text-amber mb-1"><Lightning size={16} weight="fill" /> Прокачай</p>{feedback.improvements}</div>
              </div>
              {feedback.encouragement && <p className="text-[15px] font-bold">{feedback.encouragement}</p>}
            </div>
          )}

          <button onClick={generate} className="btn btn-outline w-full"><Shuffle size={18} weight="bold" /> Новый вопрос</button>
        </>
      )}
    </div>
  );
}
