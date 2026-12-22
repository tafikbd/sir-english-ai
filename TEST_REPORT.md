# Test report — Professional Skills Academy, stage 2 (modules 1-3)

Environment: Linux sandbox, Python 3.12, aiohttp 3.14.5, Node 22, jsdom 24. The real `bot.py` app is run locally with a temporary SQLite database.

## Passed

| Area | Check | Result |
|---|---|---|
| Syntax | `py_compile` on `bot.py` and `academy_pro.py` | Pass |
| Syntax | `node --check app.js` | Pass |
| Markup | Tag balance in `index.html` | Pass |
| Curriculum | 3 courses, 4 levels, 12 modules each, 36 total | Pass |
| API | Auth required on all four Academy routes (401 without a session) | 11/11 API tests pass (stage 2) |
| API | Overview gating, content hides answers, unpublished module 404, locked module 403 | Pass |
| API | Lesson unlock order, invalid IDs and booleans rejected (400), XP awarded once | Pass |
| API | Quiz: lessons must be finished first (409), wrong length (400), strings rejected (400), best score kept, XP once | Pass |
| API | Full module completion, XP total (4×2×5 + 4×20 = 200) | Pass |
| API | Two users are isolated; `/api/user/save` does not erase academy progress | Pass |
| API | All 18 original routes still registered; 4 new routes added | Pass |
| UI | Full flow in real `index.html` + `app.js` against the real backend: entry card, course, module, week, lessons, quizzes (wrong answers, retry, unanswered blocked), week unlocks, module completion, module 2 opens and module 3 stays locked | 26/26 pass |
| UI | Lesson save shows a real "+5 XP" toast | Pass |
| UI | Progress persists: a fresh page with the same session shows 1/12 complete | Pass |
| UI | Server unreachable: honest error message, no "complete" state shown | 2/2 pass |
| Regression | All 14 original screens open; no JavaScript errors, original vs updated | 14/14 on both |

## Failed and fixed during testing

1. Quiz answers that were strings were counted as wrong instead of rejected. Fixed: the grader now returns 400 for malformed answers.
2. The "Continue" button on the quiz result screen did nothing, because the result view was rendered without re-attaching click handlers. Fixed in `app.js`.
3. Two test-harness bugs were mine, not the app's: a `String.replace` replacement pattern corrupted the injected script, and hand-typed answer keys were wrong. The test now reads the keys from the curriculum.
4. One placeholder check in my own test always passed. Replaced with a real toast check.

## Stage 2 additions
- Modules 2 and 3: API completion test passes for modules 1-3 in order (XP 360). The browser flow test completes Module 1 only; Modules 2 and 3 are exercised through the API, not clicked through the UI.
- Content review: lessons and quizzes for modules 2-3 were written in this session and have **not** been reviewed by a teacher or a native Bengali speaker. Please read the Bengali text before launch.
- Bug found by the stage-2 review of my own content: answer positions were heavily skewed. Fixed with deterministic rotation.

## Not tested (be explicit)

- No real browser was available. jsdom does not render layout or CSS, so **mobile viewport, touch behaviour and visual layout are untested**.
- No Android device, no Telegram WebView, no GitHub Pages.
- No Render deployment. No webhook. No Groq, Edge-TTS or Whisper calls: the stage-1 Academy makes no AI calls, so no paid API was used.
- Existing features were checked only for screen navigation and route registration. Coach Maya chat, voice calls, microphone, Studio uploads, quizzes, leaderboard, and backup/restore were **not** regression-tested button by button.
- The new endpoints are not covered by any rate limiter I verified. The existing limiter was not inspected in this stage.

## Recommended before deployment

Follow the README's safe deployment sequence: back up the live `bot.py`, environment variables and database first. Run only one active service per bot token. Academy progress is stored in the same SQLite file as user data, so it is subject to the same Render free-disk limits.
