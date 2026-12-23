'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { tapLine, touchLine } from '@/lib/maxBrain';
import { askMax, isSpeaking } from '@/lib/maxBus';

/*
 * Макс — the app's robot companion, live in 3D (lib/max3d).
 *
 * A still picture of the same robot (public/max) shows until the 3D engine
 * has loaded, and stays if the device has no WebGL.
 *
 * "Alive" instances look at the pointer / finger / field you're typing in,
 * type along, doze off when you're away, can be petted, tickled, high-fived
 * and spun, move their mouth with the English audio, and react to app events
 * sent through lib/maxBus.js.
 */

const RATIO = 1.244; // height / width of the full-body box
// Must match BLEED in lib/max3d/stage.js: the picture is bigger than its box
// so raised arms and jumps are never cut off.
const BLEED = {
  full: { left: '-50%', width: '200%', top: '-30%', height: '139%' },
  head: { left: 0, width: '100%', top: 0, height: '100%' },
};
const IDLE_MS = 90000;
const ARM = { wave: 'wave', cheer: 'cheer', point: 'point' };
const STILLS = ['idle', 'happy', 'sad', 'thinking', 'listening', 'talking', 'surprised', 'sleepy', 'love'];
const STILL_FOR = { wink: 'happy', proud: 'happy', star: 'happy', dizzy: 'surprised' };
const still = (crop, mood) => {
  const m = STILL_FOR[mood] || (STILLS.includes(mood) ? mood : 'idle');
  return `/max/${crop}-${m}.webp`;
};
const rand = (a, b) => a + Math.random() * (b - a);

