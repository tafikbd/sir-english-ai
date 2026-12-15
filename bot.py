import os, re, json, time
import aiohttp
from aiohttp import web
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEBAPP_URL = os.getenv("WEBAPP_URL", "").rstrip("/")
GROQ_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "whisper-large-v3-turbo")
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")
USERS = {}

CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Telegram-Init-Data",
}

def parse_json(txt, fallback):
    if not txt: return fallback
    try: return json.loads(txt)
    except Exception: pass
    m = re.search(r"\{.*\}", txt, re.S)
    if m:
        try: return json.loads(m.group(0))
        except Exception: pass
    return fallback

async def groq_chat(sys_prompt, user_prompt, max_tokens=400):
    if not GROQ_KEY:
        raise RuntimeError("GROQ_API_KEY সেট করা নেই")
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {GROQ_KEY}", "Content-Type": "application/json"}
    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": sys_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.6,
        "max_tokens": max_tokens,
    }
    async with aiohttp.ClientSession() as s:
        async with s.post(url, json=payload, headers=headers, timeout=aiohttp.ClientTimeout(total=35)) as r:
            d = await r.json(content_type=None)
            if r.status != 200:
                raise RuntimeError(f"Groq {r.status}: {str(d)[:200]}")
            return d["choices"][0]["message"]["content"]

@web.middleware
async def cors_mw(req, handler):
    if req.method == "OPTIONS":
        return web.Response(headers=CORS)
    try:
        resp = await handler(req)
    except Exception as e:
        resp = web.json_response({"error": str(e)}, status=500)
    resp.headers.update(CORS)
    return resp

async def health(req):
    return web.json_response({
        "status": "ok",
        "ai": "groq" if GROQ_KEY else "none",
        "model": GROQ_MODEL
    })

async def api_chat(req):
    b = await req.json()
    msg = (b.get("message") or "").strip()
    lvl = b.get("level") or "B1"
    trk = b.get("track") or "Daily Speaking"
    lang = b.get("lang") or "en"
    scenario = b.get("scenario") or "Free English conversation practice"
    history = b.get("history") or []
    if not msg:
        return web.json_response({"error": "message required"}, status=400)

    sys_p = f"""You are Coach Maya, a friendly English speaking partner for Bengali learners.
Student level: {lvl}. Topic/Track: {trk}. Scenario: {scenario}.
Rules:
1. Reply in natural, clear English suitable for {lvl} (1-2 short sentences, like a real conversation partner).
2. Always give a natural Bengali translation in reply_bn.
3. If the student made an English grammar mistake, put a short correction in fix; otherwise leave fix empty.
4. Return ONLY valid JSON with no markdown:
{{"reply":"English reply","reply_bn":"বাংলা অনুবাদ","fix":""}}"""

    hist_txt = ""
    for h in history[-8:]:
        role = "Student" if h.get("role") == "user" else "Coach"
        hist_txt += f"{role}: {h.get('text','')}\n"
    user_p = f"{hist_txt}Student: {msg}"

    try:
        raw = await groq_chat(sys_p, user_p, 350)
        parsed = parse_json(raw, {"reply": raw.strip(), "reply_bn": "", "fix": ""})
        return web.json_response({
            "reply": str(parsed.get("reply") or raw).strip(),
            "reply_bn": str(parsed.get("reply_bn") or ""),
            "fix": str(parsed.get("fix") or ""),
        })
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_transcribe(req):
    try:
        reader = await req.multipart()
        audio_bytes = b""
        filename = "voice.webm"
        content_type = "audio/webm"
        while True:
            part = await reader.next()
            if part is None:
                break
            if part.name == "file":
                filename = part.filename or filename
                content_type = part.headers.get("Content-Type") or content_type
                audio_bytes = await part.read()
        if not audio_bytes:
            return web.json_response({"error": "empty audio"}, status=400)
        if not GROQ_KEY:
            return web.json_response({"error": "GROQ_API_KEY missing"}, status=500)

        url = "https://api.groq.com/openai/v1/audio/transcriptions"
        headers = {"Authorization": f"Bearer {GROQ_KEY}"}
        form = aiohttp.FormData()
        form.add_field("file", audio_bytes, filename=filename, content_type=content_type)
        form.add_field("model", WHISPER_MODEL)
        form.add_field("language", "en")
        form.add_field("response_format", "json")

        async with aiohttp.ClientSession() as s:
            async with s.post(url, data=form, headers=headers, timeout=aiohttp.ClientTimeout(total=40)) as r:
                d = await r.json(content_type=None)
                if r.status != 200:
                    return web.json_response({"error": f"Groq whisper {r.status}: {str(d)[:160]}"}, status=500)
                return web.json_response({"text": (d.get("text") or "").strip()})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_grammar(req):
    b = await req.json()
    txt = (b.get("text") or "").strip()
    lvl = b.get("level") or "B1"
    if not txt:
        return web.json_response({"error": "text required"}, status=400)
    sys_p = f"""You are an English grammar coach for Bengali learners (level {lvl}).
Fix the sentence at three levels. Return ONLY JSON:
{{"correct":"","natural":"","professional":"","rule":"","bangla":"","map":"","pronunciation":""}}"""
    try:
        raw = await groq_chat(sys_p, f"Sentence: {txt}", 450)
        fb = {"correct": txt, "natural": txt, "professional": txt, "rule": "Grammar", "bangla": "বাক্যটি ঠিক আছে।", "map": "", "pronunciation": ""}
        return web.json_response(parse_json(raw, fb))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_report(req):
    b = await req.json()
    lvl = b.get("level") or "B1"
    tr = b.get("transcript") or []
    dur = b.get("duration_min") or 3
    sys_p = f"""Evaluate this English speaking practice for a Bengali student ({lvl}).
Return ONLY JSON:
{{"overall":76,"fluency":74,"grammar":70,"vocab":78,"confidence":82,"xp":80,
"mistake_original":"","mistake_corrected":"","mistake_rule":"","mistake_bangla":"",
"best_line":"","next_step":""}}"""
    try:
        raw = await groq_chat(sys_p, json.dumps(tr[:20], ensure_ascii=False), 450)
        fb = {"overall":75,"fluency":74,"grammar":72,"vocab":75,"confidence":80,"xp":70,
              "mistake_original":"","mistake_corrected":"","mistake_rule":"","mistake_bangla":"",
              "best_line":"","next_step":"Practice speaking 5 minutes daily."}
        return web.json_response(parse_json(raw, fb))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_pitch(req):
    b = await req.json()
    txt = (b.get("text") or "").strip()
    sys_p = 'Evaluate this short English speech/pitch. Return ONLY JSON: {"clarity":80,"pace":75,"confidence":78,"tip":""}'
    try:
        raw = await groq_chat(sys_p, txt or "My English pitch practice.", 250)
        return web.json_response(parse_json(raw, {"clarity":75,"pace":72,"confidence":78,"tip":"Speak slowly and clearly."}))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_load(req):
    return web.json_response(USERS.get(req.query.get("user_id", "guest"), {"level":"B1","xp":0,"streak":1,"minutes":0}))

