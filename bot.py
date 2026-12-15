import asyncio
import html
import json
import os
import re
import sqlite3
import time

import aiohttp
from aiohttp import web
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler, ContextTypes

# ============================================================
#  কনফিগারেশন (Render Environment Variables)
# ============================================================
BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEBAPP_URL = os.getenv("WEBAPP_URL", "").rstrip("/")

# ফ্রি AI API: যেকোনো একটা Key দিলেই হবে
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

DB_PATH = "sir_english.db"

CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Telegram-Init-Data",
}


# ============================================================
#  ডাটাবেজ (ইউজার প্রোগ্রেস/প্রোফাইল সেভ)
# ============================================================
def _db_init():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                level TEXT DEFAULT 'B1',
                track TEXT DEFAULT 'Job Interview & Viva',
                xp INTEGER DEFAULT 0,
                streak INTEGER DEFAULT 1,
                minutes INTEGER DEFAULT 0,
                updated_at REAL
            )
            """
        )
        conn.commit()


def _db_save_user(uid: str, data: dict):
    with sqlite3.connect(DB_PATH) as conn:
        cur = conn.execute("SELECT user_id FROM users WHERE user_id = ?", (uid,))
        row = cur.fetchone()
        if row:
            conn.execute(
                """
                UPDATE users SET level=?, track=?, xp=?, streak=?, minutes=?, updated_at=?
                WHERE user_id=?
                """,
                (
                    data.get("level", "B1"),
                    data.get("track", "Job Interview & Viva"),
                    int(data.get("xp", 0)),
                    int(data.get("streak", 1)),
                    int(data.get("minutes", 0)),
                    time.time(),
                    uid,
                ),
            )
        else:
            conn.execute(
                """
                INSERT INTO users (user_id, level, track, xp, streak, minutes, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    uid,
                    data.get("level", "B1"),
                    data.get("track", "Job Interview & Viva"),
                    int(data.get("xp", 0)),
                    int(data.get("streak", 1)),
                    int(data.get("minutes", 0)),
                    time.time(),
                ),
            )
        conn.commit()


def _db_get_user(uid: str):
    with sqlite3.connect(DB_PATH) as conn:
        cur = conn.execute(
            "SELECT level, track, xp, streak, minutes FROM users WHERE user_id = ?",
            (uid,),
        )
        return cur.fetchone()


# ============================================================
#  ফ্রি AI API (Gemini বা Groq — যেটা সেট করা থাকবে)
# ============================================================
def _extract_json(text: str):
    """AI রেসপন্স থেকে { ... } JSON বের করার চেষ্টা করে।"""
    if not text:
        return None
    try:
        return json.loads(text)
    except Exception:
        pass
    m = re.search(r"\{.*\}", text, re.S)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            return None
    return None


async def ai_generate(system_prompt: str, user_prompt: str) -> str:
    """Gemini থাকলে Gemini, নাহলে Groq ব্যবহার করে টেক্সট রিটার্ন করে।"""
    if GEMINI_API_KEY:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {"temperature": 0.7, "maxOutputTokens": 600},
        }
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, timeout=aiohttp.ClientTimeout(total=30)) as resp:
                data = await resp.json(content_type=None)
                if resp.status != 200:
                    raise RuntimeError(f"Gemini error {resp.status}: {str(data)[:200]}")
                try:
                    return data["candidates"][0]["content"]["parts"][0]["text"]
                except Exception:
                    raise RuntimeError("Gemini খালি রেসপন্স দিয়েছে")

    if GROQ_API_KEY:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {GROQ_API_KEY}"}
        payload = {
            "model": GROQ_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.7,
            "max_tokens": 600,
        }
        async with aiohttp.ClientSession() as session:
            async with session.post(
                url, json=payload, headers=headers, timeout=aiohttp.ClientTimeout(total=30)
            ) as resp:
                data = await resp.json(content_type=None)
                if resp.status != 200:
                    raise RuntimeError(f"Groq error {resp.status}: {str(data)[:200]}")
                return data["choices"][0]["message"]["content"]

    raise RuntimeError("কোনো AI API Key সেট করা নেই (GEMINI_API_KEY বা GROQ_API_KEY)")


# ============================================================
#  Mini App API Routes
# ============================================================
@web.middleware
async def cors_middleware(request, handler):
    if request.method == "OPTIONS":
        return web.Response(headers=CORS_HEADERS)
    try:
        resp = await handler(request)
    except Exception as e:
        resp = web.json_response({"error": str(e)}, status=500)
    resp.headers.update(CORS_HEADERS)
    return resp


async def api_health(request):
    return web.json_response(
        {
            "status": "ok",
            "ai_engine": "gemini" if GEMINI_API_KEY else ("groq" if GROQ_API_KEY else "none"),
        }
    )


