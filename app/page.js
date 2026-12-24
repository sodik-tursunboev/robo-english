'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getStoredLevel, setStoredLevel } from '@/lib/level';
import { useStats } from '@/lib/useStats';
import { ArrowLeft, GearSix, SignOut, X } from '@/components/ui/icons';
import Max from '@/components/Max';
import { maxReact } from '@/lib/maxBus';
import { setMaxContext } from '@/lib/maxBrain';
import { stopSpeaking } from '@/lib/speech';
import MaxCompanion, { MaxButton } from '@/components/MaxCompanion';
import LevelSelector from '@/components/LevelSelector';
import { MISSIONS } from '@/components/DashboardTab';
import BasicsTab from '@/components/BasicsTab';
import ChatTab from '@/components/ChatTab';
import ReadingTab from '@/components/ReadingTab';
import ListeningTab from '@/components/ListeningTab';
import SpeakingTab from '@/components/SpeakingTab';
import WritingTab from '@/components/WritingTab';
import VocabTab from '@/components/VocabTab';
import GamesTab from '@/components/GamesTab';

// Browser only: the tip, weekdays and lesson of the day come from today's date,
// and a page prepared at build time would carry the date of the build.
const DashboardTab = dynamic(() => import('@/components/DashboardTab'), { ssr: false, loading: () => <div className="min-h-screen" /> });

const HINTS = {
  basics: 'База — это фундамент. Начнём с алфавита?',
  reading: 'Выбери тему и жми «Создать». Я подготовлю текст.',
  listening: 'Надень наушники — будем тренировать уши.',
  speaking: 'Жми на микрофон и отвечай вслух. Я слушаю!',
  writing: 'Пиши смело — ошибки я помогу исправить.',
  vocab: 'Новые слова = новый XP. Погнали!',
  games: 'Выбирай игру. Предупреждаю: я в Блице непобедим.',
};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState('lobby');
  const [level, setLevel] = useState('A1');
  const [username, setUsername] = useState('Никита');
  const [showAbout, setShowAbout] = useState(false);
  const { stats, loading, error, reload } = useStats();
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('robo_username');
    if (stored) setUsername(stored);
    setLevel(getStoredLevel());
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    stopSpeaking(); // never keep talking over a screen you just left
    if (activeTab === 'lobby') reload();
    const hint = HINTS[activeTab];
    if (hint) {
      const t = setTimeout(() => maxReact({ mood: 'happy', arm: 'wave', text: hint, ms: 3200 }), 500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [activeTab, reload]);

  // Feed Max the real progress; greet once per lobby visit with a smart line.
  useEffect(() => { setMaxContext(stats, username); }, [stats, username]);
  // Lobby: Max just waves; what he has to say is in the "Макс советует" card,
  // so no popup ever covers the stats.
  useEffect(() => {
    if (activeTab !== 'lobby' || loading) return undefined;
    const t = setTimeout(() => maxReact({ mood: 'happy', arm: 'wave', ms: 1600 }), 700);
    return () => clearTimeout(t);
  }, [activeTab, loading]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const mission = MISSIONS.find((m) => m.id === activeTab);

  return (
    <main className={`max-w-4xl mx-auto min-h-screen px-4 sm:px-6 pb-16`}>
      <header className="flex items-center gap-2.5 sm:gap-3 py-4 sticky top-0 z-20 bg-[#F2F2EE]/85 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6">
        {mission ? (
          <button onClick={() => setActiveTab('lobby')} className="btn btn-outline btn-sm btn-icon" aria-label="Назад">
            <ArrowLeft size={18} weight="bold" />
          </button>
        ) : (
          <MaxButton tab="lobby" compact />
        )}
        <div className="flex-1 min-w-0">
          {mission ? (
            <p className="text-[16px] font-extrabold truncate">{mission.title}</p>
          ) : (
            <p className="flex items-center gap-1.5 leading-none">
              <span className="h-display text-[14px] sm:text-[15px] uppercase truncate">Robo English</span>
              <span className="hidden sm:inline-flex chip !h-5 !px-1.5 !text-[10px] bg-ink text-lime">EN</span>
            </p>
          )}
        </div>
        {mission && <MaxButton tab={activeTab} />}
        <LevelSelector value={level} onChange={setLevel} />
        {!mission && (
          <>
            <Link href="/settings" className="btn btn-outline btn-sm btn-icon" aria-label="Настройки"><GearSix size={18} weight="bold" /></Link>
            <button onClick={logout} className="btn btn-outline btn-sm btn-icon" aria-label="Выйти"><SignOut size={18} weight="bold" /></button>
          </>
        )}
      </header>

      <div className="animate-rise pt-2" key={activeTab}>
        {activeTab === 'lobby' && <DashboardTab stats={stats} loading={loading} error={error} onOpen={setActiveTab} level={level} username={username} />}
        {activeTab === 'basics' && <BasicsTab />}
        {activeTab === 'chat' && <ChatTab />}
        {activeTab === 'reading' && <ReadingTab level={level} />}
        {activeTab === 'listening' && <ListeningTab level={level} />}
        {activeTab === 'speaking' && <SpeakingTab level={level} />}
        {activeTab === 'writing' && <WritingTab level={level} />}
        {activeTab === 'vocab' && <VocabTab level={level} />}
        {activeTab === 'games' && <GamesTab level={level} />}
      </div>

      {!mission && (
        <button onClick={() => setShowAbout(true)} className="block mx-auto mt-8 text-[13px] font-semibold text-sub underline underline-offset-4 decoration-line hover:text-ink">О приложении</button>
      )}

      <MaxCompanion tab={activeTab} level={level} onOpen={setActiveTab} onLevel={(id) => { setStoredLevel(id); setLevel(id); }} />

      {showAbout && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm p-4" onClick={() => setShowAbout(false)}>
          <div className="w-full max-w-sm card overflow-hidden animate-pop" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-64 bg-brand overflow-hidden">
              <div className="absolute left-1/2 -translate-x-1/2 top-3"><Max size={196} talk={false} /></div>
              <button onClick={() => setShowAbout(false)} className="absolute right-3 top-3 w-9 h-9 rounded-full bg-white/90 flex items-center justify-center" aria-label="Закрыть"><X size={16} weight="bold" /></button>
            </div>
            <div className="p-6 space-y-2">
              <h2 className="h-display text-[20px]">О приложении</h2>
              <p className="text-[15px] text-sub leading-relaxed">
                Это приложение создал Содик Турсунбоев — чтобы прокачать английский с нуля до уровня B2. Робот Макс — твой напарник на всём пути.
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
