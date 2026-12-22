# Changelog

## v5 — Professional Skills Academy, stage 2 (2026-12-22)

### Added
- Communication Mastery **Module 2 (Confidence Building)** and **Module 3 (Self Introduction)**: 8 lessons and 4 week quizzes each. With Module 1 this completes Level 1 of Communication Mastery (3 of 36 modules published).
- `academy_content_comm.py`: content for modules 2-3, merged into `academy_pro.CONTENT`.
- Deterministic option rotation for every quiz question, so correct answers are spread across positions (before: 39 of 60 answers were option B). The order is derived from a stable hash and is identical after every restart.
- Tests: module ordering (3 cannot start before 2), full completion of modules 1-3 with the exact XP total (360), and an answer-position spread check.

### Changed
- Module 2 now unlocks when Module 1 is complete, and Module 3 when Module 2 is complete (server-enforced).

### Fixed
- None in app code this stage; test expectations were updated to match the published modules.

## v5 — Professional Skills Academy, stage 1 (2026-12-22)

Scope of this stage: architecture, full curriculum structure for all three courses, and one fully working module (Communication Mastery, Module 1). The remaining 35 modules are listed with their objectives and marked "Coming soon".

### Added
- `academy_pro.py`: curriculum for 3 courses × 4 levels × 3 modules = 36 modules, each with 4 weeks. Module 1 of Communication Mastery has 8 lessons (2 per week) and 4 week quizzes (5 questions each). Quiz answer keys live only on the server. Pure Python, no AI or network calls.
- Backend (`bot.py`): new table `academy_progress` (one row per user per course, JSON data). New routes:
  - `GET /api/pro/overview`: course, module and week status for the signed-in user.
  - `GET /api/pro/module?course=&module=`: lesson text and quiz questions for a published module. Answers are never included.
  - `POST /api/pro/lesson`: marks a lesson complete. Awards 5 XP once per lesson.
  - `POST /api/pro/quiz`: grades answers on the server. Pass mark is 80%. Awards 20 XP the first time a week is passed. Best score is kept.
- Frontend: "Professional Skills Academy" card on the Academy screen opens a new screen (`s-pro`). It has course, module, week, lesson and quiz views, with a Back button at each level.
- `tests/`: API tests (9), jsdom UI tests (24 checks in the flow, 2 in the failure path), a fresh-session persistence check, and a local server helper.
- `ACADEMY_CURRICULUM.md`: generated status table for all 36 modules.

### Changed (additive only)
- `bot.py`: `import academy_pro`, one `CREATE TABLE IF NOT EXISTS` in `init_db`, four route entries, and the new handler functions. No existing handler was modified.
- `index.html`: Academy card and the `s-pro` section.
- `app.js`: the new Academy block (inserted before `renderAcademy`), one router line for `pro`, and one line in `renderAcademy` that binds the card.
- `style.css`: small block of Academy styles appended.

### Not changed
- Existing user record, `/api/user/save` and `/api/user/load` behaviour, the sign-in flow, Coach Maya, voice calling, all existing quizzes, and localStorage keys. Academy progress lives in its own table, so the existing sync (which overwrites the user's JSON blob) cannot erase it.

### Data migration
- None required. The new table is created automatically at startup with `IF NOT EXISTS`. Existing databases are not altered. See README "Academy data".

### Known issues carried over from the original project (not changed)
- Duplicate HTML IDs `lgA` and `lgB` in `index.html`.
- The CORS middleware returns exceptions rather than raising them, which produces an aiohttp DeprecationWarning.
