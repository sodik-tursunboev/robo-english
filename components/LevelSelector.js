'use client';

import { useEffect, useState } from 'react';
import { LEVELS, getStoredLevel, setStoredLevel } from '@/lib/level';
import { RANKS } from '@/lib/progress';
import { TONES } from './ui/kit';
import { CaretDown, Check } from './ui/icons';

export default function LevelSelector({ value, onChange }) {
  const [level, setLevel] = useState('A1');
  const [open, setOpen] = useState(false);

  // `value` keeps this in step when Макс changes the level.
  useEffect(() => { setLevel(getStoredLevel()); }, [value]);

  const choose = (id) => {
    setLevel(id);
    setStoredLevel(id);
    setOpen(false);
    onChange?.(id);
  };

  const t = TONES[RANKS[level].tone];

  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} className="btn btn-outline btn-sm !pl-1.5 !pr-3" aria-haspopup="listbox" aria-expanded={open}>
        <span className={`h-6 px-2 rounded-full inline-flex items-center text-[12px] font-bold ${t.soft} ${t.fg}`}>{level}</span>
        <span className="hidden sm:inline text-[13px]">{RANKS[level].name}</span>
        <CaretDown size={14} weight="bold" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div role="listbox" className="absolute right-0 mt-2 w-64 bg-white rounded-3xl border border-line shadow-lift p-2 z-40 animate-pop origin-top-right">
            <p className="eyebrow px-3 pt-2 pb-1.5">Уровень</p>
            {LEVELS.map((l) => {
              const r = RANKS[l.id];
              const tone = TONES[r.tone];
              const active = l.id === level;
              return (
                <button
                  key={l.id}
                  role="option"
                  aria-selected={active}
                  onClick={() => choose(l.id)}
                  className={`w-full flex items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors ${active ? 'bg-mist' : 'hover:bg-mist'}`}
                >
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center h-display text-[13px] ${tone.soft} ${tone.fg}`}>{l.label}</span>
                  <span className="flex-1">
                    <span className="block text-[14px] font-bold leading-tight">{r.name}</span>
                    <span className="block text-[12px] text-sub">{l.ru}</span>
                  </span>
                  {active && <Check size={18} weight="bold" className="text-brand" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