async def api_save(req):
    b = await req.json()
    USERS[str(b.get("user_id", "guest"))] = b
    return web.json_response({"ok": True})

async def webhook(req, ptb):
    data = await req.json()
    await ptb.process_update(Update.de_json(data, ptb.bot))
    return web.Response(text="OK")

async def start_cmd(update: Update, context):
    kb = InlineKeyboardMarkup([[InlineKeyboardButton("🎙 Open Sir English AI", web_app=WebAppInfo(url=WEBAPP_URL))]]) if WEBAPP_URL else None
    await context.bot.send_message(
        update.effective_chat.id,
        "👋 স্বাগতম Sir English AI-তে!\nনিচের বাটনে চাপুন—Live English Practice Room-এ সরাসরি AI-এর সাথে কথা বলুন বা লিখে ইংরেজি চর্চা করুন।",
        reply_markup=kb
    )

async def on_startup(app):
    ptb = app["ptb"]
    await ptb.initialize()
    await ptb.start()
    rurl = os.getenv("RENDER_EXTERNAL_URL", "").rstrip("/")
    if rurl:
        await ptb.bot.set_webhook(f"{rurl}/webhook", drop_pending_updates=True)

def main():
    if not BOT_TOKEN:
        print("BOT_TOKEN missing"); return
    ptb = Application.builder().token(BOT_TOKEN).build()
    ptb.add_handler(CommandHandler("start", start_cmd))
    app = web.Application(middlewares=[cors_mw], client_max_size=20 * 1024 * 1024)
    app["ptb"] = ptb
    app.on_startup.append(on_startup)
    app.router.add_get("/api/health", health)
    app.router.add_post("/api/ai/chat", api_chat)
    app.router.add_post("/api/ai/transcribe", api_transcribe)
    app.router.add_post("/api/ai/grammar", api_grammar)
    app.router.add_post("/api/ai/report", api_report)
    app.router.add_post("/api/ai/pitch", api_pitch)
    app.router.add_get("/api/user/load", api_load)
    app.router.add_post("/api/user/save", api_save)
    app.router.add_post("/webhook", lambda r: webhook(r, ptb))
    web.run_app(app, host="0.0.0.0", port=int(os.getenv("PORT", "10000")))

if __name__ == "__main__":
    main()
