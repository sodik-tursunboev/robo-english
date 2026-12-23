'use client';

import { useEffect } from 'react';
import confetti from 'canvas-confetti';

// canvas-confetti (ISC) in the app palette.
export default function Confetti({ show }) {
  useEffect(() => {
    if (!show) return;
    const colors = ['#2B59FF', '#C5F542', '#0B0D12', '#FF6A13', '#7A5AF8'];
    const opts = { particleCount: 60, spread: 65, startVelocity: 42, scalar: 0.9, colors, disableForReducedMotion: true };
    confetti({ ...opts, angle: 60, origin: { x: 0, y: 0.75 } });
    confetti({ ...opts, angle: 120, origin: { x: 1, y: 0.75 } });
  }, [show]);
  return null;
}
