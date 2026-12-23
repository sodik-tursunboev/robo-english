'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BookmarkSimple, Check, Lightbulb, Microphone, PaperPlaneTilt, SpeakerHigh, X } from './ui/icons';
import Max, { MaxAvatar } from './Max';
import RichText, { englishParts } from './ui/RichText';
import { MISSIONS } from './DashboardTab';
import { useMaxContext, getScreen } from '@/lib/maxContext';
import { parseCommand } from '@/lib/maxCommands';
import { translate, isCyrillic } from '@/lib/translate';
import { askMax, maxCalm, maxReact } from '@/lib/maxBus';
import { speakEnglish } from '@/lib/speech';
import { topTip, getMaxContext } from '@/lib/maxBrain';
import { JOKES } from '@/lib/jokes';
import { db } from '@/lib/db';

/*
 * The smart side of Макс, on every screen:
 *  - a button in the header (and a full-size robot on wide screens) once the
 *    big one has scrolled away, so he is always reachable and covers nothing;
 *  - a panel to ask him about whatever is on the screen;
 *  - tap or select English text to translate, hear and save it;
 *  - a nudge when Никита seems stuck.
 */

const TAB_NAMES = Object.fromEntries([...MISSIONS.map((m) => [m.id, m.title]), ['lobby', 'Главная']]);
const LOBBY_ASKS = [
  { label: 'Что мне делать сегодня?', local: 'tip' },
  { label: 'Расскажи прикол', local: 'joke' },
  { label: 'Проверь меня', ask: 'Задай мне один короткий вопрос по английскому на мой уровень и жди ответа.' },
  { label: 'Станцуй!', local: 'dance' },
];
const GAME_ASKS = [
  { label: 'Поддержи меня!', local: 'cheer' },
  { label: 'Станцуй!', local: 'dance' },
  { label: 'Расскажи прикол', local: 'joke' },
];
const CHEERS = ['Погнали! Я уже занял место в первом ряду.', 'Ты быстрее моего процессора. Почти.', 'Рекорд сам себя не побьёт. Вперёд!', 'Дыши ровно. Слова тебя боятся.'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(min-width: 1240px)');
    const on = () => setWide(q.matches);
    on();
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return wide;
}

/* ---------------- Header button + desktop dock ---------------- */
export function MaxButton({ tab, compact = false }) {
  const { heroVisible } = useMaxContext();
  const wide = useWide();
  const [mounted, setMounted] = useState(false);
  const [away, setAway] = useState(false);
  useEffect(() => setMounted(true), []);
  // A beat of patience, so switching screens doesn't flash the small one.
  useEffect(() => {
    const t = setTimeout(() => setAway(!heroVisible), heroVisible ? 0 : 300);
    return () => clearTimeout(t);
  }, [heroVisible]);
  if (!mounted || tab === 'chat') return null;
  return (
    <>
      <span className="relative shrink-0 flex items-center">
        {away && !wide
          ? (
            <span className="flex rounded-full ring-2 ring-ink bg-white">
              <Max size={44} crop="head" bubbleAlign={compact ? 'belowLeft' : 'below'} onTap={() => askMax()} label="Спросить Макса" />
            </span>
          ) : (compact ? (
            <button type="button" onClick={() => askMax()} aria-label="Спросить Макса" className="flex rounded-full ring-2 ring-ink bg-white">
              <MaxAvatar size={42} ring="bg-white" />
            </button>
          ) : (
            <button type="button" onClick={() => askMax()} aria-label="Спросить Макса" className="btn btn-sm !px-1 !pr-3 bg-ink text-lime hover:bg-[#23262F]">
              <MaxAvatar size={28} ring="bg-white" /> Спроси
            </button>
          ))}
      </span>
      {away && wide && createPortal(
        <div className="fixed bottom-5 z-30 animate-rise" style={{ left: 'calc(50% + 468px)' }}>
          <Max size={124} bubbleAlign="right" onTap={() => askMax()} label="Спросить Макса" />
        </div>,
        document.body,
      )}
    </>
  );
}

