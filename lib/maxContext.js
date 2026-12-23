// What Макс can "see": each screen describes itself here, and the companion
// (components/MaxCompanion.js) uses it for hints, quick questions and nudges.
import { useEffect, useSyncExternalStore } from 'react';

let state = { screen: null, heroVisible: true };
const subs = new Set();
const update = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
const initial = state;

export const getScreen = () => state.screen;
export function useMaxContext() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

/**
 * Call from a screen: useMaxScreen({ kind, title, text, asks, stuck })
 *  text  – what is on screen, sent to the AI with his question
 *  asks  – quick questions: [{ label, ask }] or [{ label, react }]
 *  stuck – line shown when he hasn't touched anything for a while
 */
export function useMaxScreen(screen) {
  const key = JSON.stringify(screen);
  useEffect(() => {
    const mine = JSON.parse(key);
    update({ screen: mine });
    return () => { if (state.screen === mine) update({ screen: null }); };
  }, [key]);
}

/** Tells the companion whether the big Макс is on screen right now. */
export function useHero(ref) {
  useEffect(() => {
    if (!ref.current) return undefined;
    const io = new IntersectionObserver(([e]) => update({ heroVisible: e.isIntersecting }), { rootMargin: '-90px 0px 0px 0px' });
    io.observe(ref.current);
    return () => { io.disconnect(); update({ heroVisible: false }); };
  }, [ref]);
}
