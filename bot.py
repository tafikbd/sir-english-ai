import os, re, json, asyncio
import aiohttp
from aiohttp import web
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
WEBAPP_URL = os.getenv("WEBAPP_URL", "").rstrip("/")
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_KEY = os.getenv("GROQ_API_KEY", "")

USERS = {}
CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Telegram-Init-Data",
}

async def ai_text(sys_prompt, user_prompt):
    if GEMINI_KEY:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_KEY}"
        payload = {
            "system_instruction": {"parts": [{"text": sys_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        }
        async with aiohttp.ClientSession() as s:
            async with s.post(url, json=payload, timeout=aiohttp.ClientTimeout(total=30)) as r:
                d = await r.json(content_type=None)
                return d["candidates"][0]["content"]["parts"][0]["text"]
    if GROQ_KEY:
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {GROQ_KEY}"}
        payload = {
            "model": "llama-3.3-70b-versatile",
            "messages": [{"role": "system", "content": sys_prompt}, {"role": "user", "content": user_prompt}],
        }
        async with aiohttp.ClientSession() as s:
            async with s.post(url, json=payload, headers=headers, timeout=aiohttp.ClientTimeout(total=30)) as r:
                d = await r.json(content_type=None)
                return d["choices"][0]["message"]["content"]
    raise RuntimeError("AI Key নেই (GEMINI_API_KEY বা GROQ_API_KEY দিন)")

def parse_json(txt, fallback):
    try: return json.loads(txt)
    except Exception: pass
    m = re.search(r"\{.*\}", txt or "", re.S)
    if m:
        try: return json.loads(m.group(0))
        except Exception: pass
    return fallback

@web.middleware
async def cors_mw(req, handler):
    if req.method == "OPTIONS": return web.Response(headers=CORS)
    try: resp = await handler(req)
    except Exception as e: resp = web.json_response({"error": str(e)}, status=500)
    resp.headers.update(CORS)
    return resp

async def health(req):
    return web.json_response({"status": "ok", "ai": "gemini" if GEMINI_KEY else ("groq" if GROQ_KEY else "none")})

async def api_chat(req):
    b = await req.json()
    msg, lvl, trk = b.get("message",""), b.get("level","B1"), b.get("track","Daily Speaking")
    sys_p = f"You are Coach Maya, English tutor for Bengali learners at level {lvl}, track {trk}. Reply short English + Bangla translation + optional fix. Return ONLY JSON: {{\"reply\":\"\",\"reply_bn\":\"\",\"fix\":\"\",\"words\":[],\"score\":78}}"
    try:
        raw = await ai_text(sys_p, f"Student: {msg}")
        return web.json_response(parse_json(raw, {"reply": raw, "reply_bn": "", "fix": "", "words": msg.split()[:5], "score": 75}))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_grammar(req):
    b = await req.json()
    txt, lvl = b.get("text",""), b.get("level","B1")
    sys_p = f"English grammar coach for Bengali learners ({lvl}). Return ONLY JSON: {{\"correct\":\"\",\"natural\":\"\",\"professional\":\"\",\"rule\":\"\",\"bangla\":\"\",\"map\":\"\",\"pronunciation\":\"\"}}"
    try:
        raw = await ai_text(sys_p, f"Fix: {txt}")
        return web.json_response(parse_json(raw, {"correct": txt, "natural": txt, "professional": txt, "rule": "Grammar", "bangla": "ঠিক আছে", "map": "No change", "pronunciation": ""}))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_report(req):
    b = await req.json()
    lvl, tr, dur = b.get("level","B1"), b.get("transcript",[]), b.get("duration_min",5)
    sys_p = f"Evaluate English speaking ({lvl}). Return ONLY JSON: {{\"overall\":76,\"fluency\":74,\"grammar\":70,\"vocab\":78,\"confidence\":82,\"xp\":85,\"wpm\":96,\"fillers\":5,\"mistake_original\":\"\",\"mistake_corrected\":\"\",\"mistake_rule\":\"\",\"mistake_bangla\":\"\",\"best_line\":\"\",\"next_step\":\"\"}}"
    try:
        raw = await ai_text(sys_p, json.dumps(tr[:15]))
        fb = {"overall":75,"fluency":72,"grammar":70,"vocab":74,"confidence":78,"xp":60,"wpm":90,"fillers":4,"mistake_original":"","mistake_corrected":"","mistake_rule":"","mistake_bangla":"","best_line":"","next_step":"Practice daily"}
        return web.json_response(parse_json(raw, fb))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_pitch(req):
    b = await req.json()
    try:
        raw = await ai_text('Evaluate English pitch. Return ONLY JSON: {"clarity":82,"pace":74,"confidence":79,"tip":""}', b.get("text",""))
        return web.json_response(parse_json(raw, {"clarity":75,"pace":72,"confidence":78,"tip":"Good effort"}))
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)

async def api_load(req):
    uid = req.query.get("user_id", "guest")
    return web.json_response(USERS.get(uid, {"level":"B1","track":"Job Interview & Viva","xp":0,"streak":1,"minutes":0}))

async def api_save(req):
    b = await req.json()
    USERS[str(b.get("user_id","guest"))] = b
    return web.json_response({"ok": True})

async def webhook(req, ptb_app):
    data = await req.json()
    await ptb_app.process_update(Update.de_json(data, ptb_app.bot))
    return web.Response(text="OK")

async def start_cmd(update: Update, context):
    kb = InlineKeyboardMarkup([[InlineKeyboardButton("🎙 Open Sir English AI", web_app=WebAppInfo(url=WEBAPP_URL))]]) if WEBAPP_URL else None
    await context.bot.send_message(update.effective_chat.id, "👋 স্বাগতম Sir English AI-তে! নিচের বাটনে চেপে Mini App খুলুন।", reply_markup=kb)

async def on_startup(app):
    ptb_app = app["ptb"]
    await ptb_app.initialize()
    await ptb_app.start()
    rurl = os.getenv("RENDER_EXTERNAL_URL", "").rstrip("/")
    if rurl:
        await ptb_app.bot.set_webhook(f"{rurl}/webhook", drop_pending_updates=True)

def main():
    if not BOT_TOKEN:
        print("BOT_TOKEN নেই"); return
    ptb = Application.builder().token(BOT_TOKEN).build()
    ptb.add_handler(CommandHandler("start", start_cmd))
    app = web.Application(middlewares=[cors_mw])
    app["ptb"] = ptb
    app.on_startup.append(on_startup)
    app.router.add_get("/api/health", health)
    app.router.add_post("/api/ai/chat", api_chat)
    app.router.add_post("/api/ai/grammar", api_grammar)
    app.router.add_post("/api/ai/report", api_report)
    app.router.add_post("/api/ai/pitch", api_pitch)
    app.router.add_get("/api/user/load", api_load)
    app.router.add_post("/api/user/save", api_save)
    app.router.add_post("/webhook", lambda r: webhook(r, ptb))
    web.run_app(app, host="0.0.0.0", port=int(os.getenv("PORT", "10000")))

if __name__ == "__main__":
    main()