async def api_chat(request):
    """Live AI Voice / Roleplay চ্যাটের উত্তর।"""
    body = await request.json()
    message = (body.get("message") or "").strip()
    level = body.get("level") or "B1"
    track = body.get("track") or "Daily Speaking"
    scenario = body.get("scenario") or ""
    lang = body.get("lang") or "en"
    history = body.get("history") or []

    if not message:
        return web.json_response({"error": "message required"}, status=400)

    system_prompt = f"""You are Coach Maya, a friendly professional English speaking tutor for Bengali students.
Student level: {level}. Active track: {track}. Scenario: {scenario or 'General conversation'}.
Rules:
- Reply in natural English appropriate for level {level} (short, 1-2 sentences, conversational).
- Always include a natural Bengali translation/hint.
- If the student makes a grammar mistake, include a brief correction.
- Return ONLY valid JSON in this exact shape:
{{"reply":"English reply here","reply_bn":"বাংলা অনুবাদ/সহায়তা","fix":"optional short grammar fix","words":["word1","word2"],"score":78}}"""

    history_text = ""
    for h in history[-6:]:
        role = "Student" if h.get("role") == "user" else "Coach"
        history_text += f"{role}: {h.get('text','')}\n"

    user_prompt = f"{history_text}Student ({level}, {lang}): {message}"
    try:
        raw = await ai_generate(system_prompt, user_prompt)
        parsed = _extract_json(raw) or {
            "reply": raw.strip(),
            "reply_bn": "",
            "fix": "",
            "words": message.split()[:5],
            "score": 75,
        }
        return web.json_response(parsed)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


async def api_grammar(request):
    """Grammar Fix: Correct / Natural / Professional + বাংলা ব্যাখ্যা।"""
    body = await request.json()
    text = (body.get("text") or "").strip()
    level = body.get("level") or "B1"

    if not text:
        return web.json_response({"error": "text required"}, status=400)

    system_prompt = f"""You are an expert English grammar coach for Bengali learners (student level {level}).
Fix the student's sentence at three levels and explain in Bengali.
Return ONLY valid JSON:
{{
  "correct": "grammatically corrected English sentence",
  "natural": "more natural everyday English version",
  "professional": "professional / advanced rewrite",
  "rule": "short grammar rule name in English",
  "bangla": "বাংলায় সংক্ষিপ্ত ব্যাখ্যা",
  "map": "wrong → right (e.g. go → went, buy → bought)",
  "pronunciation": "short pronunciation tip"
}}"""

    user_prompt = f"Student sentence: {text}"
    try:
        raw = await ai_generate(system_prompt, user_prompt)
        parsed = _extract_json(raw) or {
            "correct": text,
            "natural": text,
            "professional": text,
            "rule": "Grammar check",
            "bangla": "বাক্যটি সঠিক আছে।",
            "map": "No change",
            "pronunciation": "",
        }
        return web.json_response(parsed)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


async def api_report(request):
    """সেশন শেষের Report Card।"""
    body = await request.json()
    level = body.get("level") or "B1"
    transcript = body.get("transcript") or []
    duration_min = int(body.get("duration_min") or 5)

    system_prompt = f"""You are an English speaking evaluator (student level {level}).
Analyze the conversation transcript and return ONLY valid JSON:
{{
  "overall": 76,
  "fluency": 74,
  "grammar": 70,
  "vocab": 78,
  "confidence": 82,
  "xp": 85,
  "wpm": 96,
  "fillers": 5,
  "mistake_original": "original wrong sentence",
  "mistake_corrected": "corrected sentence",
  "mistake_rule": "rule name",
  "mistake_bangla": "বাংলায় ব্যাখ্যা",
  "best_line": "best sentence the student said",
  "next_step": "recommended next practice"
}}"""
    user_prompt = f"Duration: {duration_min} minutes. Transcript:\n" + "\n".join(
        f"{x.get('role','user')}: {x.get('text','')}" for x in transcript[:20]
    )
    try:
        raw = await ai_generate(system_prompt, user_prompt)
        parsed = _extract_json(raw) or {
            "overall": 75,
            "fluency": 72,
            "grammar": 70,
            "vocab": 74,
            "confidence": 78,
            "xp": 60,
            "wpm": 90,
            "fillers": 4,
            "mistake_original": "",
            "mistake_corrected": "",
            "mistake_rule": "",
            "mistake_bangla": "",
            "best_line": "",
            "next_step": "Practice 5 minutes daily conversation",
        }
        return web.json_response(parsed)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


