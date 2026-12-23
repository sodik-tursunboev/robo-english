'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowClockwise, LockSimple, DeviceMobile, DeviceTablet, Desktop, MapPin } from '@/components/ui/icons';
import { IconChip } from '@/components/ui/kit';

function deviceIcon(device) {
  if (device === 'Mobile') return DeviceMobile;
  if (device === 'Tablet') return DeviceTablet;
  return Desktop;
}

function formatWhen(iso) {
  const d = new Date(iso);
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === today) return `Сегодня, ${time}`;
  if (d.toDateString() === yesterday) return `Вчера, ${time}`;
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }) + `, ${time}`;
}

export default function LoginHistoryPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [logins, setLogins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [debugInfo, setDebugInfo] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/login-history?t=${Date.now()}`, { cache: 'no-store' });
      if (res.status === 401) { setUnlocked(false); setLoading(false); return; }
      const data = await res.json().catch(() => ({}));
      if (data.debug) setDebugInfo(data.debug);
      if (!res.ok) throw new Error(data.error);
      setLogins(data.logins || []);
      setUnlocked(true);
    } catch (err) {
      setError(err.message || 'Не удалось загрузить.');
    } finally {
      setLoading(false);
    }
  };

  const unlock = async () => {
    if (!pin.trim()) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/dev-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setPin('');
      await load();
    } catch (err) {
      setAuthError(err.message || 'Неверный PIN.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!unlocked) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-sm card p-6 text-center space-y-4">
          <div className="flex justify-center"><IconChip icon={LockSimple} tone="brand" size="lg" /></div>
          <h1 className="h-display text-[20px]">Доступ разработчика</h1>
          <p className="text-[14px] text-sub">Эта страница только для разработчика. Введи PIN.</p>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && unlock()} placeholder="PIN" className="input text-center tracking-[0.4em]" />
          {authError && <p className="text-[13px] text-bad font-semibold">{authError}</p>}
          <button onClick={unlock} disabled={authLoading} className="btn btn-primary w-full">{authLoading ? 'Проверяем…' : 'Войти'}</button>
          <Link href="/" className="block text-[13px] font-semibold text-sub hover:text-ink">← Назад в приложение</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-2xl mx-auto min-h-screen px-4 py-5 space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/" className="btn btn-outline btn-sm"><ArrowLeft size={16} weight="bold" /> Назад</Link>
        <button onClick={load} className="btn btn-outline btn-sm btn-icon" aria-label="Обновить">
          <ArrowClockwise size={16} weight="bold" className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="card p-5 space-y-1">
        <h1 className="h-display text-[22px]">История входов</h1>
        <p className="text-[14px] text-sub">Каждый визит — когда, откуда и с какого устройства.</p>
        {error && <p className="text-[13px] text-bad font-semibold pt-1">{error}</p>}
      </div>

      {debugInfo && (
        <div className="bg-ink text-lime rounded-2xl text-[11px] font-mono px-4 py-3 space-y-1 break-all">
          <p>service key: {debugInfo.serviceKey ? 'yes' : 'no (anon fallback)'}</p>
          <p>rows: {debugInfo.rowsReturned}</p>
          <p>fetched: {debugInfo.fetchedAt}</p>
        </div>
      )}

      <div className="card divide-y divide-line overflow-hidden">
        {loading && <p className="text-[14px] text-sub text-center py-6">Загрузка…</p>}
        {!loading && logins.length === 0 && <p className="text-[14px] text-sub text-center py-6">Пока нет записей — они появятся автоматически.</p>}
        {logins.map((l) => {
          const Icon = deviceIcon(l.device);
          return (
            <div key={l.id} className="px-4 py-3 flex items-center gap-3">
              <IconChip icon={Icon} tone="brand" size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold">{formatWhen(l.created_at)}</p>
                <p className="text-[12px] text-sub">{l.browser || '—'} · {l.os || '—'} · {l.device || '—'}</p>
              </div>
              {(l.city || l.country) && (
                <div className="flex items-center gap-1 text-[12px] text-sub shrink-0">
                  <MapPin size={14} weight="fill" /> {[l.city, l.country].filter(Boolean).join(', ')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
