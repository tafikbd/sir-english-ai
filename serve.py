import os, sys, asyncio, tempfile
sys.path.insert(0, os.environ["PROJ"]); os.environ["DATABASE_PATH"] = os.environ.get("DB", os.path.join(tempfile.mkdtemp(), "ui.sqlite3"))
import bot
from aiohttp import web
async def main():
    runner = web.AppRunner(bot.make_app()); await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", int(os.environ.get("PORT", "8765"))).start()
    print("serving", flush=True); await asyncio.Event().wait()
asyncio.run(main())
