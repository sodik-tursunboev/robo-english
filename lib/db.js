// Browser-side access to the app's data, always through /api/db (the server
// holds the database key). Throws DbError so callers can tell "not set up"
// from "session expired" from a real failure.
export class DbError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

export async function db(op, payload = {}) {
  let res;
  try {
    res = await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op, ...payload }),
    });
  } catch {
    throw new DbError('offline', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new DbError(data.error || 'db-error', res.status);
  return data;
}

export function dbErrorText(err) {
  if (err?.status === 401) return 'Сессия истекла. Выйди и зайди снова.';
  if (err?.code === 'not-configured') return 'База данных не настроена — прогресс не сохраняется.';
  if (err?.code === 'offline') return 'Нет связи с сервером. Проверь интернет.';
  return 'Не удалось загрузить прогресс. Попробуй обновить страницу.';
}