export default function Max({
  size = 160,
  crop = 'full',
  alive = true,
  talk = true,
  mood: moodProp,
  className = '',
  bubbleAlign = 'right',
  onTap,
  label = 'Макс',
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const api = useRef(null);
  const timers = useRef({});
  const focusEl = useRef(null);
  const press = useRef(null);
  const [ready, setReady] = useState(false);
  const [reaction, setReaction] = useState(null); // mood name
  const [bubble, setBubble] = useState(null); // { text, ask }
  const [asleep, setAsleep] = useState(false);
  const [chatty, setChatty] = useState(false); // mouth moves with the bubble
  const [speech, setSpeech] = useState(false); // … or with English audio

  const mood = moodProp || reaction || (speech ? 'talking' : asleep ? 'sleepy' : 'idle');

  // ---- 3D ----
  useEffect(() => {
    let gone = false;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    import('@/lib/max3d/stage')
      .then(({ mountMax }) => {
        if (gone || !canvasRef.current) return;
        api.current = mountMax(canvasRef.current, {
          crop, calm,
          onReady: () => !gone && setReady(true),
          onLost: () => { api.current = null; if (!gone) setReady(false); },
        });
        api.current.set({ mood: moodRef.current });
      })
      .catch(() => { /* no WebGL: the still picture stays */ });
    return () => { gone = true; api.current?.destroy(); api.current = null; };
  }, [crop]);

  const moodRef = useRef(mood);
  useEffect(() => { moodRef.current = mood; api.current?.set({ mood }); }, [mood]);
  useEffect(() => { api.current?.set({ talking: speech || chatty }); }, [speech, chatty]);

  const say = useCallback((text, ms = 3200, ask = false) => {
    if (!talk || !text) return;
    setBubble({ text, ask });
    setChatty(true);
    clearTimeout(timers.current.bubble);
    clearTimeout(timers.current.chatty);
    timers.current.bubble = setTimeout(() => setBubble(null), ms);
    timers.current.chatty = setTimeout(() => setChatty(false), Math.min(ms, 500 + text.length * 45));
  }, [talk]);

  const react = useCallback(({ mood: m, arm, gesture, text, ms = 2600, ask }) => {
    clearTimeout(timers.current.react);
    setReaction(m || 'idle');
    const move = gesture || ARM[arm] || (m === 'thinking' ? 'think' : null);
    if (move) api.current?.play(move, ms === 0 ? 1e6 : undefined);
    else api.current?.play('rest');
    if (text !== undefined) {
      if (text) say(text, Math.max(ms, 2600), ask);
      else setBubble(null);
    }
    if (ms > 0) timers.current.react = setTimeout(() => setReaction(null), ms);
  }, [say]);

  // ---- Senses: pointer, focus, typing, scrolling, time away ----
  useEffect(() => {
    if (!alive) return undefined;
    let frame = 0;
    let pending = null;
    let typedAt = 0;
    let lastY = window.scrollY;
    const aimAt = (px, py) => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r) return;
      const dx = px - (r.left + r.width / 2);
      const dy = py - (r.top + r.height * (crop === 'head' ? 0.5 : 0.27));
      const d = Math.max(1, Math.hypot(dx, dy));
      const k = Math.min(1, d / 240);
      api.current?.set({ look: { x: (dx / d) * k, y: (dy / d) * k } });
    };
    const wake = () => {
      clearTimeout(timers.current.idle);
      setAsleep((was) => {
        if (was) setTimeout(() => react({ mood: 'surprised', gesture: 'wave', text: 'О, ты вернулся! Продолжим?', ms: 2400 }), 0);
        return false;
      });
      timers.current.idle = setTimeout(() => {
        if (isSpeaking() || moodRef.current === 'listening') { wake(); return; }
        setAsleep(true);
        say('Zzz… Никита, ты тут?', 4000);
      }, IDLE_MS);
    };
    const onMove = (e) => {
      const p = e.touches ? e.touches[0] : e;
      if (!p) return;
      pending = { x: p.clientX, y: p.clientY };
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (pending && !focusEl.current) aimAt(pending.x, pending.y);
        });
      }
      wake();
    };
    const onDown = (e) => {
      onMove(e);
      aimAt(e.clientX, e.clientY);
      // He notices what gets pressed.
      const btn = e.target.closest?.('button, a');
      if (btn && !wrapRef.current?.contains(btn) && Math.random() < 0.3) api.current?.play('nod');
    };
    const lookAtField = (wobble = 0) => {
      const r = focusEl.current?.getBoundingClientRect();
      if (r) aimAt(r.left + Math.min(r.width, 260) / 2 + rand(-wobble, wobble), r.top + r.height / 2);
    };
    const onFocus = (e) => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '')) { focusEl.current = e.target; lookAtField(); }
    };
    const onBlur = () => { focusEl.current = null; };
    const onInput = () => {
      wake();
      if (!focusEl.current) return;
      lookAtField(40);
      const now = Date.now();
      if (now - typedAt > 1000) { typedAt = now; api.current?.play('type', 1.3); }
    };
    const onScroll = () => {
      const d = window.scrollY - lastY;
      lastY = window.scrollY;
      if (Math.abs(d) > 14) api.current?.set({ look: { x: 0, y: d > 0 ? 0.9 : -0.8 } });
      wake();
    };
    const onHide = () => {
      if (!document.hidden) { wake(); if (Date.now() - (timers.current.left || Date.now()) > 20000) react({ mood: 'happy', gesture: 'wave', text: 'Я тут, место держал.', ms: 2400 }); }
      else timers.current.left = Date.now();
    };
    const opt = { passive: true };
    window.addEventListener('pointermove', onMove, opt);
    window.addEventListener('pointerdown', onDown, opt);
    window.addEventListener('scroll', onScroll, opt);
    window.addEventListener('focusin', onFocus);
    window.addEventListener('focusout', onBlur);
    window.addEventListener('input', onInput);
    document.addEventListener('visibilitychange', onHide);
    wake();
    const ts = timers.current;
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(ts.idle);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('focusin', onFocus);
      window.removeEventListener('focusout', onBlur);
      window.removeEventListener('input', onInput);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [alive, crop, react, say]);

  // Little idle life between events
  useEffect(() => {
    if (!alive) return undefined;
    let t;
    const loop = () => {
      t = setTimeout(() => {
        const busy = moodRef.current !== 'idle' || focusEl.current || press.current;
        if (!busy) {
          const roll = Math.random();
          if (roll < 0.1) react({ mood: 'wink', ms: 900 });
          else if (roll < 0.18) react({ mood: 'idle', gesture: 'wave', ms: 1600 });
          else if (roll < 0.24) react({ mood: 'happy', gesture: 'hop', ms: 900 });
          else if (roll < 0.3) react({ mood: 'proud', gesture: 'hips', ms: 2200 });
          else if (roll < 0.65) api.current?.set({ look: { x: rand(-0.9, 0.9), y: rand(-0.5, 0.4) } });
        }
        loop();
      }, rand(5000, 9500));
    };
    loop();
    return () => clearTimeout(t);
  }, [alive, react]);

  // App events and English audio
  useEffect(() => {
    if (!alive) return undefined;
    const on = (e) => react(e.detail || {});
    const onSpeech = (e) => setSpeech(e.detail.on);
    setSpeech(isSpeaking());
    window.addEventListener('max:react', on);
    window.addEventListener('max:speech', onSpeech);
    return () => {
      window.removeEventListener('max:react', on);
      window.removeEventListener('max:speech', onSpeech);
    };
  }, [alive, react]);

  useEffect(() => { const ts = timers.current; return () => Object.values(ts).forEach(clearTimeout); }, []);

  // ---- Touching him ----
  const onPointerDown = (e) => {
    if (!alive || e.button > 0) return;
    press.current = { x: e.clientX, id: e.pointerId, moved: 0, held: false };
    timers.current.hold = setTimeout(() => {
      const pr = press.current;
      if (!pr || pr.moved > 6) return;
      pr.held = true;
      react({ mood: 'love', gesture: 'giggle', text: 'Мррр… то есть бип. Приятно.', ms: 2400 });
    }, 550);
  };
  const onPointerMove = (e) => {
    const pr = press.current;
    if (!pr) return;
    const dx = e.clientX - pr.x;
    pr.moved += Math.abs(dx);
    pr.x = e.clientX;
    if (pr.moved > 6 && !pr.held) {
      try { e.currentTarget.setPointerCapture(pr.id); } catch { /* pointer already gone */ }
      api.current?.drag(dx * (1.9 / size));
    }
  };
  const release = () => {
    const pr = press.current;
    press.current = null;
    clearTimeout(timers.current.hold);
    if (!pr || (pr.moved <= 6 && !pr.held)) return;
    timers.current.noClick = Date.now();
    if (pr.held) return;
    const speed = api.current?.drop() || 0;
    if (speed > 9 || pr.moved > size * 3.5) react({ mood: 'dizzy', gesture: 'shrug', text: 'Воу-воу! У меня гироскоп не казённый.', ms: 2800 });
  };
  const onClick = (e) => {
    if (!alive || Date.now() - (timers.current.noClick || 0) < 350) return;
    if (onTap) { react({ mood: 'happy', gesture: 'hop', ms: 900 }); onTap(); return; }
    const part = e.detail ? api.current?.partAt(e.clientX, e.clientY) : null;
    // Touching a part of him answers for that part; every other tap he's smart.
    const line = touchLine(part) || tapLine();
    react({ mood: line.mood || 'happy', gesture: line.gesture || 'wave', ms: 2200 });
    say(line.text, 5200);
  };

  const height = crop === 'head' ? size : size * RATIO;
  const bubblePos = bubbleAlign === 'under' ? 'top-[94%] right-[18%] rounded-tr-md'
    : bubbleAlign === 'belowLeft' ? 'top-[114%] left-0 rounded-tl-md' : bubbleAlign === 'below' ? 'top-[114%] right-0 rounded-tr-md'
      : `bottom-[92%] ${bubbleAlign === 'right' ? 'right-[38%] rounded-br-md' : 'left-[38%] rounded-bl-md'}`;
  const bubbleCls = `absolute z-40 w-max max-w-[220px] text-left bg-white text-ink text-[13px] font-semibold leading-snug rounded-2xl px-3.5 py-2.5 shadow-lift border border-line animate-pop ${bubblePos}`;
  const layer = { position: 'absolute', maxWidth: 'none', ...BLEED[crop] };

  return (
    <div ref={wrapRef} className={`relative inline-block ${className}`} style={{ width: size, height }}>
      {talk && bubble && (bubble.ask
        ? <button type="button" role="status" className={`${bubbleCls} !border-ink`} onClick={() => { setBubble(null); askMax(bubble.ask === true ? undefined : bubble.ask); }}>{bubble.text}</button>
        : <div className={`${bubbleCls} pointer-events-none`} role="status">{bubble.text}</div>)}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!ready && <img src={still(crop, mood)} alt="" draggable={false} className="pointer-events-none select-none" style={layer} />}
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none" style={{ ...layer, opacity: ready ? 1 : 0 }} />
      <button
        type="button"
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => press.current && e.preventDefault()}
        tabIndex={alive ? 0 : -1}
        aria-label={label}
        style={{ touchAction: 'pan-y', WebkitTouchCallout: 'none' }}
        className={`absolute inset-0 select-none ${alive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default pointer-events-none'}`}
      />
    </div>
  );
}

/** Round head avatar. alive=false (lists) is a plain picture of the same robot. */
export function MaxAvatar({ size = 40, alive = false, mood, className = '', ring = 'bg-mist' }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 ${ring} ${className}`} style={{ width: size, height: size }}>
      {alive
        ? <Max size={size} crop="head" talk={false} mood={mood} />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={still('head', mood || 'idle')} alt="" width={size} height={size} draggable={false} className="select-none" />}
    </span>
  );
}
