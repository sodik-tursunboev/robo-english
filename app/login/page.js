'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LockSimple, User, ArrowClockwise, ArrowRight } from '@/components/ui/icons';
import Max from '@/components/Max';
import { maxReact } from '@/lib/maxBus';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [remembered, setRemembered] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('robo_username');
    if (stored) {
      setUsername(stored);
      setRemembered(true);
    }
  }, []);

  const switchUser = () => {
    setRemembered(false);
    setUsername('');
    setError('');
  };

  const submit = async () => {
    if (!username || !password || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || (res.status >= 500 ? 'Сервер не отвечает. Попробуй через минуту.' : 'Неверное имя пользователя или пароль.'));
      localStorage.setItem('robo_username', data.username || username);
      maxReact({ mood: 'happy', arm: 'cheer', ms: 1500 });
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err.message);
      maxReact({ mood: 'sad', ms: 2400 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] card overflow-hidden animate-pop">
        <div className="player-card relative h-60 bg-ink overflow-hidden">
          <div className="absolute left-6 top-6 z-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">Игрок 1</p>
            <p className="h-display uppercase text-white text-[22px] leading-[1.05] mt-2">Robo<br /><span className="text-lime">English</span></p>
            <p className="text-[12px] font-semibold text-white/50 mt-2">A1 → B2 · английский</p>
          </div>
          <div className="absolute right-1 top-14"><Max size={136} talk={false} /></div>
        </div>

        <div className="p-6 space-y-3">
          <div className="pb-1">
            <h1 className="text-[20px] font-extrabold">
              {remembered ? `С возвращением, ${username}` : 'Кто идёт?'}
            </h1>
            <p className="text-[14px] text-sub">{remembered ? 'Пароль — и погнали. Макс уже размялся.' : 'Здесь пускают только своих. Докажи.'}</p>
          </div>

          {!remembered && (
            <label className="relative block">
              <User size={18} className="text-sub absolute left-4 top-1/2 -translate-y-1/2" />
              <input value={username} onChange={(e) => setUsername(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Логин" className="input pl-11" autoCapitalize="none" autoComplete="username" />
            </label>
          )}

          <label className="relative block">
            <LockSimple size={18} className="text-sub absolute left-4 top-1/2 -translate-y-1/2" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Пароль" autoFocus={remembered} className="input pl-11" autoComplete="current-password" />
          </label>

          {error && <p className="rounded-2xl bg-bad-soft text-bad px-4 py-2.5 text-[14px] font-semibold">{error}</p>}

          <button onClick={submit} disabled={loading} className="btn btn-primary w-full">
            {loading ? 'Входим…' : <>Войти <ArrowRight size={18} weight="bold" /></>}
          </button>

          {remembered && (
            <button onClick={switchUser} className="flex items-center gap-1.5 mx-auto text-[13px] font-semibold text-sub hover:text-ink pt-1">
              <ArrowClockwise size={14} weight="bold" /> Не {username}? Сменить
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
