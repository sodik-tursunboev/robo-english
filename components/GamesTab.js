'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Lightning, ArrowLeft, ArrowClockwise, Play, Backspace, BatteryHigh, Ear, PuzzlePiece, Timer, Check, X, SquaresFour, Scales } from './ui/icons';
import { MissionHero } from './ui/kit';
import Max from './Max';
import { maxReact } from '@/lib/maxBus';
import { speakEnglish, stopSpeaking } from '@/lib/speech';
import { logSession } from '@/lib/logSession';
import { wordPool, spellingPool, shuffle } from '@/lib/gameWords';

const GAMES = [
  { id: 'blitz', title: 'Блиц', sub: '45 секунд. Слово → перевод. Комбо умножает очки.', icon: Timer },
  { id: 'scramble', title: 'Собери слово', sub: 'Буквы перемешались. Верни их на место.', icon: PuzzlePiece },
  { id: 'savemax', title: 'Спаси Макса', sub: 'Угадай слово по буквам, пока у Макса не села батарейка.', icon: BatteryHigh },
  { id: 'dictation', title: 'Диктант', sub: 'Макс говорит — ты пишешь. Чистый слух.', icon: Ear },
  { id: 'pairs', title: 'Пары', sub: 'Карточки-перевёртыши: найди слово и перевод. Тренирует память.', icon: SquaresFour },
  { id: 'truefalse', title: 'Правда или ложь', sub: '60 секунд: перевод верный или фейк? Ошибка — минус 3 секунды.', icon: Scales },
];

const bestKey = (id) => `robo_best_${id}`;
const getBest = (id) => { try { return Number(localStorage.getItem(bestKey(id))) || 0; } catch { return 0; } };

/** Saves the record, logs the game for XP, makes Макс react. Returns true on a new record. */
function finishGame(id, score, total, level) {
  const best = getBest(id);
  const record = score > best;
  if (record) { try { localStorage.setItem(bestKey(id), String(score)); } catch { /* ignore */ } }
  logSession({ type: 'game', score, total, topic: id, level });
  maxReact(record && score > 0
    ? { mood: 'happy', arm: 'cheer', text: `Новый рекорд: ${score}! Записываю в историю.`, ms: 3200 }
    : score > 0
      ? { mood: 'happy', arm: 'wave', text: `${score} очков. Рекорд — ${best}. Реванш?`, ms: 3000 }
      : { mood: 'sad', text: 'Ноль. Макс делает вид, что не видел. Ещё раз?', ms: 3000 });
  return record;
}

