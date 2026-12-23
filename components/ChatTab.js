'use client';

import { useEffect, useRef, useState } from 'react';
import { PaperPlaneTilt, ArrowClockwise, SpeakerHigh } from './ui/icons';
import Max, { MaxAvatar } from './Max';
import RichText, { englishParts } from './ui/RichText';
import { speakEnglish } from '@/lib/speech';
import { maxReact } from '@/lib/maxBus';
import { getMaxContext, weakestSkill } from '@/lib/maxBrain';
import { db } from '@/lib/db';
import { logSession } from '@/lib/logSession';
import { getStoredLevel } from '@/lib/level';

const WELCOME = {
  role: 'assistant',
  text: 'Здорово, Никита! Я Макс — твой тренер по английскому. Спрашивай что угодно: слова, грамматику, как сказать фразу. Или давай просто поболтаем по-английски. С чего начнём?',
};

const STARTERS = [
  'Как будет «кринж» по-английски?',
  'Объясни Present Simple за 30 секунд',
  'Let’s talk about football!',
  'Научи живому сленгу',
  'Сыграем в 20 вопросов на английском?',
  'Чем отличается a и the?',
];

// Starters adapt to the learner: his own recent words and weakest skill first.
function smartStarters() {
  const { stats } = getMaxContext();
  const out = [];
  const words = (stats?.recentWords || []).slice(0, 3);
  if (words.length >= 2) out.push(`Проверь меня на словах: ${words.join(', ')}`);
  if (stats?.sessionCount) out.push(`Дай мини-задание на ${weakestSkill(stats).name}`);
  return [...out, ...STARTERS].slice(0, 6);
}

function SpeakEnglish({ text }) {
  const en = englishParts(text);
  if (en.length < 3) return null;
  return (
    <button
      onClick={() => { speakEnglish(en); maxReact({ mood: 'talking', ms: 2400 }); }}
      className="mt-2 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-brand-soft text-brand text-[12px] font-bold hover:bg-brand hover:text-white transition-colors"
      aria-label="Прослушать английский"
    >
      <SpeakerHigh size={14} weight="fill" /> English
    </button>
  );
}

