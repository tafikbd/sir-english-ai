/* Coach Maya — Telegram Mini App
   Live English speaking practice. Audio playback uses the Web Audio API so it
   works inside Telegram Android WebView (no autoplay-blocked <audio>/new Audio()). */
(() => {
"use strict";

const API = "https://sir-english-ai.onrender.com";
const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { try { tg.ready(); tg.expand(); tg.setHeaderColor && tg.setHeaderColor("#0b0d14"); tg.setBackgroundColor && tg.setBackgroundColor("#0b0d14"); } catch (_) {} }

/* ---------- state ---------- */
const S = {
  level: "intermediate", track: "general", lang: "bn", scenario: "Daily conversation",
  auto: true, history: [], transcript: [], inCall: false, busy: false,
  startedAt: 0, timerId: null
};

/* ---------- tiny helpers ---------- */
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function haptic(t) { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(t || "light"); } catch (_) {} }
function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 3200);
}
function show(name) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-" + name).classList.add("active");
}
async function api(path, opts = {}, timeoutMs = 60000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(API + path, { ...opts, signal: ctl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res;
  } finally { clearTimeout(t); }
}
const postJSON = (path, body, timeout) =>
  api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, timeout);

/* ======================================================================
   AUDIO — Web Audio API (the Telegram WebView fix)
   ====================================================================== */
let audioCtx = null;
let currentSource = null;

async function unlockAudio() {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") { try { await audioCtx.resume(); } catch (_) {} }
  // Play one silent buffer inside the gesture so the context is fully unlocked.
  try {
    const b = audioCtx.createBuffer(1, 1, 22050);
    const s = audioCtx.createBufferSource();
    s.buffer = b; s.connect(audioCtx.destination); s.start(0);
  } catch (_) {}
}
// Re-unlock on every user gesture (covers the context being suspended/interrupted later).
["pointerdown", "touchstart", "click"].forEach(ev =>
  document.addEventListener(ev, () => {
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {} }
    if (audioCtx && audioCtx.state !== "running") audioCtx.resume().catch(() => {});
  }, { passive: true })
);

function decode(arrayBuffer) {
  // Callback form works on old WebViews that lack promise-based decodeAudioData.
  return new Promise((resolve, reject) => {
    const p = audioCtx.decodeAudioData(arrayBuffer, resolve, reject);
    if (p && p.catch) p.catch(reject);
  });
}
function stopSpeaking() {
  if (currentSource) { try { currentSource.onended = null; currentSource.stop(); } catch (_) {} currentSource = null; }
}
async function speak(text) {
  const clean = String(text || "").replace(/[*_#`~]/g, "").trim();
  if (!clean || !audioCtx) return;
  stopSpeaking();
  const res = await postJSON("/api/tts", { text: clean }, 45000);
  const buf = await decode(await res.arrayBuffer());
  if (audioCtx.state !== "running") { try { await audioCtx.resume(); } catch (_) {} }
  await new Promise((resolve) => {
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.onended = () => { if (currentSource === src) currentSource = null; resolve(); };
    currentSource = src;
    src.start(0);
  });
}

/* ======================================================================
   MICROPHONE + simple voice-activity detection
   ====================================================================== */
let micStream = null, recorder = null, chunks = [], vadTimer = null, analyser = null, micSrc = null;
let rec = { active: false, heard: false, lastVoice: 0, startedAt: 0 };

async function ensureMic() {
  if (micStream && micStream.getAudioTracks().some(t => t.readyState === "live")) return;
  micStream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
  });
  micSrc = audioCtx.createMediaStreamSource(micStream);
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  micSrc.connect(analyser); // analyser is not connected to destination -> no echo
}
function pickMime() {
  const c = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  for (const m of c) { if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m; }
  return "";
}
function level() {
  const d = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(d);
  let sum = 0;
  for (let i = 0; i < d.length; i++) { const v = (d[i] - 128) / 128; sum += v * v; }
  return Math.sqrt(sum / d.length);
}
async function startListening() {
  if (!S.inCall || S.busy || rec.active) return;
  try { await ensureMic(); } catch (e) { toast("Microphone blocked. Allow mic access or type instead."); setStatus("Mic unavailable", ""); return; }
  const mime = pickMime();
  chunks = [];
  recorder = mime ? new MediaRecorder(micStream, { mimeType: mime }) : new MediaRecorder(micStream);
  recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  recorder.onstop = onRecorded;
  rec = { active: true, heard: false, lastVoice: 0, startedAt: Date.now() };
  recorder.start(250);
  setStatus("Listening… speak now", "listening");
  $("btn-mic").classList.add("rec");
  haptic("light");
  vadTimer = setInterval(() => {
    const now = Date.now();
    if (level() > 0.02) { rec.heard = true; rec.lastVoice = now; }
    if (rec.heard && now - rec.lastVoice > 1500) stopListening();
    else if (!rec.heard && now - rec.startedAt > 9000) stopListening();
    else if (now - rec.startedAt > 40000) stopListening();
  }, 100);
}
function stopListening() {
  clearInterval(vadTimer);
  if (recorder && recorder.state !== "inactive") recorder.stop();
  rec.active = false;
  $("btn-mic").classList.remove("rec");
}
async function onRecorded() {
  const type = (recorder && recorder.mimeType) || "audio/webm";
  const blob = new Blob(chunks, { type });
  if (!S.inCall) return;
  if (!rec.heard || blob.size < 2500) {
    setStatus("Didn't catch that. Tap the mic.", "");
    if (S.auto) await sleep(400), startListening();
    return;
  }
  await handleVoice(blob);
}

