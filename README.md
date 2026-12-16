# Sir English AI — Phase 1 Frontend

Static frontend for GitHub Pages. Backend is configured at:
`https://sir-english-ai.onrender.com`

## Files
- `index.html` — screen structure and Telegram Web App SDK
- `style.css` — responsive dark UI
- `app.js` — API integration, voice session, grammar studio and local progress

## Deploy to GitHub Pages
1. Upload the three files to the root of `tafikbd/sir-english-ai`.
2. Keep filenames exactly: `index.html`, `style.css`, `app.js`.
3. In GitHub → Settings → Pages, select the intended branch and `/ (root)`.
4. Open `https://tafikbd.github.io/sir-english-ai/` over HTTPS.

## Important implementation notes
- Uses only the currently provided endpoints. It does not display Courses, Quizzes, Exams, Payments or Admin features.
- Telegram user ID is used as the local `user_id` when the Mini App is opened inside Telegram. Ordinary browser use gets a generated local ID.
- Progress is stored in localStorage and synced to the existing `/api/user/save` endpoint. The current backend stores that sync in process memory only; it is not durable across backend restarts.
- Microphone capture requires HTTPS and browser permission. Hands-free mode uses MediaRecorder and a simple silence detector; browser support and audio codec support vary by device.
- TTS audio is fetched from `/api/tts`, decoded with Web Audio API and played through AudioContext after the Start Call user gesture.
- The current backend does not validate Telegram initData. This frontend does not treat its user_id as authentication.
- No backend source files or environment variables are changed by this frontend.

## API assumptions
The frontend uses the response shapes shown in the supplied `bot.py`. Speaking report `transcript` is sent as an array of `{role,text}` objects. The chat history is sent as `{role,text}` objects.
