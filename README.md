# Sir English AI — Coach Maya Academy

Mobile-first Telegram Mini App / web app. The frontend is plain HTML, CSS and Vanilla JavaScript. The backend is Python + aiohttp + python-telegram-bot, with Groq for AI/STT, Edge-TTS for speech, and SQLite for user data.

## Project files

- `index.html` — app layout, onboarding, dashboard and feature screens.
- `style.css` — responsive dark academy UI.
- `app.js` — frontend state, API client, voice studio, quiz flow and Learning Lab.
- `bot.py` — Telegram webhook, authenticated API, AI services, SQLite schema and scoring.
- `requirements.txt` — Python dependencies.

## Implemented in this build

- First-run onboarding for learning goal and daily target.
- CEFR placement test (A1–C2 estimate) with answers stored and scored server-side.
- Dashboard for CEFR, XP, practice streak, weekly minutes and daily goal.
- Coach Maya chat with conversation context, saved learning preferences and recent mistakes.
- Coach personality modes: friendly, strict, conversation partner and interviewer.
- Roleplay scenarios with CEFR gates: restaurant/general (A1), interview (A2), IELTS (B1), negotiation/startup pitch (B2).
- Voice practice: microphone recording, Groq Whisper transcription, Edge-TTS playback and hands-free voice activity detection. Browser/device compatibility still needs a real Android test.
- Grammar feedback: correct, natural, professional, Bengali explanation and mistake notebook.
- Session report and transcript-based pitch feedback. It does not claim phoneme-level pronunciation measurement.
- Academy courses A1–C2; lesson content can be expanded by AI when Groq is configured.
- Vocabulary flashcards with spaced-repetition scheduling and personal cards.
- AI-generated server-scored MCQ quizzes, reading comprehension and listening comprehension (TTS playback).
- Writing, speaking-transcript and reading-summary practice assessment; scores are not official exam scores.
- Learning Lab: adaptive AI teaching modes, 8-week roadmap, daily planner and user-controlled Memory Teacher.
- Image text extraction/OCR when `VISION_MODEL` is configured to a compatible Groq vision model; selectable-text PDF/TXT/MD/CSV assistant. Scanned-PDF OCR is not implemented.
- Progress history, earned badges and leaderboard from recorded XP events (no fabricated learner records).
- Server-issued signed anonymous browser sessions; Telegram Mini App `initData` HMAC validation; request rate limits; server-side quiz scoring; protected admin overview.

## v2 additions

- New logo (SVG, header + onboarding), refreshed gold/violet/pink theme, fixed oval progress ring.
- **Studio** tab: Voice analysis (record or audio file → transcript, fluency/grammar/vocab scores, corrected + natural version), Picture analysis (camera/gallery → read text, describe, vocabulary, Bengali translation, homework help, speaking task), PDF/Text analysis (summary, key words, quiz, simplify, Bengali translation, grammar notes, free Q&A).
- Word of the Day, one-tap "Save note" for AI results (synced in user data).
- Backend: `/api/ai/upload` accepts `analyze=1` for audio and returns real audio duration.

## v3 additions (Tools tab)

- Pronunciation shadowing: AI sentences, listen/slow, record, word-by-word match score (transcript-based).
- Translator EN↔বাংলা with alternative phrasing, Dictionary with IPA/Bengali/synonyms, add-to-vocab.
- Mistake Notebook and Saved Notes viewer. Backup/Restore (copy/paste JSON).
- Backend `/api/ai/gen` kinds: `translate`, `define`, `sentences`.

## v4 additions

- **18 languages** (bn, en, hi, ur, ar, es, fr, de, pt, ru, tr, id, ms, zh, ja, ko, ta, ne): header language picker (🌍), core UI translated, Maya's explanations/feedback/translations written in the learner's language (`X-NL` header → backend), native TTS voices, RTL for Arabic/Urdu. Remaining fixed Bengali text is hidden automatically in non-Bengali languages.
- **Live Call Pro**: full-screen call with orb states, adaptive voice-activity detection (noise calibration, waits for pauses), hallucination filter, live captions, mute/help/repeat/slow/interrupt, short human teacher replies (`call:true`), automatic call report (score, fixes, new words, save to notebook).
- **Learning Path**: serial A1→C2, 36 units × 4 steps (Lesson → Quiz → Speak → Write), unlocks in order.
- **Skills**: idioms/phrasal verbs/collocations, situation phrasebook, smart writer, spelling, tongue twisters, common mistakes.
- Robustness: API retry with server-wake handling, session re-auth, offline notices, safe storage, 15 real badges, XP levels.
- New `/api/ai/gen` kinds: `speakq`, `idioms`, `phrasebook`, `email`, `callsum`.

## Environment variables (Render)

Required for full AI features:

