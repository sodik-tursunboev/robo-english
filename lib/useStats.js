'use client';

import { useCallback, useEffect, useState } from 'react';
import { db, dbErrorText } from './db';
import { summarize } from './achievements';

function weekFrom(calendar) {
  return calendar.slice(-7).map((d) => ({
    label: d.date.toLocaleDateString('ru-RU', { weekday: 'short' }),
    sessions: d.count,
    today: d.today,
  }));
}

const EMPTY = summarize([]);

/** Loads practice stats once and exposes reload() for the lobby refresh. */
export function useStats() {
  const [stats, setStats] = useState({ ...EMPTY, wordCount: 0, sessionCount: 0, week: weekFrom(EMPTY.calendar), recentWords: [], recentPairs: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { sessions, wordCount, recentWords, recentPairs = [] } = await db('stats');
      const facts = summarize(sessions);
      setStats({
        ...facts,
        sessionCount: sessions.length,
        week: weekFrom(facts.calendar),
        wordCount,
        recentWords,
        recentPairs,
      });
    } catch (err) {
      setError(dbErrorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { stats, loading, error, reload };
}