function GameShell({ title, onExit, right, children }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button onClick={onExit} className="btn btn-outline btn-sm"><ArrowLeft size={16} weight="bold" /> Игры</button>
        <h3 className="h-display text-[15px] sm:text-[18px] flex-1 truncate">{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

function ResultPanel({ score, record, onAgain, label = 'очков' }) {
  return (
    <div className="player-card rounded-[24px] bg-ink text-white p-6 text-center space-y-3 animate-pop">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">{record ? 'Новый рекорд' : 'Финиш'}</p>
      <p className="h-display text-[56px] leading-none tabular-nums">{score}</p>
      <p className="text-[14px] text-white/60">{label}</p>
      <button onClick={onAgain} className="btn btn-lime"><ArrowClockwise size={18} weight="bold" /> Ещё раз</button>
    </div>
  );
}

/* ---------------- Блиц ---------------- */
function Blitz({ level, onExit }) {
  const pool = useMemo(() => wordPool(level), [level]);
  const [phase, setPhase] = useState('ready'); // ready | play | done
  const [time, setTime] = useState(45);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [q, setQ] = useState(null);
  const [flash, setFlash] = useState(null);
  const [record, setRecord] = useState(false);
  const scoreRef = useRef(0);

  const next = useCallback(() => {
    const word = pool[Math.floor(Math.random() * pool.length)];
    // Distinct meanings only: two words sharing a translation would give two "right" buttons.
    const wrong = [...new Set(shuffle(pool.filter((w) => w.ru !== word.ru)).map((w) => w.ru))].slice(0, 3);
    setQ({ word, options: shuffle([...wrong, word.ru]) });
  }, [pool]);

  const start = () => { scoreRef.current = 0; setScore(0); setCombo(0); setTime(45); setPhase('play'); next(); };

  useEffect(() => {
    if (phase !== 'play') return undefined;
    if (time <= 0) {
      setPhase('done');
      setRecord(finishGame('blitz', scoreRef.current, null, level));
      return undefined;
    }
    const t = setTimeout(() => setTime((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, time, level]);

  const answer = (opt) => {
    const hit = opt === q.word.ru;
    const nextCombo = hit ? combo + 1 : 0;
    const gain = hit ? 10 * Math.min(4, 1 + Math.floor(nextCombo / 3)) : 0;
    scoreRef.current += gain;
    setScore(scoreRef.current);
    setCombo(nextCombo);
    setFlash(hit ? 'good' : 'bad');
    if (hit && nextCombo > 0 && nextCombo % 5 === 0) maxReact({ mood: 'happy', arm: 'cheer', text: `Комбо ×${nextCombo}! Не останавливайся.`, ms: 1400 });
    setTimeout(() => setFlash(null), 250);
    next();
  };

  const mult = Math.min(4, 1 + Math.floor(combo / 3));

  return (
    <GameShell title="Блиц" onExit={onExit} right={phase === 'play' && <span className={`chip !h-8 !px-3 tabular-nums ${time <= 10 ? 'bg-bad text-white' : 'bg-ink text-lime'}`}><Timer size={15} weight="bold" /> {time}</span>}>
      {phase === 'ready' && (
        <div className="card p-6 text-center space-y-4">
          <p className="text-[15px] text-sub">Жми правильный перевод как можно быстрее. Три верных подряд — множитель растёт до ×4.</p>
          <button onClick={start} className="btn btn-primary"><Play size={18} weight="fill" /> Старт</button>
        </div>
      )}
      {phase === 'play' && q && (
        <div className={`card p-5 space-y-5 transition-colors ${flash === 'good' ? '!border-good' : flash === 'bad' ? '!border-bad' : ''}`}>
          <div className="flex items-center justify-between text-[13px] font-bold">
            <span className="tabular-nums">Очки: {score}</span>
            <span className={`chip ${mult > 1 ? 'bg-lime text-ink' : 'bg-mist text-sub'}`}><Lightning size={13} weight="fill" /> ×{mult}</span>
          </div>
          <p className="h-display text-[34px] text-center leading-tight break-words">{q.word.en}</p>
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((o) => (
              <button key={o} onClick={() => answer(o)} className="min-h-[56px] rounded-2xl border-[1.5px] border-line bg-white px-3 text-[15px] font-bold hover:border-ink active:scale-[0.97] transition">
                {o}
              </button>
            ))}
          </div>
        </div>
      )}
      {phase === 'done' && <ResultPanel score={score} record={record} onAgain={start} />}
    </GameShell>
  );
}

/* ---------------- Собери слово ---------------- */
const SCRAMBLE_ROUNDS = 6;

function Scramble({ level, onExit }) {
  const pool = useMemo(() => spellingPool(level, 3, 9), [level]);
  const [round, setRound] = useState(0);
  const [word, setWord] = useState(null);
  const [tiles, setTiles] = useState([]); // [{ ch, id, used }]
  const [built, setBuilt] = useState([]); // tile ids
  const [score, setScore] = useState(0);
  const [state, setState] = useState('play'); // play | right | wrong | done
  const [record, setRecord] = useState(false);
  const scoreRef = useRef(0);

  const deal = useCallback(() => {
    const w = pool[Math.floor(Math.random() * pool.length)];
    let letters = shuffle(w.en.toLowerCase().split(''));
    if (letters.join('') === w.en.toLowerCase() && w.en.length > 1) letters = letters.reverse();
    setWord(w);
    setTiles(letters.map((ch, id) => ({ ch, id })));
    setBuilt([]);
    setState('play');
  }, [pool]);

  useEffect(() => { deal(); }, [deal]);

  const restart = () => { scoreRef.current = 0; setScore(0); setRound(0); deal(); };

  const advance = () => {
    if (round + 1 >= SCRAMBLE_ROUNDS) {
      setState('done');
      setRecord(finishGame('scramble', scoreRef.current, SCRAMBLE_ROUNDS, level));
    } else {
      setRound((r) => r + 1);
      deal();
    }
  };

  const tap = (id) => {
    if (state !== 'play' || built.includes(id)) return;
    const nb = [...built, id];
    setBuilt(nb);
    if (nb.length === tiles.length) {
      const guess = nb.map((i) => tiles[i].ch).join('');
      if (guess === word.en.toLowerCase()) {
        scoreRef.current += 1; setScore(scoreRef.current); setState('right');
        speakEnglish(word.en);
        maxReact({ mood: 'happy', ms: 900 });
      } else {
        setState('wrong');
        maxReact({ mood: 'sad', ms: 900 });
      }
      setTimeout(advance, 1300);
    }
  };

  if (!word) return null;

  return (
    <GameShell title="Собери слово" onExit={onExit} right={state !== 'done' && <span className="chip bg-ink text-lime !h-8 !px-3 tabular-nums">{round + 1}/{SCRAMBLE_ROUNDS}</span>}>
      {state === 'done' ? (
        <ResultPanel score={score} record={record} onAgain={restart} label={`из ${SCRAMBLE_ROUNDS} слов`} />
      ) : (
        <div className="card p-5 space-y-5">
          <p className="text-center text-[15px] text-sub">Перевод: <b className="text-ink">{word.ru}</b></p>
          <div className={`min-h-[64px] flex flex-wrap justify-center gap-1.5 rounded-2xl p-2 border-2 border-dashed transition-colors ${state === 'right' ? 'border-good bg-good-soft' : state === 'wrong' ? 'border-bad bg-bad-soft' : 'border-line'}`}>
            {built.map((id) => (
              <span key={id} className="w-11 h-12 rounded-xl bg-ink text-white h-display text-[22px] flex items-center justify-center uppercase animate-pop">{tiles[id].ch}</span>
            ))}
          </div>
          {state === 'wrong' && <p className="text-center text-[14px] font-bold">Было: <span className="uppercase">{word.en}</span></p>}
          <div className="flex flex-wrap justify-center gap-1.5">
            {tiles.map((t) => (
              <button key={t.id} onClick={() => tap(t.id)} disabled={built.includes(t.id)} className="w-11 h-12 rounded-xl bg-white border-[1.5px] border-line h-display text-[22px] uppercase hover:border-ink disabled:opacity-20 active:scale-95 transition">
                {t.ch}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => setBuilt((b) => b.slice(0, -1))} disabled={!built.length || state !== 'play'} className="btn btn-soft flex-1"><Backspace size={18} weight="bold" /> Стереть</button>
            <button onClick={() => { setState('wrong'); setTimeout(advance, 1300); }} disabled={state !== 'play'} className="btn btn-outline flex-1">Сдаюсь</button>
          </div>
        </div>
      )}
    </GameShell>
  );
}

/* ---------------- Спаси Макса ---------------- */
const LIVES = 6;
const KEYS = 'qwertyuiopasdfghjklzxcvbnm'.split('');

function SaveMax({ level, onExit }) {
  const pool = useMemo(() => spellingPool(level, 4, 10), [level]);
  const [word, setWord] = useState(null);
  const [guessed, setGuessed] = useState([]);
  const [wins, setWins] = useState(0);
  const [state, setState] = useState('play'); // play | won | lost
  const [record, setRecord] = useState(false);

  const deal = useCallback(() => {
    setWord(pool[Math.floor(Math.random() * pool.length)]);
    setGuessed([]);
    setState('play');
  }, [pool]);

  useEffect(() => { deal(); }, [deal]);

  if (!word) return null;
  const target = word.en.toLowerCase();
  const wrong = guessed.filter((g) => !target.includes(g)).length;
  const battery = LIVES - wrong;

  const guess = (ch) => {
    if (state !== 'play' || guessed.includes(ch)) return;
    const ng = [...guessed, ch];
    setGuessed(ng);
    const solved = target.split('').every((c) => ng.includes(c));
    const dead = ng.filter((g) => !target.includes(g)).length >= LIVES;
    if (solved) {
      setState('won');
      setWins((w) => w + 1);
      speakEnglish(word.en);
      maxReact({ mood: 'happy', arm: 'cheer', text: 'Спасён! Заряд пошёл. Ты лучший.', ms: 2200 });
    } else if (dead) {
      setState('lost');
      setRecord(finishGame('savemax', wins, null, level));
      maxReact({ mood: 'sleepy', text: `Батарейка всё… Слово было «${word.en}».`, ms: 3000 });
    } else if (!target.includes(ch)) {
      maxReact({ mood: battery - 1 <= 2 ? 'surprised' : 'sad', ms: 700 });
    }
  };

  const restart = () => { setWins(0); setRecord(false); deal(); };

  return (
    <GameShell title="Спаси Макса" onExit={onExit} right={<span className="chip bg-ink text-lime !h-8 !px-3 tabular-nums">Спасено: {wins}</span>}>
      <div className="card p-5 space-y-5">
        <div className="flex items-center gap-4">
          <Max size={132} alive={false} talk={false} mood={state === 'won' ? 'happy' : state === 'lost' ? 'sleepy' : battery <= 2 ? 'surprised' : 'idle'} />
          <div className="flex-1 space-y-2">
            <p className="text-[13px] font-bold">Заряд Макса</p>
            <div className="flex gap-1">
              {Array.from({ length: LIVES }).map((_, i) => (
                <span key={i} className={`flex-1 h-5 rounded-md transition-colors ${i < battery ? (battery <= 2 ? 'bg-bad' : 'bg-lime') : 'bg-mist'}`} />
              ))}
            </div>
            <p className="text-[13px] text-sub">Подсказка: <b className="text-ink">{word.ru}</b></p>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {target.split('').map((c, i) => (
            <span key={i} className={`w-9 h-11 rounded-lg border-b-[3px] flex items-center justify-center h-display text-[22px] uppercase ${guessed.includes(c) ? 'border-ink' : state === 'lost' ? 'border-bad text-bad' : 'border-line text-transparent'}`}>
              {guessed.includes(c) || state === 'lost' ? c : '_'}
            </span>
          ))}
        </div>
        {state === 'play' ? (
          <div className="grid grid-cols-10 gap-1">
            {KEYS.map((k) => {
              const used = guessed.includes(k);
              const ok = used && target.includes(k);
              return (
                <button key={k} onClick={() => guess(k)} disabled={used} className={`h-10 rounded-lg text-[15px] font-bold uppercase transition-colors ${ok ? 'bg-good text-white' : used ? 'bg-mist text-ink/25' : 'bg-white border border-line hover:border-ink active:scale-95'}`}>
                  {k}
                </button>
              );
            })}
          </div>
        ) : state === 'won' ? (
          <button onClick={deal} className="btn btn-primary w-full"><Play size={18} weight="fill" /> Следующее слово</button>
        ) : (
          <ResultPanel score={wins} record={record} onAgain={restart} label="Макс спасён раз" />
        )}
      </div>
    </GameShell>
  );
}

/* ---------------- Диктант ---------------- */
const DICT_ROUNDS = 8;

function Dictation({ level, onExit }) {
  const pool = useMemo(() => spellingPool(level, 3, 10), [level]);
  const [round, setRound] = useState(0);
  const [word, setWord] = useState(null);
  const [value, setValue] = useState('');
  const [state, setState] = useState('play'); // play | right | wrong | done
  const [score, setScore] = useState(0);
  const [record, setRecord] = useState(false);
  const scoreRef = useRef(0);
  const inputRef = useRef(null);

  const deal = useCallback(() => {
    const w = pool[Math.floor(Math.random() * pool.length)];
    setWord(w); setValue(''); setState('play');
    setTimeout(() => { speakEnglish(w.en); inputRef.current?.focus(); }, 250);
  }, [pool]);

  useEffect(() => { deal(); return () => stopSpeaking(); }, [deal]);

  const restart = () => { scoreRef.current = 0; setScore(0); setRound(0); deal(); };

  const check = () => {
    if (state !== 'play' || !value.trim()) return;
    const hit = value.trim().toLowerCase() === word.en.toLowerCase();
    if (hit) { scoreRef.current += 1; setScore(scoreRef.current); }
    setState(hit ? 'right' : 'wrong');
    maxReact(hit ? { mood: 'happy', ms: 900 } : { mood: 'sad', ms: 900 });
  };

  const next = () => {
    if (round + 1 >= DICT_ROUNDS) {
      setState('done');
      setRecord(finishGame('dictation', scoreRef.current, DICT_ROUNDS, level));
    } else { setRound((r) => r + 1); deal(); }
  };

  if (!word) return null;

  return (
    <GameShell title="Диктант" onExit={onExit} right={state !== 'done' && <span className="chip bg-ink text-lime !h-8 !px-3 tabular-nums">{round + 1}/{DICT_ROUNDS}</span>}>
      {state === 'done' ? (
        <ResultPanel score={score} record={record} onAgain={restart} label={`из ${DICT_ROUNDS} слов`} />
      ) : (
        <div className="card p-5 space-y-4">
          <button onClick={() => speakEnglish(word.en)} className="mx-auto w-20 h-20 rounded-3xl bg-ink text-lime flex items-center justify-center active:scale-95 transition-transform" aria-label="Повторить слово">
            <Ear size={36} weight="bold" />
          </button>
          <p className="text-center text-[13px] text-sub">Нажми, чтобы послушать ещё раз</p>
          <input
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (state === 'play' ? check() : next())}
            disabled={state !== 'play'}
            placeholder="Пиши, что слышишь…"
            autoCapitalize="none" autoCorrect="off" spellCheck={false}
            className="input text-center text-[20px] font-bold"
          />
          {state !== 'play' && (
            <div className={`rounded-2xl px-4 py-3 flex items-center gap-3 animate-pop ${state === 'right' ? 'bg-good-soft' : 'bg-bad-soft'}`}>
              {state === 'right' ? <Check size={22} weight="bold" className="text-good" /> : <X size={22} weight="bold" className="text-bad" />}
              <p className="flex-1 text-[15px]"><b>{word.en}</b> — {word.ru}</p>
            </div>
          )}
          {state === 'play'
            ? <button onClick={check} disabled={!value.trim()} className="btn btn-primary w-full">Проверить</button>
            : <button onClick={next} className="btn btn-primary w-full">Дальше</button>}
        </div>
      )}
    </GameShell>
  );
}

/* ---------------- Hub ---------------- */
/* ---------------- Пары (memory) ---------------- */
const PAIRS = 6;

function Pairs({ level, onExit }) {
  const pool = useMemo(() => wordPool(level), [level]);
  const [cards, setCards] = useState([]);
  const [open, setOpen] = useState([]);      // indexes currently face-up (max 2)
  const [found, setFound] = useState([]);    // pair ids solved
  const [moves, setMoves] = useState(0);
  const [phase, setPhase] = useState('play');
  const [score, setScore] = useState(0);
  const [record, setRecord] = useState(false);
  const busy = useRef(false);

  const deal = useCallback(() => {
    const picked = [];
    const usedRu = new Set();
    for (const w of shuffle(pool)) {
      if (usedRu.has(w.ru)) continue;
      usedRu.add(w.ru);
      picked.push(w);
      if (picked.length === PAIRS) break;
    }
    setCards(shuffle(picked.flatMap((w, i) => [{ pair: i, text: w.en, lang: 'en' }, { pair: i, text: w.ru, lang: 'ru' }])));
    setOpen([]); setFound([]); setMoves(0); setPhase('play'); busy.current = false;
  }, [pool]);

  useEffect(() => { deal(); }, [deal]);

  const flip = (i) => {
    if (busy.current || open.includes(i) || found.includes(cards[i].pair)) return;
    if (cards[i].lang === 'en') speakEnglish(cards[i].text);
    const now = [...open, i];
    setOpen(now);
    if (now.length < 2) return;
    const m = moves + 1;
    setMoves(m);
    const [a, b] = now.map((k) => cards[k]);
    if (a.pair === b.pair) {
      const f = [...found, a.pair];
      setFound(f);
      setOpen([]);
      if (f.length === PAIRS) {
        // 6 moves is perfect; every extra move costs 8 points.
        const sc = Math.max(10, 120 - (m - PAIRS) * 8);
        setScore(sc);
        setPhase('done');
        setRecord(finishGame('pairs', sc, PAIRS, level));
      } else if (f.length === 3) {
        maxReact({ mood: 'happy', arm: 'wave', text: 'Половина есть! Память как у компьютера.', ms: 1600 });
      }
    } else {
      busy.current = true;
      setTimeout(() => { setOpen([]); busy.current = false; }, 850);
    }
  };

  return (
    <GameShell title="Пары" onExit={onExit} right={phase === 'play' && <span className="chip !h-8 !px-3 bg-ink text-lime tabular-nums">Ходы: {moves}</span>}>
      {phase === 'play' && (
        <div className="card p-3 sm:p-4">
          <p className="text-[13px] text-sub mb-3 px-1">Найди пары «слово — перевод». Меньше ходов — больше очков.</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {cards.map((c, i) => {
              const up = open.includes(i) || found.includes(c.pair);
              const done = found.includes(c.pair);
              return (
                <button
                  key={i}
                  onClick={() => flip(i)}
                  aria-label={up ? c.text : 'Закрытая карта'}
                  className={`aspect-[4/3] rounded-2xl px-1.5 [overflow-wrap:anywhere] text-[13px] sm:text-[14px] font-bold leading-tight transition-all duration-200 active:scale-95 ${
                    done ? 'bg-good-soft text-good border-[1.5px] border-good/40'
                      : up ? (c.lang === 'en' ? 'bg-ink text-lime' : 'bg-brand text-white')
                        : 'player-card bg-ink text-white/30 hover:text-white/60'}`}
                >
                  {up ? c.text : <SquaresFour size={22} weight="fill" className="mx-auto" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {phase === 'done' && <ResultPanel score={score} record={record} onAgain={deal} label={`очков · ${moves} ходов`} />}
    </GameShell>
  );
}

/* ---------------- Правда или ложь ---------------- */
const TF_TIME = 60;

function TrueFalse({ level, onExit }) {
  const pool = useMemo(() => wordPool(level), [level]);
  const [phase, setPhase] = useState('ready');
  const [time, setTime] = useState(TF_TIME);
  const [q, setQ] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState(null);
  const [record, setRecord] = useState(false);
  const scoreRef = useRef(0);

  const next = useCallback(() => {
    const word = pool[Math.floor(Math.random() * pool.length)];
    const truth = Math.random() < 0.5;
    let shown = word.ru;
    if (!truth) {
      const others = pool.filter((w) => w.ru !== word.ru);
      shown = others[Math.floor(Math.random() * others.length)].ru;
    }
    setQ({ en: word.en, ru: word.ru, shown, truth });
  }, [pool]);

  const start = () => { scoreRef.current = 0; setScore(0); setStreak(0); setTime(TF_TIME); setPhase('play'); next(); };

  useEffect(() => {
    if (phase !== 'play') return undefined;
    if (time <= 0) {
      setPhase('done');
      setRecord(finishGame('truefalse', scoreRef.current, null, level));
      return undefined;
    }
    const t = setTimeout(() => setTime((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, time, level]);

  const answer = useCallback((saysTrue) => {
    if (phase !== 'play' || !q) return;
    const hit = saysTrue === q.truth;
    const s = hit ? streak + 1 : 0;
    setStreak(s);
    if (hit) {
      scoreRef.current += 10 + Math.min(20, s * 2); // streak bonus up to +20
      setScore(scoreRef.current);
      if (s > 0 && s % 7 === 0) maxReact({ mood: 'happy', arm: 'cheer', text: `${s} подряд! Ты читаешь мои мысли.`, ms: 1400 });
    } else {
      setTime((v) => Math.max(0, v - 3)); // a miss costs 3 seconds
      maxReact({ mood: 'surprised', text: `«${q.en}» — это «${q.ru}».`, ms: 1600 });
    }
    setFlash(hit ? 'good' : 'bad');
    setTimeout(() => setFlash(null), 220);
    next();
  }, [phase, q, streak, next]);

  // Arrow keys on a laptop: ← ложь, → правда.
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') answer(true);
      if (e.key === 'ArrowLeft') answer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answer]);

  return (
    <GameShell title="Правда или ложь" onExit={onExit} right={phase === 'play' && <span className={`chip !h-8 !px-3 tabular-nums ${time <= 10 ? 'bg-bad text-white' : 'bg-ink text-lime'}`}><Timer size={15} weight="bold" /> {time}</span>}>
      {phase === 'ready' && (
        <div className="card p-6 text-center space-y-4">
          <p className="text-[15px] text-sub">Перевод верный? Жми «Правда» или «Ложь». Серия даёт бонус, ошибка отнимает 3 секунды. На ноуте — стрелки ← →.</p>
          <button onClick={start} className="btn btn-primary"><Play size={18} weight="fill" /> Старт</button>
        </div>
      )}
      {phase === 'play' && q && (
        <div className={`card p-5 space-y-5 transition-colors ${flash === 'good' ? '!border-good' : flash === 'bad' ? '!border-bad' : ''}`}>
          <div className="flex items-center justify-between text-[13px] font-bold">
            <span className="tabular-nums">Очки: {score}</span>
            <span className={`chip ${streak >= 3 ? 'bg-lime text-ink' : 'bg-mist text-sub'}`}><Lightning size={13} weight="fill" /> серия {streak}</span>
          </div>
          <div className="text-center space-y-2 py-2">
            <p className="h-display text-[32px] leading-tight break-words">{q.en}</p>
            <p className="text-[13px] font-bold text-sub">=</p>
            <p className="text-[22px] font-extrabold text-brand break-words">{q.shown}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => answer(false)} className="min-h-[64px] rounded-2xl bg-bad-soft text-bad text-[17px] font-extrabold active:scale-[0.97] transition flex items-center justify-center gap-2"><X size={20} weight="bold" /> Ложь</button>
            <button onClick={() => answer(true)} className="min-h-[64px] rounded-2xl bg-good-soft text-good text-[17px] font-extrabold active:scale-[0.97] transition flex items-center justify-center gap-2"><Check size={20} weight="bold" /> Правда</button>
          </div>
        </div>
      )}
      {phase === 'done' && <ResultPanel score={score} record={record} onAgain={start} />}
    </GameShell>
  );
}

export default function GamesTab({ level }) {
  const [game, setGame] = useState(null);
  const [bests, setBests] = useState({});

  useEffect(() => {
    if (!game) setBests(Object.fromEntries(GAMES.map((g) => [g.id, getBest(g.id)])));
  }, [game]);

  const exit = () => { stopSpeaking(); setGame(null); };
  const props = { level, onExit: exit };

  return (
    <div className="space-y-4">
      {!game && (
        <>
          <MissionHero n={8} code="ИГР" title="Игровая" sub={`6 игр, слова уровня ${level}. Без лимитов и без ИИ — работают всегда.`} />
          <div className="grid sm:grid-cols-2 gap-2.5">
            {GAMES.map((g) => (
              <button key={g.id} onClick={() => setGame(g.id)} className="group card !rounded-[20px] p-4 flex items-center gap-3.5 text-left hover:border-ink transition-colors">
                <span className="w-12 h-12 rounded-[14px] bg-ink text-lime flex items-center justify-center shrink-0 group-hover:rotate-[-6deg] transition-transform"><g.icon size={24} weight="bold" /></span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[16px] font-extrabold">{g.title}</span>
                  <span className="block text-[13px] text-sub leading-snug">{g.sub}</span>
                </span>
                <span className="text-right leading-none shrink-0">
                  <span className="block h-display text-[16px] tabular-nums">{bests[g.id] || 0}</span>
                  <span className="text-[9px] font-bold tracking-[0.14em] text-sub">РЕКОРД</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {game === 'blitz' && <Blitz {...props} />}
      {game === 'scramble' && <Scramble {...props} />}
      {game === 'savemax' && <SaveMax {...props} />}
      {game === 'dictation' && <Dictation {...props} />}
      {game === 'pairs' && <Pairs {...props} />}
      {game === 'truefalse' && <TrueFalse {...props} />}
    </div>
  );
}
