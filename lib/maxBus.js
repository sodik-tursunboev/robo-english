// Tiny event bus so any screen can make Макс react.
//   maxReact({ mood: 'happy', text: 'Yes!', ms: 2500, arm: 'wave' })
// mood: idle | happy | sad | thinking | listening | talking | surprised | sleepy
//       | wink | proud | love | star | dizzy
// arm:  rest | wave | cheer | point   (kept short on purpose; see `gesture`)
// gesture: an exact move from lib/max3d/stage.js (dance, flex, clap, hop, …)
// ask: the speech bubble becomes a button that opens the "ask Макс" panel
// ms: how long the reaction lasts (0 = until the next reaction / maxCalm()).

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// He remembers how it's going: wins in a row make him wilder, misses in a row
// make him gentler. Counted here so every robot on screen agrees.
let wins = 0;
let misses = 0;

function enrich(d) {
  if (d.gesture || d.ms === 0) return d;
  if (d.arm === 'cheer') {
    wins += 1; misses = 0;
    const gesture = wins >= 5 ? pick(['dance', 'spin']) : wins >= 3 ? pick(['flex', 'dance', 'cheer']) : pick(['cheer', 'clap', 'cheer', 'flex']);
    const mood = wins >= 3 && d.mood === 'happy' ? 'star' : d.mood;
    return { ...d, gesture, mood, ms: d.ms ?? 2600 };
  }
  if (d.mood === 'happy' && !d.arm) return { ...d, gesture: pick(['nod', 'hop', 'clap']) };
  if (d.mood === 'sad') {
    misses += 1; wins = 0;
    if (misses === 3) {
      misses = 0;
      return { ...d, mood: 'love', gesture: 'clap', text: d.text || 'Эй, ошибаться нормально. Я в тебя верю.', ms: Math.max(d.ms || 0, 2600) };
    }
    return { ...d, gesture: pick(['slump', 'shake', 'shrug']) };
  }
  if (d.mood === 'surprised' && !d.arm) return { ...d, gesture: 'hop' };
  if (d.mood === 'listening') return { ...d, gesture: 'hear' };
  return d;
}

export function maxReact(detail) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('max:react', { detail: enrich(detail || {}) }));
}

export function maxCalm() {
  maxReact({ mood: 'idle', text: null, ms: 1, arm: 'rest' });
}

/** Opens the "ask Макс" panel, optionally with a question already sent. */
export function askMax(question) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('max:ask', { detail: { question } }));
}

// Speech state, so his mouth moves exactly while English audio is playing.
let speaking = false;
export function setSpeaking(on) {
  if (speaking === on || typeof window === 'undefined') return;
  speaking = on;
  window.dispatchEvent(new CustomEvent('max:speech', { detail: { on } }));
}
export const isSpeaking = () => speaking;
