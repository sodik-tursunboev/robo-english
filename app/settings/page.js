'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Eye } from '@/components/ui/icons';
import Max from '@/components/Max';
import { maxReact } from '@/lib/maxBus';

function Field({ label, hint, ...props }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-bold">{label}</span>
      <input className="input" {...props} />
      {hint && <span className="block text-[12px] text-sub">{hint}</span>}
    </label>
  );
}

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState('');
  const [newUser, setNewUser] = useState('');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [repeat, setRepeat] = useState('');
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // He's already logged in: prefill the login instead of making him retype it.
  useEffect(() => {
    try {
      const u = localStorage.getItem('robo_username') || '';
      setCurrentUser(u);
      setNewUser(u);
    } catch { /* storage blocked */ }
  }, []);

  const fail = (text) => { setError(text); maxReact({ mood: 'sad', ms: 2200 }); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    if (!currentUser.trim() || !currentPass || !newUser.trim() || !newPass) return fail('Заполни все поля.');
    if (newPass.length < 6) return fail('Новый пароль — минимум 6 символов.');
    if (newPass !== repeat) return fail('Новые пароли не совпадают.');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentUser: currentUser.trim(), currentPass, newUser: newUser.trim(), newPass }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Не удалось обновить. Попробуй ещё раз.');
      try { localStorage.setItem('robo_username', newUser.trim()); } catch {}
      setCurrentUser(newUser.trim());
      setMsg('Сохранено. В следующий раз входи с новым паролем.');
      setCurrentPass(''); setNewPass(''); setRepeat('');
      maxReact({ mood: 'happy', arm: 'cheer', ms: 2200 });
    } catch (err) {
      fail(err.message);
    } finally {
      setLoading(false);
    }
  };

  const type = show ? 'text' : 'password';

  return (
    <main className="max-w-md mx-auto min-h-screen px-4 py-5 space-y-4">
      <Link href="/" className="btn btn-outline btn-sm"><ArrowLeft size={16} weight="bold" /> Назад</Link>

      <form onSubmit={submit} className="card overflow-hidden" noValidate>
        <div className="player-card relative bg-ink text-white px-5 sm:px-6 pt-5 pb-4 min-h-[150px]">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">Настройки</p>
          <h1 className="h-display uppercase text-[28px] leading-none mt-2">Аккаунт</h1>
          <p className="text-[14px] text-white/70 mt-2 max-w-[200px]">Смени логин или пароль. Макс никому не скажет.</p>
          <div className="absolute right-2 bottom-0"><Max size={110} talk={false} /></div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <Field label="Текущий логин" value={currentUser} onChange={(e) => setCurrentUser(e.target.value)} autoCapitalize="none" autoComplete="username" />
          <Field label="Текущий пароль" type={type} value={currentPass} onChange={(e) => setCurrentPass(e.target.value)} autoComplete="current-password" />
          <div className="h-px bg-line" />
          <Field label="Новый логин" hint="Можно оставить как есть." value={newUser} onChange={(e) => setNewUser(e.target.value)} autoCapitalize="none" autoComplete="username" />
          <Field label="Новый пароль" hint="Минимум 6 символов." type={type} value={newPass} onChange={(e) => setNewPass(e.target.value)} autoComplete="new-password" />
          <Field label="Повтори новый пароль" type={type} value={repeat} onChange={(e) => setRepeat(e.target.value)} autoComplete="new-password" />

          <button type="button" onClick={() => setShow((v) => !v)} className="inline-flex items-center gap-1.5 text-[13px] font-bold text-brand">
            <Eye size={16} weight="bold" /> {show ? 'Скрыть пароли' : 'Показать пароли'}
          </button>

          {error && <p role="alert" className="rounded-2xl bg-bad-soft text-bad px-4 py-2.5 text-[14px] font-semibold">{error}</p>}
          {msg && <p role="status" className="rounded-2xl bg-good-soft text-good px-4 py-2.5 text-[14px] font-semibold flex items-center gap-2"><Check size={16} weight="bold" /> {msg}</p>}

          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </main>
  );
}