async def api_pitch(request):
    """Record a Pitch ফিডব্যাক।"""
    body = await request.json()
    text = (body.get("text") or "").strip()
    if not text:
        return web.json_response({"clarity": 75, "pace": 72, "confidence": 78, "tip": "Speak slowly and pause after key points."})
    system_prompt = """Evaluate this short English pitch. Return ONLY JSON:
{"clarity": 82, "pace": 74, "confidence": 79, "tip": "one short improvement tip in English"}"""
    try:
        raw = await ai_generate(system_prompt, text)
        parsed = _extract_json(raw) or {"clarity": 75, "pace": 72, "confidence": 78, "tip": "Good effort!"}
        return web.json_response(parsed)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


async def api_user_load(request):
    uid = request.query.get("user_id", "guest")
    row = await asyncio.to_thread(_db_get_user, uid)
    if not row:
        return web.json_response({"level": "B1", "track": "Job Interview & Viva", "xp": 0, "streak": 1, "minutes": 0})
    return web.json_response(
        {"level": row[0], "track": row[1], "xp": row[2], "streak": row[3], "minutes": row[4]}
    )


async def api_user_save(request):
    body = await request.json()
    uid = str(body.get("user_id") or "guest")
    await asyncio.to_thread(_db_save_user, uid, body)
    return web.json_response({"ok": True})


# ============================================================
#  Telegram Bot
# ============================================================
def webapp_keyboard():
    if WEBAPP_URL:
        return InlineKeyboardMarkup(
            [[InlineKeyboardButton("🎙 Open Sir English AI", web_app=WebAppInfo(url=WEBAPP_URL))]]
        )
    return None


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    text = (
        "👋 <b>Welcome to Sir English AI!</b>\n\n"
        "Speak English with confidence — আত্মবিশ্বাসের সাথে ইংরেজি বলুন।\n"
        "নিচের বাটনে চেপে <b>Mini App</b> খুলুন: Live Voice Chat, Grammar Fix, "
        "Roleplay, Vocabulary SRS ও Progress সব একসাথে।"
    )
    await context.bot.send_message(
        update.effective_chat.id, text, parse_mode="HTML", reply_markup=webapp_keyboard()
    )


# ============================================================
#  Web Server + Telegram Setup
# ============================================================
async def on_startup(app_web: web.Application):
    await asyncio.to_thread(_db_init)
    ptb_app = app_web["ptb_app"]
    await ptb_app.initialize()
    await ptb_app.start()

    render_url = os.getenv("RENDER_EXTERNAL_URL", "").rstrip("/")
    if render_url:
        webhook_url = f"{render_url}/webhook"
        await ptb_app.bot.set_webhook(
            webhook_url, drop_pending_updates=True, allowed_updates=Update.ALL_TYPES
        )
        print(f"🌐 Webhook সেট: {webhook_url}")
    else:
        await ptb_app.updater.start_polling(drop_pending_updates=True)
        print("🤖 Polling মোডে চলছে")


async def on_shutdown(app_web: web.Application):
    ptb_app = app_web["ptb_app"]
    try:
        if ptb_app.updater and ptb_app.updater.running:
            await ptb_app.updater.stop()
    except Exception:
        pass
    try:
        await ptb_app.stop()
        await ptb_app.shutdown()
    except Exception:
        pass


async def telegram_webhook(request):
    ptb_app = request.app["ptb_app"]
    data = await request.json()
    update = Update.de_json(data, ptb_app.bot)
    await ptb_app.process_update(update)
    return web.Response(text="OK")


def build_web_app(ptb_app: Application) -> web.Application:
    app_web = web.Application(middlewares=[cors_middleware])
    app_web["ptb_app"] = ptb_app
    app_web.on_startup.append(on_startup)
    app_web.on_shutdown.append(on_shutdown)

    app_web.router.add_get("/api/health", api_health)
    app_web.router.add_post("/api/ai/chat", api_chat)
    app_web.router.add_post("/api/ai/grammar", api_grammar)
    app_web.router.add_post("/api/ai/report", api_report)
    app_web.router.add_post("/api/ai/pitch", api_pitch)
    app_web.router.add_get("/api/user/load", api_user_load)
    app_web.router.add_post("/api/user/save", api_user_save)
    app_web.router.add_post("/webhook", telegram_webhook)
    return app_web


def main():
    if not BOT_TOKEN:
        print("❌ BOT_TOKEN সেট করুন!")
        return

    ptb_app = Application.builder().token(BOT_TOKEN).build()
    ptb_app.add_handler(CommandHandler("start", start_command))

    web_app = build_web_app(ptb_app)
    port = int(os.getenv("PORT", "10000"))
    web.run_app(web_app, host="0.0.0.0", port=port)


if __name__ == "__main__":
    main()