/* ======================================================================
   CONVERSATION
   ====================================================================== */
function setStatus(t, cls) { const el = $("status"); el.textContent = t; el.className = "status " + (cls || ""); }
function addMsg(who, text, bn) {
  const d = document.createElement("div");
  d.className = "msg " + who;
  d.textContent = text;
  if (bn) { const b = document.createElement("span"); b.className = "bn"; b.textContent = bn; d.appendChild(b); }
  $("chat").appendChild(d); scrollChat(); return d;
}
function addFix(text) {
  const d = document.createElement("div"); d.className = "fix"; d.textContent = "✏️ " + text;
  $("chat").appendChild(d); scrollChat();
}
function addSys(text) { const d = document.createElement("div"); d.className = "sys"; d.textContent = text; $("chat").appendChild(d); scrollChat(); }
function scrollChat() { const c = $("chat"); c.scrollTop = c.scrollHeight; }

async function handleVoice(blob) {
  S.busy = true; setStatus("Transcribing…", "thinking");
  try {
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const fd = new FormData(); fd.append("file", blob, "speech." + ext);
    const r = await api("/api/ai/transcribe", { method: "POST", body: fd }, 60000);
    const { text } = await r.json();
    if (!text || !text.trim()) {
      S.busy = false; setStatus("Didn't catch that. Tap the mic.", "");
      if (S.auto && S.inCall) { await sleep(300); startListening(); }
      return;
    }
    await converse(text.trim());
  } catch (e) {
    S.busy = false; setStatus("Connection problem. Tap the mic to retry.", "");
    toast("Couldn't transcribe. The server may be waking up, try again.");
  }
}

async function converse(userText) {
  S.busy = true;
  addMsg("me", userText);
  setStatus("Maya is thinking…", "thinking");
  try {
    const r = await postJSON("/api/ai/chat", {
      message: userText, level: S.level, scenario: S.scenario,
      track: S.track, lang: S.lang, history: S.history.slice(-12)
    });
    const data = await r.json();
    const reply = data.reply || "";
    S.history.push({ role: "user", content: userText }, { role: "assistant", content: reply });
    S.transcript.push("Learner: " + userText, "Maya: " + reply);
    if (data.fix && String(data.fix).trim() && !/^(none|no|n\/a|-)$/i.test(String(data.fix).trim())) addFix(String(data.fix));
    addMsg("maya", reply, data.reply_bn);
    if (!S.inCall) return;
    setStatus("Maya is speaking…", "");
    $("avatar").classList.add("speaking");
    try { await speak(reply); }
    catch (e) { toast("Voice unavailable, showing text only."); }
    $("avatar").classList.remove("speaking");
  } catch (e) {
    setStatus("Connection problem. Try again.", "");
    toast("Couldn't reach Maya. Check your connection and retry.");
  } finally {
    S.busy = false;
  }
  if (S.inCall) {
    setStatus("Your turn", "");
    if (S.auto) { await sleep(250); startListening(); }
  }
}

/* ======================================================================
   CALL LIFECYCLE
   ====================================================================== */
async function startCall() {
  const btn = $("btn-start"); btn.disabled = true;
  try {
    await unlockAudio();                       // inside the tap gesture
    try { await ensureMic(); } catch (_) { toast("Mic not allowed. You can still type."); }
    S.history = []; S.transcript = []; S.inCall = true; S.busy = false;
    $("chat").innerHTML = ""; $("inp-text").value = "";
    show("call"); setStatus("Connecting…", "thinking");
    S.startedAt = Date.now();
    clearInterval(S.timerId);
    S.timerId = setInterval(() => {
      const s = Math.floor((Date.now() - S.startedAt) / 1000);
      $("timer").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    }, 1000);
    addSys("Topic: " + S.scenario + " · " + S.level);
    await converse("Hello Maya, let's start our practice.");
  } finally { btn.disabled = false; }
}

