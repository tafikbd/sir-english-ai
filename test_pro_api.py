"""Backend tests for the Professional Skills Academy endpoints.
Run from the project directory: DATABASE_PATH=/tmp/x.sqlite3 python3 -m unittest /home/claude/tests/test_pro_api.py
"""
import os, sys, json, unittest, tempfile, importlib
PROJ = os.environ.get("PROJ", os.getcwd())
sys.path.insert(0, PROJ)
os.environ["DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "t.sqlite3")
from aiohttp.test_utils import TestClient, TestServer
import bot  # noqa: E402  (run from the project root)

import academy_pro as _pro
W1_RIGHT = [q["answer"] for q in _pro.CONTENT["communication"][1][1]["quiz"]]
ANSWERS_WRONG = [(a + 1) % 4 for a in W1_RIGHT]  # every week-1 answer wrong, all indices valid

class ProAPI(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        bot.init_db()
        self.client = TestClient(TestServer(bot.make_app()))
        await self.client.start_server()
        self.tok = await self._session()

    async def asyncTearDown(self):
        await self.client.close()

    async def _session(self):
        r = await self.client.post("/api/session")
        return (await r.json())["session"]

    def h(self, tok=None):
        return {"X-Session": tok or self.tok}

    async def test_unauthenticated_rejected(self):
        for path in ["/api/pro/overview", "/api/pro/module?course=communication&module=1"]:
            r = await self.client.get(path)
            self.assertEqual(r.status, 401, path)
        r = await self.client.post("/api/pro/lesson", json={})
        self.assertEqual(r.status, 401)
        r = await self.client.post("/api/pro/quiz", json={})
        self.assertEqual(r.status, 401)

    async def test_overview_structure_and_gating(self):
        r = await self.client.get("/api/pro/overview", headers=self.h())
        self.assertEqual(r.status, 200)
        d = await r.json()
        self.assertEqual(len(d["courses"]), 3)
        for c in d["courses"]:
            self.assertEqual(len(c["modules"]), 12)
            self.assertEqual(c["modules_total"], 12)
        comm = next(c for c in d["courses"] if c["id"] == "communication")
        m1 = comm["modules"][0]
        self.assertTrue(m1["available"]); self.assertTrue(m1["unlocked"]); self.assertFalse(m1["complete"])
        self.assertEqual(len(m1["weeks"]), 4)
        self.assertTrue(comm["modules"][1]["available"])     # module 2 is published
        self.assertFalse(comm["modules"][1]["unlocked"])     # but locked until module 1 is complete
        self.assertFalse(comm["modules"][3]["available"])    # module 4 is not published

    async def test_module_content_hides_answers(self):
        r = await self.client.get("/api/pro/module?course=communication&module=1", headers=self.h())
        self.assertEqual(r.status, 200)
        text = await r.text()
        self.assertNotIn('"answer"', text)
        self.assertNotIn('"explain"', text)
        d = json.loads(text)
        self.assertEqual([w["week"] for w in d["weeks"]], [1, 2, 3, 4])
        self.assertTrue(d["weeks"][0]["unlocked"])
        self.assertFalse(d["weeks"][1]["unlocked"])

    async def test_unpublished_module_not_found_and_locked(self):
        r = await self.client.get("/api/pro/module?course=communication&module=2", headers=self.h())
        self.assertEqual(r.status, 403)  # published but locked until module 1 is complete
        r = await self.client.get("/api/pro/module?course=communication&module=4", headers=self.h())
        self.assertEqual(r.status, 404)  # not published: checked before the lock
        r = await self.client.get("/api/pro/module?course=communication&module=99", headers=self.h())
        self.assertEqual(r.status, 400)
        r = await self.client.get("/api/pro/module?course=nope&module=1", headers=self.h())
        self.assertEqual(r.status, 400)
        r = await self.client.get("/api/pro/module?course=communication&module=abc", headers=self.h())
        self.assertEqual(r.status, 400)

    async def test_lesson_rules(self):
        async def lesson(w, l, body=None):
            return await self.client.post("/api/pro/lesson", headers=self.h(),
                json=body or {"course": "communication", "module": 1, "week": w, "lesson": l})
        r = await lesson(1, 9); self.assertEqual(r.status, 400)
        r = await self.client.post("/api/pro/lesson", headers=self.h(), json={"course": "communication", "module": 1, "week": 1})
        self.assertEqual(r.status, 400)
        r = await self.client.post("/api/pro/lesson", headers=self.h(), json={"course": "communication", "module": 1, "week": True, "lesson": 1})
        self.assertEqual(r.status, 400)
        r = await lesson(2, 1); self.assertEqual(r.status, 403)   # week 2 locked
        r = await lesson(1, 1); d = await r.json()
        self.assertEqual(r.status, 200); self.assertEqual(d["xp_awarded"], 5)
        r = await lesson(1, 1); d = await r.json()
        self.assertEqual(d["xp_awarded"], 0)  # no double XP
        self.assertEqual(d["state"]["lessons_done"], 1)

    async def test_quiz_rules_and_grading(self):
        base = {"course": "communication", "module": 1}
        r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": 1, "answers": [0]*5})
        self.assertEqual(r.status, 409)  # lessons not finished
        for l in (1, 2):
            await self.client.post("/api/pro/lesson", headers=self.h(), json={**base, "week": 1, "lesson": l})
        r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": 1, "answers": [0]*4})
        self.assertEqual(r.status, 400)  # wrong length
        r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": 1, "answers": ["0"]*5})
        self.assertEqual(r.status, 400)  # strings rejected
        r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": 1, "answers": ANSWERS_WRONG})
        d = await r.json()
        self.assertEqual(d["result"]["percent"], 0); self.assertFalse(d["result"]["passed"]); self.assertEqual(d["xp_awarded"], 0)
        self.assertEqual(d["state"]["quiz_attempts"], 1); self.assertFalse(d["state"]["complete"])
        r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": 1, "answers": W1_RIGHT})
        d = await r.json()
        self.assertEqual(d["result"]["percent"], 100); self.assertTrue(d["result"]["passed"])
        self.assertEqual(d["xp_awarded"], 20)
        self.assertEqual(d["state"]["quiz_best"], 100); self.assertTrue(d["state"]["complete"])
        r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": 1, "answers": ANSWERS_WRONG})
        d = await r.json()
        self.assertEqual(d["state"]["quiz_best"], 100)  # best score kept
        self.assertEqual(d["xp_awarded"], 0)
        # week 2 now unlocked
        r = await self.client.post("/api/pro/lesson", headers=self.h(), json={**base, "week": 2, "lesson": 1})
        self.assertEqual(r.status, 200)

    async def test_full_module_completion_unlocks_nothing_extra(self):
        base = {"course": "communication", "module": 1}
        import academy_pro as pro
        for w in range(1, 5):
            good_w = [q["answer"] for q in pro.CONTENT["communication"][1][w]["quiz"]]
            for l in (1, 2):
                r = await self.client.post("/api/pro/lesson", headers=self.h(), json={**base, "week": w, "lesson": l})
                self.assertEqual(r.status, 200, (w, l))
            r = await self.client.post("/api/pro/quiz", headers=self.h(), json={**base, "week": w, "answers": good_w})
            d = await r.json()
            self.assertTrue(d["result"]["passed"], (w, d["result"]["percent"]))
        r = await self.client.get("/api/pro/overview", headers=self.h())
        comm = next(c for c in (await r.json())["courses"] if c["id"] == "communication")
        self.assertTrue(comm["modules"][0]["complete"])
        self.assertEqual(comm["modules_complete"], 1)
        self.assertTrue(comm["modules"][1]["unlocked"])   # module 2 opens after module 1
        r = await self.client.get("/api/user/load", headers=self.h())
        self.assertEqual((await r.json())["xp"], 4 * 2 * 5 + 4 * 20)

    async def test_modules_1_to_3_complete_and_gate_in_order(self):
        import academy_pro as pro
        async def finish(m):
            for w in range(1, 5):
                for l in range(1, pro.week_lessons("communication", m, w) + 1):
                    r = await self.client.post("/api/pro/lesson", headers=self.h(), json={"course": "communication", "module": m, "week": w, "lesson": l})
                    self.assertEqual(r.status, 200, (m, w, l))
                ans = [q["answer"] for q in pro.CONTENT["communication"][m][w]["quiz"]]
                r = await self.client.post("/api/pro/quiz", headers=self.h(), json={"course": "communication", "module": m, "week": w, "answers": ans})
                self.assertTrue((await r.json())["result"]["passed"], (m, w))
        # module 3 cannot be started before module 2
        r = await self.client.post("/api/pro/lesson", headers=self.h(), json={"course": "communication", "module": 3, "week": 1, "lesson": 1})
        self.assertEqual(r.status, 403)
        for m in (1, 2, 3):
            await finish(m)
        r = await self.client.get("/api/pro/overview", headers=self.h())
        comm = next(c for c in (await r.json())["courses"] if c["id"] == "communication")
        self.assertEqual(comm["modules_complete"], 3)
        self.assertFalse(comm["modules"][3]["unlocked"])  # module 4 not published
        r = await self.client.get("/api/user/load", headers=self.h())
        self.assertEqual((await r.json())["xp"], 3 * (8 * 5 + 4 * 20))

    async def test_correct_answers_are_spread_across_positions(self):
        import academy_pro as pro, collections
        c = collections.Counter(q["answer"] for m in pro.CONTENT["communication"].values() for wk in m.values() for q in wk["quiz"])
        self.assertGreaterEqual(len(c), 3)
        self.assertLess(max(c.values()) / sum(c.values()), 0.5)

    async def test_separate_users_and_save_does_not_wipe_progress(self):
        other = await self._session()
        base = {"course": "communication", "module": 1, "week": 1, "lesson": 1}
        await self.client.post("/api/pro/lesson", headers=self.h(), json=base)
        # the existing sync endpoint overwrites users.data; academy progress must survive
        r = await self.client.post("/api/user/save", headers=self.h(), json={"name": "A", "data": {"vocab": [], "lang": "en"}})
        self.assertEqual(r.status, 200)
        r = await self.client.get("/api/pro/overview", headers=self.h(other))
        o = next(c for c in (await r.json())["courses"] if c["id"] == "communication")
        self.assertEqual(o["modules"][0]["weeks"][0]["lessons_done"], 0)
        r = await self.client.get("/api/pro/overview", headers=self.h())
        m = next(c for c in (await r.json())["courses"] if c["id"] == "communication")["modules"][0]
        self.assertEqual(m["weeks"][0]["lessons_done"], 1)

    async def test_existing_routes_still_registered(self):
        paths = set()
        for res in bot.make_app().router.resources():
            paths.add(res.canonical)
        for p in ["/api/health", "/api/session", "/api/ai/chat", "/api/tts", "/api/ai/transcribe", "/api/ai/grammar",
                  "/api/ai/report", "/api/ai/pitch", "/api/ai/gen", "/api/ai/upload", "/api/quiz/questions",
                  "/api/quiz/score", "/api/user/load", "/api/user/save", "/api/leaderboard", "/api/pro/overview",
                  "/api/pro/module", "/api/pro/lesson", "/api/pro/quiz"]:
            self.assertIn(p, paths, p)

if __name__ == "__main__":
    unittest.main()