- `BOT_TOKEN` — existing Telegram bot token. Keep it private.
- `GROQ_API_KEY` — Groq API key. Keep it private.
- `WEBAPP_URL=https://tafikbd.github.io/sir-english-ai/`
- `RENDER_EXTERNAL_URL=https://sir-english-ai.onrender.com`
- `SESSION_SECRET` — long random persistent secret (keep private; do not change on each deploy).
- `WEBHOOK_SECRET` — Telegram webhook secret token (long random value; keep private).

Recommended / optional:

- `DATABASE_PATH=/var/data/sir_english_ai.sqlite3` — only persistent if `/var/data` is an attached persistent disk.
- `ADMIN_TOKEN` — long random secret for the read-only admin overview endpoint.
- `VISION_MODEL` — compatible Groq vision model identifier for image OCR; omit if not configured.
- `GROQ_MODEL=llama-3.3-70b-versatile`
- `WHISPER_MODEL=whisper-large-v3-turbo`
- `TTS_VOICE=en-US-AriaNeural`
- `PORT` — supplied by Render.
- `LOG_LEVEL=INFO`

Start command: `python bot.py`

## GitHub Pages

Publish `index.html`, `style.css` and `app.js` from the repository root. The frontend API default is `https://sir-english-ai.onrender.com`; change the `API` constant at the top of `app.js` only if the backend URL differs.

## Important production limits — read before deployment

1. **Do not replace the existing live Render service blindly.** Back up its current `bot.py`, environment variables and webhook configuration first. The new backend sets the Telegram webhook when it starts. Run only one active service using the same bot token; otherwise webhook ownership can conflict.
2. **Render Free storage is ephemeral.** SQLite data can disappear on restart/redeploy. Reliable long-term user history requires an attached persistent disk (where available) or an external database. The app does not pretend `/tmp` is durable.
3. **Premium payments are not connected.** There is no payment provider, signed payment webhook or verified entitlement yet. Users remain Free; the frontend cannot grant Premium. Do not advertise paid Premium access until a provider is integrated and tested.
4. **Admin is intentionally limited.** `ADMIN_TOKEN` protects a read-only overview. This is not a complete content-management/admin control center.
5. **OCR limits:** image OCR needs a compatible `VISION_MODEL`. PDF extraction supports selectable text; scanned PDF pages are not OCR'd.
6. **Bilingual UI:** AI teaching and explanations support Bengali/English, and the language toggle translates the navigation labels. Not every static UI string has a complete Bengali translation yet.
7. **Assessment limits:** CEFR placement, IELTS-style practice and speaking/pitch feedback are estimates for learning, not official certification. Pronunciation feedback is transcript-based, not phoneme-level acoustic scoring.
8. **No Android device acceptance test was run.** Test microphone permission, `MediaRecorder` codecs, Web Audio playback, Telegram WebView and GitHub Pages CORS on the target phone before public launch.
9. **Dependencies and live APIs were not installed/called in this build environment.** Static Python compilation, JavaScript syntax check, SQLite schema initialization, route registration and signed-session smoke tests passed. A real Render/Groq/Telegram end-to-end test remains required.

## Safe deployment sequence

1. Download and keep a backup of the existing Render service source and settings.
2. Review the environment variables above; never paste secrets into chat or GitHub source files.
3. Install the updated backend only after deciding to update the existing Render service; do not create a second polling/webhook instance with the same token.
4. Publish the three frontend files to the GitHub Pages repository root.
5. Open the GitHub Pages URL in a browser, check `/api/health`, then test text chat before granting microphone access.
6. Test voice and file workflows on the Android Telegram Mini App before inviting users.

## v5 — Professional Skills Academy (stage 2)

- New **🎯 Professional Skills Academy** card on the Academy screen opens a course hub.
- Three courses: Communication Mastery, Networking Mastery, Industry Intelligence & Business Knowledge. Each has 4 levels, 12 modules, 4 weeks per module.
- **Current status:** Communication Mastery Modules 1-3 (all of Level 1) are fully playable. The other 33 modules show their objectives and are marked "Coming soon". See `ACADEMY_CURRICULUM.md`.
- Lessons are marked complete on the server. Week quizzes are graded on the server with an 80% pass mark. XP: +5 per lesson, +20 per first week pass.
- Modules unlock in order. Weeks unlock in order. Progress is saved per user per course.

### Academy data

- Stored in a separate SQLite table `academy_progress` (created automatically at startup with `CREATE TABLE IF NOT EXISTS`). It does not change the `users` table.
- Academy progress is **not** part of the existing Backup/Restore JSON yet.
- Academy API: `GET /api/pro/overview`, `GET /api/pro/module`, `POST /api/pro/lesson`, `POST /api/pro/quiz`.

### Tests

- `tests/test_pro_api.py`: backend tests. Run from the project root: `python3 tests/test_pro_api.py`.
- `tests/ui_pro.js`: jsdom UI tests against a running backend. Requires `npm install` in `tests/` and `BASE`, `PROJ` environment variables. See `TEST_REPORT.md`.
- No new environment variables. No new secrets.