async function endCall() {
  if (!S.inCall) return;
  S.inCall = false;
  stopListening(); stopSpeaking(); clearInterval(S.timerId);
  $("avatar").classList.remove("speaking");
  const minutes = Math.max(1, Math.round((Date.now() - S.startedAt) / 60000));
  const userTurns = S.transcript.filter(l => l.startsWith("Learner:")).length;
  show("report");
  const out = $("report-out");
  if (userTurns < 1) { out.innerHTML = '<div class="res"><p>No speaking yet, so there is no report. Start a call and say a few sentences.</p></div>'; return; }
  out.innerHTML = '<div class="loading">Preparing your report…</div>';
  try {
    const r = await postJSON("/api/ai/report", {
      level: S.level, topic: S.scenario, duration_min: minutes, transcript: S.transcript.join("\n")
    }, 90000);
    renderReport(await r.json());
  } catch (e) {
    out.innerHTML = '<div class="res"><p>Couldn\'t build the report right now. Please try another call later.</p></div>';
  }
}

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function block(title, text, cls) {
  if (!text) return null;
  const d = el("div", "res " + (cls || "")); d.appendChild(el("h4", null, title)); d.appendChild(el("p", null, text)); return d;
}
function renderReport(d) {
  const out = $("report-out"); out.innerHTML = "";
  const sc = el("div", "scores");
  const add = (label, v, main) => {
    if (v == null) return;
    const s = el("div", "score" + (main ? " main" : "")); s.appendChild(el("b", null, String(v))); s.appendChild(el("span", null, label)); sc.appendChild(s);
  };
  add("Overall", d.overall, true); add("Fluency", d.fluency); add("Grammar", d.grammar);
  add("Vocabulary", d.vocab); add("Confidence", d.confidence); add("XP earned", d.xp);
  out.appendChild(sc);
  if (d.mistake_original) {
    const m = el("div", "res");
    m.appendChild(el("h4", null, "Top mistake"));
    m.appendChild(el("p", null, "✗ " + d.mistake_original));
    m.appendChild(el("p", null, "✓ " + (d.mistake_corrected || "")));
    out.appendChild(m);
    [block("Rule", d.mistake_rule), block("বাংলায়", d.mistake_bangla)].forEach(b => b && out.appendChild(b));
  }
  [block("Best line", d.best_line, "good"), block("Next step", d.next_step)].forEach(b => b && out.appendChild(b));
}

/* ======================================================================
   GRAMMAR TAB
   ====================================================================== */
async function checkGrammar() {
  const text = $("inp-grammar").value.trim();
  if (!text) return toast("Write a sentence first.");
  const out = $("grammar-out"), btn = $("btn-grammar");
  btn.disabled = true; out.innerHTML = '<div class="loading">Checking…</div>';
  try {
    const r = await postJSON("/api/ai/grammar", { text, level: S.level });
    const d = await r.json(); out.innerHTML = "";
    [block("Correct", d.correct, "good"), block("More natural", d.natural), block("Professional", d.professional),
     block("Rule", d.rule), block("বাংলায়", d.bangla), block("Sentence map", d.map), block("Pronunciation", d.pronunciation)]
      .forEach(b => b && out.appendChild(b));
  } catch (e) {
    out.innerHTML = ""; toast("Couldn't check right now. Try again.");
  } finally { btn.disabled = false; }
}

/* ======================================================================
   WIRING
   ====================================================================== */
function bindSeg(id, key) {
  const seg = $(id);
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    seg.querySelectorAll("button").forEach(x => x.classList.remove("on"));
    b.classList.add("on"); S[key] = b.dataset.v; haptic("light");
  });
}
bindSeg("seg-level", "level"); bindSeg("seg-track", "track"); bindSeg("seg-lang", "lang");
$("sel-scenario").addEventListener("change", (e) => { S.scenario = e.target.value; });
$("chk-auto").addEventListener("change", (e) => { S.auto = e.target.checked; });

document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => show(t.dataset.go)));
$("btn-start").addEventListener("click", startCall);
$("btn-end").addEventListener("click", endCall);
$("btn-report-home").addEventListener("click", () => show("home"));
$("btn-grammar").addEventListener("click", checkGrammar);

$("btn-mic").addEventListener("click", async () => {
  await unlockAudio();
  if (!S.inCall) return;
  if (rec.active) { stopListening(); return; }       // tap again = send now
  if (S.busy) { stopSpeaking(); return; }            // tap while Maya talks = skip her
  startListening();
});
$("btn-bn").addEventListener("click", (e) => {
  const hidden = document.body.classList.toggle("hide-bn");
  e.currentTarget.classList.toggle("on", !hidden);
});
$("form-text").addEventListener("submit", async (e) => {
  e.preventDefault();
  const inp = $("inp-text"), v = inp.value.trim();
  if (!v || S.busy || !S.inCall) return;
  await unlockAudio();
  stopListening(); inp.value = "";
  converse(v);
});

// Pause everything if the app is backgrounded.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { stopListening(); stopSpeaking(); }
});
})();