/* ---------------- Tap a word ---------------- */
const WORD = /[A-Za-z][A-Za-z'’-]*/g;

/** The English word under a point, plus the sentence around it. */
function wordAt(x, y) {
  let node, offset;
  if (document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(x, y);
    node = p?.offsetNode; offset = p?.offset;
  } else if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y);
    node = r?.startContainer; offset = r?.startOffset;
  }
  if (node?.nodeType !== 3) return null;
  for (const m of node.data.matchAll(WORD)) {
    if (m.index > offset || m.index + m[0].length < offset) continue;
    const range = document.createRange();
    range.setStart(node, m.index);
    range.setEnd(node, m.index + m[0].length);
    // The caret snaps to the nearest letter, so check the tap really hit it.
    const box = range.getBoundingClientRect();
    if (x < box.left - 6 || x > box.right + 6 || y < box.top - 6 || y > box.bottom + 6) return null;
    const sentence = (node.data.match(/[^.!?]+[.!?]*/g) || []).find((s) => s.includes(m[0])) || node.data;
    return { text: m[0].replace(/['’-]+$/, ''), sentence: sentence.trim(), range, box };
  }
  return null;
}

function WordLens() {
  const [hit, setHit] = useState(null); // { text, sentence, box }
  const [result, setResult] = useState(null); // null while loading, false on failure
  const [saved, setSaved] = useState('');
  const cardRef = useRef(null);
  const turn = useRef(0);
  const openedAt = useRef(0);

  const close = useCallback(() => { turn.current += 1; setHit(null); }, []);

  const open = useCallback(async (found) => {
    const mine = ++turn.current;
    openedAt.current = window.scrollY;
    setHit(found); setResult(null); setSaved('');
    const r = await translate(found.text);
    if (mine !== turn.current) return;
    setResult(r || false);
    maxReact(r ? { mood: 'happy', arm: 'point', ms: 1600 } : { mood: 'thinking', ms: 1200 });
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (cardRef.current?.contains(e.target)) return;
      const zone = e.target.closest?.('[data-words]');
      if (!zone || e.target.closest('button, a, input, textarea')) { close(); return; }
      const sel = window.getSelection();
      const picked = sel && !sel.isCollapsed ? sel.toString().trim() : '';
      if (picked.length > 1 && picked.length <= 300 && /[A-Za-z]{2}/.test(picked) && !isCyrillic(picked)) {
        open({ text: picked, sentence: picked, box: sel.getRangeAt(0).getBoundingClientRect() });
        return;
      }
      const w = wordAt(e.clientX, e.clientY);
      if (!w) { close(); return; }
      sel.removeAllRanges();
      sel.addRange(w.range); // shows the word highlighted in volt
      open({ text: w.text, sentence: w.sentence, box: w.box });
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    // Tiny shifts (content settling) shouldn't close the card.
    const onScroll = () => { if (Math.abs(window.scrollY - openedAt.current) > 40) close(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, [close, open]);

  if (!hit) return null;
  const width = Math.min(300, window.innerWidth - 24);
  const left = Math.min(Math.max(12, hit.box.left + hit.box.width / 2 - width / 2), window.innerWidth - width - 12);
  const above = hit.box.bottom + 190 > window.innerHeight;
  const isWord = !/\s/.test(hit.text);

  const save = async () => {
    setSaved('busy');
    try {
      await db('vocabAddWord', { word: hit.text.toLowerCase(), meaning: result.main });
      setSaved('done');
      maxReact({ mood: 'proud', gesture: 'flex', text: `«${hit.text}» в копилке. +5 XP.`, ms: 2000 });
    } catch { setSaved('fail'); }
  };

  return createPortal(
    <div
      ref={cardRef}
      role="dialog"
      aria-label={`Перевод: ${hit.text}`}
      className="fixed z-[70] rounded-[20px] bg-ink text-white p-3.5 shadow-lift animate-pop"
      style={{ left, width, ...(above ? { bottom: window.innerHeight - hit.box.top + 10 } : { top: hit.box.bottom + 10 }) }}
    >
      <div className="flex items-start gap-3">
        <MaxAvatar size={40} ring="bg-white" mood={result === null ? 'thinking' : result ? 'happy' : 'sad'} />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-white/60 break-words line-clamp-3">{hit.text}</p>
          <p className="text-[17px] font-extrabold leading-snug break-words" aria-live="polite">
            {result === null ? '…' : result ? result.main : 'Не смог перевести. Попробуй ещё раз.'}
          </p>
          {result && result.more.length > 0 && <p className="text-[12px] text-white/60 mt-0.5">ещё: {result.more.join(', ')}</p>}
        </div>
      </div>
      <div className="flex gap-1.5 mt-3">
        <button type="button" onClick={() => speakEnglish(hit.text)} aria-label="Прослушать" className="h-9 w-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"><SpeakerHigh size={17} weight="fill" /></button>
        {isWord && result && (
          <button type="button" onClick={save} disabled={saved === 'busy' || saved === 'done'} className="h-9 px-3 rounded-full bg-lime text-ink text-[13px] font-bold flex items-center gap-1.5 disabled:opacity-70">
            {saved === 'done' ? <><Check size={15} weight="bold" /> Сохранено</> : <><BookmarkSimple size={15} weight="bold" /> {saved === 'fail' ? 'Ещё раз' : 'В копилку'}</>}
          </button>
        )}
        <button
          type="button"
          onClick={() => { askMax(`Объясни «${hit.text}»${hit.sentence !== hit.text ? ` в предложении «${hit.sentence.slice(0, 220)}»` : ''}: значение здесь и один свой пример.`); close(); }}
          className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 text-[13px] font-bold"
        >
          Объясни
        </button>
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Ask panel ---------------- */
function Panel({ tab, level, first, onClose, onOpen, onLevel, log, setLog }) {
  const { screen } = useMaxContext();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [canHear, setCanHear] = useState(false);
  const endRef = useRef(null);
  const rec = useRef(null);
  const logRef = useRef(log);
  const alive = useRef(true);
  logRef.current = log;

  const add = useCallback((m) => { if (alive.current) setLog((p) => [...p, m].slice(-24)); }, [setLog]);

  const joke = () => { const j = pick(JOKES); add({ role: 'assistant', text: `**${j.en}**\n${j.ru}` }); maxReact({ mood: 'happy', gesture: 'giggle', ms: 2200 }); };
  const tip = () => {
    const c = getMaxContext();
    const t = topTip(c.stats, c.name);
    add({ role: 'assistant', text: t.text, action: t.tab });
    maxReact({ mood: 'happy', arm: 'point', ms: 1800 });
  };

  /** Commands he carries out himself. Returns true when handled. */
  const obey = async (cmd) => {
    switch (cmd?.type) {
      case 'open':
        maxReact({ mood: 'happy', arm: 'point', ms: 1200 });
        add({ role: 'assistant', text: `Открываю: ${TAB_NAMES[cmd.tab]}.` });
        setTimeout(() => { onOpen(cmd.tab); onClose(); }, 650);
        return true;
      case 'level':
        onLevel(cmd.level);
        add({ role: 'assistant', text: `Готово: уровень **${cmd.level}**. Задания теперь под него.` });
        maxReact({ mood: 'proud', gesture: 'flex', ms: 2000 });
        return true;
      case 'move':
        maxReact({ mood: cmd.mood, gesture: cmd.gesture, ms: 3800 });
        add({ role: 'assistant', text: pick(['Смотри и учись.', 'Для тебя — всегда.', 'Easy. Это значит «легко».']) });
        return true;
      case 'joke': joke(); return true;
      case 'say':
        add({ role: 'assistant', text: `**${cmd.text}**`, say: cmd.text });
        speakEnglish(cmd.text);
        return true;
      case 'translate': {
        const r = await translate(cmd.text);
        if (!r) return false; // let the AI try
        const en = isCyrillic(cmd.text) ? r.main : cmd.text;
        add({ role: 'assistant', text: `${cmd.text} — **${r.main}**${r.more.length ? `\nещё: ${r.more.join(', ')}` : ''}`, say: en });
        speakEnglish(en);
        return true;
      }
      default: return false;
    }
  };

  const send = async (text) => {
    const q = text.trim();
    if (!q || busy) return;
    const history = logRef.current.filter((m) => !m.failed).slice(-8).map((m) => ({ role: m.role, text: m.text }));
    add({ role: 'user', text: q });
    setInput('');
    setBusy(true);
    try {
      if (await obey(parseCommand(q))) return;
      maxReact({ mood: 'thinking', ms: 0 });
      const s = getScreen();
      const body = JSON.stringify({
        message: q.slice(0, 1500), history, level,
        screen: `Экран: ${TAB_NAMES[tab] || tab}.\n${s?.text || 'Открыт сам раздел, задания на экране ещё нет.'}`.slice(0, 4000),
      });
      let data = null;
      for (let i = 0; i < 2 && !data?.reply && alive.current; i++) {
        if (i) await new Promise((r) => setTimeout(r, 1500));
        const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }).catch(() => null);
        data = await res?.json().catch(() => null);
        if (res?.status === 401) { data = { reply: 'Сессия закончилась. Выйди и зайди снова — и продолжим.' }; }
      }
      if (data?.reply) {
        add({ role: 'assistant', text: data.reply, action: data.action, say: englishParts(data.reply) });
        maxReact({ mood: 'happy', gesture: 'nod', ms: 1400 });
      } else {
        add({ role: 'assistant', text: 'Связь шалит, не дотянулся до мозгов. Спроси ещё раз через пару секунд.', failed: true });
        maxReact({ mood: 'sad', ms: 1600 });
      }
    } finally { if (alive.current) setBusy(false); }
  };

  const runAsk = (a) => {
    if (a.local === 'joke') { add({ role: 'user', text: a.label }); joke(); }
    else if (a.local === 'tip') { add({ role: 'user', text: a.label }); tip(); }
    else if (a.local === 'dance') maxReact({ mood: 'star', gesture: 'dance', ms: 4000 });
    else if (a.local === 'cheer') { add({ role: 'assistant', text: pick(CHEERS) }); maxReact({ mood: 'star', gesture: 'cheer', ms: 2200 }); }
    else send(a.ask);
  };

  const listen = () => {
    if (hearing) { rec.current?.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = 'ru-RU';
    r.onresult = (e) => { const t = e.results[0][0].transcript; setHearing(false); send(t); };
    r.onerror = () => { setHearing(false); maxCalm(); };
    r.onend = () => setHearing(false);
    rec.current = r;
    try { r.start(); setHearing(true); maxReact({ mood: 'listening', ms: 6000 }); } catch { /* already running */ }
  };

  useEffect(() => {
    alive.current = true;
    setCanHear(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    if (first) send(first);
    else setTimeout(() => maxReact({ mood: 'happy', gesture: 'wave', ms: 1600 }), 350);
    return () => {
      alive.current = false;
      document.removeEventListener('keydown', onKey);
      try { rec.current?.abort(); } catch { /* not running */ }
      maxCalm();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [log, busy]);

  const asks = screen?.asks?.length ? screen.asks : tab === 'games' ? GAME_ASKS : LOBBY_ASKS;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-end sm:justify-end bg-ink/40 sm:p-5" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Спроси Макса" onClick={(e) => e.stopPropagation()} className="w-full sm:w-[420px] max-h-[86dvh] flex flex-col bg-[#F7F7F3] rounded-t-[28px] sm:rounded-[28px] shadow-lift animate-rise">
        <div className="player-card relative bg-ink text-white rounded-t-[28px] h-[132px] shrink-0">
          <div className="absolute left-4 bottom-1 z-10"><Max size={118} talk={false} /></div>
          <div className="absolute left-[150px] right-14 top-1/2 -translate-y-1/2">
            <p className="h-display text-[20px] leading-tight">Спроси Макса</p>
            <p className="text-[13px] text-white/65 leading-snug mt-1 line-clamp-2">
              {screen?.title ? `Вижу: ${screen.title}` : 'Подскажу, переведу, открою что нужно'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="absolute right-3 top-3 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"><X size={16} weight="bold" /></button>
        </div>

        <div className="flex-1 min-h-[150px] overflow-y-auto scrollbar-thin px-4 py-4 space-y-2.5">
          {log.length === 0 && !busy && (
            <p className="text-[14px] text-sub leading-relaxed">
              Спрашивай по-русски про то, что на экране. Или дай команду: «как будет вратарь», «скажи awesome», «открой игры», «уровень B1».
            </p>
          )}
          {log.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div data-words={m.role === 'assistant' ? '' : undefined} className={`max-w-[88%] px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-line rounded-[18px] ${m.role === 'user' ? 'bg-ink text-white rounded-br-md' : 'bg-white border border-line rounded-bl-md'}`}>
                {m.role === 'assistant' ? <RichText text={m.text} /> : m.text}
                {(m.say || m.action) && (
                  <span className="flex flex-wrap gap-1.5 mt-2">
                    {m.say && <button type="button" onClick={() => speakEnglish(m.say)} className="h-8 px-3 rounded-full bg-mist text-[12px] font-bold inline-flex items-center gap-1.5"><SpeakerHigh size={14} weight="fill" /> Послушать</button>}
                    {m.action && <button type="button" onClick={() => { onOpen(m.action); onClose(); }} className="h-8 px-3 rounded-full bg-ink text-lime text-[12px] font-bold inline-flex items-center gap-1.5">{TAB_NAMES[m.action]} <ArrowRight size={14} weight="bold" /></button>}
                  </span>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="inline-flex gap-1.5 bg-white border border-line rounded-[18px] rounded-bl-md px-4 py-3.5" aria-label="Макс думает">
              {[0, 1, 2].map((d) => <span key={d} className="w-2 h-2 rounded-full bg-sub/50 animate-bounce" style={{ animationDelay: `${d * 150}ms` }} />)}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="shrink-0 border-t border-line bg-white rounded-b-none sm:rounded-b-[28px] p-3 space-y-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none -mx-3 px-3">
            {asks.map((a) => (
              <button key={a.label} type="button" disabled={busy} onClick={() => runAsk(a)} className="chip !h-9 !px-3.5 !text-[13px] shrink-0 bg-lime text-ink hover:brightness-95 disabled:opacity-50">{a.label}</button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} enterKeyHint="send" placeholder={hearing ? 'Слушаю…' : 'Спроси что угодно'} aria-label="Вопрос Максу" className="input flex-1 min-w-0 !h-11 !rounded-full !bg-mist !border-transparent focus:!bg-white" />
            {canHear && !input.trim() ? (
              <button type="button" onClick={listen} aria-label={hearing ? 'Остановить' : 'Спросить голосом'} className={`btn btn-icon !h-11 !w-11 ${hearing ? 'bg-bad text-white' : 'btn-primary'}`}><Microphone size={19} weight="fill" /></button>
            ) : (
              <button type="submit" disabled={busy || !input.trim()} aria-label="Отправить" className="btn btn-icon !h-11 !w-11 btn-primary"><PaperPlaneTilt size={18} weight="fill" /></button>
            )}
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Everything together ---------------- */
export default function MaxCompanion({ tab, level, onOpen, onLevel }) {
  const { screen } = useMaxContext();
  const [open, setOpen] = useState(null); // { question } | null
  const [log, setLog] = useState([]);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    const on = (e) => setOpen({ question: e.detail?.question, at: Date.now() });
    window.addEventListener('max:ask', on);
    return () => window.removeEventListener('max:ask', on);
  }, []);

  // A new exercise is a new topic: old answers would only confuse him.
  const title = screen?.title;
  useEffect(() => { if (title) setLog([]); }, [title]);

  // Stuck? Offer help once per exercise step.
  const stuck = screen?.stuck;
  useEffect(() => {
    if (!stuck || open) return undefined;
    let t;
    const arm = () => { clearTimeout(t); t = setTimeout(() => { maxReact({ mood: 'thinking', gesture: 'think', text: stuck, ask: true, ms: 8000 }); off(); }, 40000); };
    const evs = ['pointerdown', 'input', 'scroll'];
    const off = () => evs.forEach((e) => window.removeEventListener(e, arm));
    evs.forEach((e) => window.addEventListener(e, arm, { passive: true }));
    arm();
    return () => { clearTimeout(t); off(); };
  }, [stuck, title, open]);

  return (
    <>
      <WordLens />
      {open && <Panel key={open.at} tab={tab} level={level} first={open.question} onClose={close} onOpen={onOpen} onLevel={onLevel} log={log} setLog={setLog} />}
    </>
  );
}

/** Small hint under English texts, so the feature gets discovered. */
export function TapHint() {
  return (
    <p className="flex items-center gap-1.5 text-[12px] font-semibold text-sub">
      <Lightbulb size={14} weight="fill" className="text-amber" /> Нажми на любое слово — Макс переведёт.
    </p>
  );
}