export default function ChatTab() {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [starters] = useState(smartStarters);
  const bottomRef = useRef(null);
  const loggedOnce = useRef(false);

  useEffect(() => { loadHistory(); }, []);
  useEffect(() => {
    // Empty chat: keep the big Max and the greeting in view.
    if (messages.length > 1 || loading) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  const loadHistory = async () => {
    try {
      const { messages: saved } = await db('chatList');
      // Don't overwrite a conversation that already started while this loaded.
      if (saved.length) setMessages((cur) => (cur.length === 1 && cur[0] === WELCOME ? saved.map((d) => ({ role: d.role, text: d.text })) : cur));
    } catch {
      // history is a nice-to-have; chat still works without it
    }
  };

  const save = (msg) => { db('chatAdd', { role: msg.role, text: msg.text }).catch(() => {}); };

  const ask = async (text, history) => {
    // One quiet automatic retry: the server already rotates through many free
    // models, so a second try a moment later almost always lands.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history, level: getStoredLevel() }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.reply) return { reply: data.reply };
        if (res.status === 401) return { error: 'session' };
        if (data.details) console.error('chat failed:', data.details);
      } catch {
        // offline or timeout — retry below
      }
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1800));
    }
    return { error: 'busy' };
  };

  const send = async (preset, { retry = false } = {}) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;
    let base = messages.filter((m) => !m.failed);
    const history = base.filter((m) => m !== WELCOME).map((m) => ({ role: m.role, text: m.text.slice(0, 1500) })).slice(-14);
    if (!retry) {
      const userMsg = { role: 'user', text };
      base = [...base, userMsg];
      save(userMsg);
      setInput('');
    }
    setMessages(base);
    setLoading(true);
    if (!loggedOnce.current) { loggedOnce.current = true; logSession({ type: 'chat', level: getStoredLevel() }); }

    const historyForAsk = retry ? history.slice(0, -1) : history;
    const result = await ask(text, historyForAsk);
    if (result.reply) {
      const aiMsg = { role: 'assistant', text: result.reply };
      maxReact({ mood: 'happy', ms: 1500 });
      setMessages((p) => [...p.filter((m) => !m.failed), aiMsg]);
      save(aiMsg);
    } else {
      const reply = result.error === 'session'
        ? 'Сессия закончилась. Выйди и зайди снова — и продолжим.'
        : 'Макс перегрелся — слишком много желающих поболтать. Жми «Повторить» через пару секунд.';
      setMessages((p) => [...p, { role: 'assistant', text: reply, failed: result.error !== 'session', retryText: text }]);
    }
    setLoading(false);
  };

  const onlyWelcome = messages.length === 1 && messages[0] === WELCOME;

  return (
    <div className="card flex flex-col h-[calc(100dvh-110px)] min-h-[480px] overflow-hidden">
      <div className="player-card bg-ink text-white flex items-center gap-3 px-4 sm:px-5 py-3.5 shrink-0">
        <div className="relative">
          <MaxAvatar size={60} alive={!onlyWelcome} ring="bg-white" mood={loading ? 'thinking' : undefined} />
          <span className={`absolute right-0 bottom-0 w-3.5 h-3.5 rounded-full ring-2 ring-ink ${loading ? 'bg-amber' : 'bg-lime'}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="h-display text-[17px] leading-tight">Макс</p>
          <p className="text-[12px] text-white/60 truncate">{loading ? 'печатает… (на самом деле думает)' : 'онлайн · отвечает быстрее друзей'}</p>
        </div>
        <span className="chip bg-white/10 text-white/80 !h-6 tracking-[0.12em]">ЧАТ</span>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 sm:px-5 py-5 space-y-3 bg-[#F7F7F3]">
        {onlyWelcome && (
          <div className="flex justify-center"><Max size={140} bubbleAlign="right" /></div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 animate-rise ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'assistant' && <MaxAvatar size={36} className="mt-auto" />}
            <div className={`max-w-[80%] px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'bg-ink text-white rounded-[20px] rounded-br-md' : 'bg-white border border-line text-ink rounded-[20px] rounded-bl-md'}`}>
              {m.role === 'assistant' ? <div data-words=""><RichText text={m.text} /></div> : m.text}
              {m.role === 'assistant' && !m.failed && i > 0 && <SpeakEnglish text={m.text} />}
              {m.failed && (
                <button onClick={() => send(m.retryText, { retry: true })} className="mt-2 flex items-center gap-1.5 h-8 px-3 rounded-full bg-ink text-lime text-[13px] font-bold">
                  <ArrowClockwise size={14} weight="bold" /> Повторить
                </button>
              )}
            </div>
          </div>
        ))}
        {onlyWelcome && (
          <div className="pl-11 pt-1 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sub">Не знаешь, с чего начать? Жми:</p>
            <div className="flex flex-wrap gap-2">
            {starters.map((s) => (
              <button key={s} onClick={() => send(s)} className="min-h-9 py-1.5 px-3.5 rounded-[18px] text-left bg-white border border-line text-[13px] font-semibold hover:bg-ink hover:text-lime hover:border-ink transition-colors">
                {s}
              </button>
            ))}
            </div>
          </div>
        )}
        {loading && (
          <div className="flex gap-2">
            <MaxAvatar size={36} mood="thinking" className="mt-auto" />
            <div className="bg-white border border-line rounded-[20px] rounded-bl-md px-4 py-3.5 flex items-center gap-1.5">
              {[0, 1, 2].map((d) => <span key={d} className="w-2 h-2 rounded-full bg-sub/50 animate-bounce" style={{ animationDelay: `${d * 150}ms` }} />)}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line p-3 flex items-center gap-2 shrink-0 bg-white">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && send()} maxLength={2000} enterKeyHint="send" placeholder="Напиши Максу… можно по-русски" className="input flex-1 !rounded-full !bg-mist !border-transparent focus:!bg-white" />
        <button onClick={() => send()} disabled={loading || !input.trim()} aria-label="Отправить" className="btn btn-icon bg-lime text-ink hover:brightness-95">
          <PaperPlaneTilt size={20} weight="fill" />
        </button>
      </div>
    </div>
  );
}
