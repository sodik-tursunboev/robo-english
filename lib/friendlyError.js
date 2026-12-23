/**
 * Converts an API error response into a warm, simple Russian message safe to
 * show the learner, while logging the real technical reason to the console for
 * whoever is developing/debugging the app.
 *
 * Never surfaces raw provider text ("Gemini 429: ...", "Groq 401: ...") to
 * the actual learner — that's confusing and unprofessional for someone who
 * doesn't know what those words mean, especially from an absolute-beginner
 * education app.
 *
 * Auth failures (session cookie expired mid-use — it lasts 14 days) are
 * handled separately: "try again in a minute" would be actively wrong
 * advice there, since retrying can't fix being logged out. Only a fresh
 * login fixes it.
 */
export function friendlyError(json, context = 'action', status) {
  if (status === 401) {
    return 'Сессия истекла. Выйди и зайди снова — и продолжим.';
  }
  if (status === 429) {
    return 'Слишком быстро! Макс не успевает. Подожди минутку и жми ещё раз.';
  }
  if (json?.details) {
    console.error(`${context} failed:`, json.details);
  }
  return 'Сервер сейчас лагает. Попробуй ещё раз через минуту.';
}
