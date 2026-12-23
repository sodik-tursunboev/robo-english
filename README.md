<img src="public/icons/icon-192.png" width="96" alt="Robo English icon">

# Robo English

Russian-language app for learning **English from A1 to B2** (general English): basics, vocabulary, reading, listening, speaking, writing and a chat tutor (robot Макс). XP, levels, streaks and trophies track progress.

Setup (order matters). To run it on your computer, copy `.env.example` to `.env.local`, fill it in, then `npm install && npm run dev`.
1. Env vars on Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` — **required**. All database access is server-side; the SQL script locks the tables to this key only.
   - `AUTH_SECRET` — long random string that signs login cookies (`openssl rand -hex 32`). Changing it logs everyone out.
   - `GEMINI_API_KEY` and/or `GROQ_API_KEY` (optional extras: `CEREBRAS_API_KEY`, `OPENROUTER_API_KEY`)
   - `DEV_PIN` — PIN for the login-history page.
2. Deploy.
3. Supabase → SQL editor → run `supabase_setup.sql` (edit the password line first on a new project). Safe to re-run: it keeps data and the existing password, hashes plaintext passwords and removes public access.

Security model: no Supabase key reaches the browser. Login cookies are HMAC-signed, login and PIN are rate-limited (per IP and per account; in-memory, so per server instance), passwords are bcrypt-hashed in Postgres.

### Keeping AI free and always available

All AI runs on free tiers. `lib/aiProvider.js` rotates through several free models per provider, because free limits count per model: a model that hits its limit (429) is skipped for a while and the next one answers. Model names are discovered from each provider automatically.

- Required: at least one of `GEMINI_API_KEY` (Google AI Studio) or `GROQ_API_KEY`. Setting both is strongly recommended.
- Optional extra free capacity: `CEREBRAS_API_KEY`, `OPENROUTER_API_KEY` (only `:free` models are used).
- Optional model order: `GEMINI_MODELS`, `GROQ_MODELS`, `CEREBRAS_MODELS`, `OPENROUTER_MODELS` (comma-separated).

If every model is busy, Listening serves a built-in track (`lib/offlineListening.js`) and Chat offers a retry button. Voice (`/api/tts-english`) is free Google TTS with no key: two endpoints with retries, cached for 30 days at the CDN and on the device, then a direct browser request, then the device's own English voice. The mini-games (`components/GamesTab.js`) use built-in word lists and never call the AI.

The robot Макс is a 3D character generated in code with three.js (`lib/max3d`): one shared WebGL renderer draws every `<Max/>` on screen, and the stills in `public/max` are the fallback. He can be tapped, petted and spun, and moves his mouth with the audio. Any screen can trigger a reaction with `maxReact()` from `lib/maxBus.js`, and tells him what is on it with `useMaxScreen()` from `lib/maxContext.js`; `components/MaxCompanion.js` uses that for the ask panel, tap-a-word translation and hints.
