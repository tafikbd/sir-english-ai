const tg = window.Telegram && Telegram.WebApp;
if (tg) { try { tg.ready(); tg.expand(); } catch (e) {} }
const $ = s => document.querySelector(s);
const API = "https://sir-english-ai.onrender.com";
const LV = ["A1","A2","B1","B2","C1","C2"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// ইনজেক্ট করা হবে এমন এক্সট্রা CSS (style.css বদলাতে হবে না)
const st = document.createElement("style");
st.textContent = `
.call-wrap{display:flex;flex-direction:column;min-height:calc(100vh - 130px);text-align:center}
.call-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;text-align:left}
.call-avatar{width:64px;height:64px;border-radius:50%;margin:6px auto;display:grid;place-items:center;font-size:30px;background:linear-gradient(135deg,#4f7cff,#8b5cf6);box-shadow:0 0 26px #6366f188}
.call-status{font-size:14px;font-weight:700;color:var(--cy);letter-spacing:.5px;margin:6px 0}
.orb-big{width:130px;height:130px;border-radius:50%;margin:14px auto;background:radial-gradient(circle at 35% 30%,#f0abfc,#a21caf 60%,#4c1d95);box-shadow:0 0 60px #d946ef88,0 0 0 16px #d946ef22;animation:pulse 1.8s infinite;transition:.3s}
.orb-big.listening{background:radial-gradient(circle at 35% 30%,#67e8f9,#0891b2 60%,#164e63);box-shadow:0 0 55px #22d3ee88,0 0 0 16px #22d3ee22}
.orb-big.hearing{animation:pulse .7s infinite;background:radial-gradient(circle at 35% 30%,#86efac,#16a34a 60%,#14532d);box-shadow:0 0 65px #22c55e99}
.orb-big.thinking{animation:spin 1.1s linear infinite}
.orb-big.speaking{background:radial-gradient(circle at 35% 30%,#f0abfc,#a21c55 60%,#4c1d95);animation:pulse 1s infinite}
.call-box{flex:1;min-height:160px;max-height:40vh;overflow-y:auto;padding:10px;border-radius:20px;border:1px solid var(--bd);background:var(--card);margin:8px 0;text-align:left}
.call-bub{max-width:90%;padding:10px 13px;border-radius:16px;margin:6px 0;background:#1e2a4a;border:1px solid var(--bd);font-size:14.5px;line-height:1.45}
.call-bub.me{margin-left:auto;background:linear-gradient(135deg,#4f7cff,#8b5cf6);color:#fff;border-color:transparent}
.call-bn{display:block;margin-top:5px;font-size:12.5px;color:#b7c4ff}
.call-fix{display:inline-block;margin-top:5px;font-size:12px;color:#fbbf24;background:#fbbf2422;padding:2px 8px;border-radius:99px}
.call-controls{display:flex;justify-content:center;align-items:center;gap:18px;margin-top:10px}
.cc-btn{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;font-size:20px;background:#ffffff16;border:1px solid var(--bd);color:var(--tx)}
.cc-btn.end{width:68px;height:68px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;border:0;box-shadow:0 0 26px #ef444488}
.cc-btn.mute.off{background:#f59e0b55;border-color:#f59e0b}
.call-typebar{display:flex;gap:8px;align-items:center;background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:6px 10px;margin-top:10px}
.call-typebar input{flex:1;background:transparent;border:0;outline:0;color:var(--tx);font:inherit;padding:8px 4px}
.call-typebar button{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#38d6ff,#6366f1);color:#fff;border:0;font-size:15px}
`;
document.head.appendChild(st);

// অডিও আনলক (Telegram WebView-তে প্রথম ট্যাপের পর সাউন্ড বাজে)
const audioEl = new Audio();
let unlocked = false;
document.addEventListener("click", () => {
  if (!unlocked) {
    unlocked = true;
    try {
      audioEl.muted = true;
      audioEl.play().catch(()=>{});
      audioEl.muted = false;
    } catch(e){}
  }
}, { once: true });

function stopAudio() {
  try { audioEl.pause(); audioEl.currentTime = 0; } catch(e){}
  try { window.speechSynthesis && speechSynthesis.cancel(); } catch(e){}
}

function speakText(text, onDone) {
  stopAudio();
  const clean = String(text || "").replace(/[*_#`]/g, "").slice(0, 220);
  if (!clean) { onDone && onDone(); return; }
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=${encodeURIComponent(clean)}`;
  audioEl.src = url;
  audioEl.onended = () => { onDone && onDone(); };
  audioEl.onerror = () => {
    try {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "en-US";
      u.onend = () => { onDone && onDone(); };
      speechSynthesis.speak(u);
    } catch(e) { onDone && onDone(); }
  };
  audioEl.play().catch(() => {
    try {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "en-US";
      u.onend = () => { onDone && onDone(); };
      speechSynthesis.speak(u);
    } catch(e) { onDone && onDone(); }
  });
}

const S = {
  screen: "home",          // home | call | grammar | vocab | me | report
  tab: "home",
  lang: "en",
  theme: "dark",
  level: 2,                // B1
  track: "Daily Speaking",
  xp: 120,
  callActive: false,
  callState: "idle",       // idle | listening | hearing | thinking | speaking | muted
  muted: false,
  messages: [],
  report: null,
  grammarInput: "Yesterday I go to market and buy some vegetable.",
  grammarResult: null,
  grammarTab: 0,
  vocabIdx: 0,
  vocabFlip: false,
  busy: false,
  sessionStart: 0,
};

// ভয়েস ডিটেকশন (VAD) ভেরিয়েবল
let mediaStream = null, audioCtx = null, analyser = null, vadTimer = null;
let recorder = null, chunks = [], isRecording = false;
let speechStartAt = 0, silenceSince = 0;
const SPEAK_THRESHOLD = 0.045; // ভলিউম থ্রেশহোল্ড
const SILENCE_MS = 1100;       // কতক্ষণ চুপ থাকলে কথা শেষ ধরা হবে

function toast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "on";
  setTimeout(() => el.className = "", 2500);
}
function setCallState(s) {
  S.callState = s;
  render();
}

function render() {
  document.documentElement.lang = S.lang;
  document.body.className = S.theme;
  const app = $("#app"), nav = $("#nav");
  const t = (en, bn) => S.lang === "bn" ? bn : en;

  // ---------- LIVE CALL SCREEN ----------
  if (S.screen === "call") {
    nav.style.display = "none";
    const stText = {
      idle: t("Ready to start call", "কল শুরু করার জন্য প্রস্তুত"),
      listening: t("Listening… Speak in English", "শুনছি… ইংরেজিতে বলুন"),
      hearing: t("Hearing you…", "আপনার কথা শুনছি…"),
      thinking: t("Coach is thinking…", "কোচ ভাবছে…"),
      speaking: t("Coach Maya is speaking…", "কোচ মায়া বলছে…"),
      muted: t("Mic muted", "মাইক বন্ধ"),
    }[S.callState] || "Ready";

    app.innerHTML = `
      <div class="call-wrap">
        <div class="call-top">
          <button class="pill" data-a="endCall"><i class="fa-solid fa-chevron-left"></i></button>
          <b>🎙 Live Call • Coach Maya</b>
          <button class="pill" data-a="toggleLang">${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</button>
        </div>
        <div class="call-avatar">👩‍🏫</div>
        <div class="call-status">${stText}</div>
        <div class="orb-big ${S.callState}"></div>
        <div class="call-box" id="callBox">
          ${S.messages.length ? S.messages.map(m => `
            <div class="call-bub ${m.role==="user"?"me":""}">
              ${esc(m.text)}
              ${m.bn ? `<span class="call-bn">🇧🇩 ${esc(m.bn)}</span>` : ""}
              ${m.fix ? `<br><span class="call-fix">✎ ${esc(m.fix)}</span>` : ""}
            </div>
          `).join("") : `
            <div style="text-align:center;padding:18px;color:var(--mu);font-size:13px">
              ${t("Tap the green button below to start talking. Stop speaking and Coach Maya will reply automatically.", "নিচের সবুজ বাটনে চাপ দিয়ে কথা বলা শুরু করুন। আপনি থামলেই কোচ মায়া নিজে থেকে উত্তর দেবে।")}
            </div>
          `}
        </div>
        <div class="call-controls">
          <button class="cc-btn mute ${S.muted?"off":""}" data-a="toggleMute" title="Mute">
            <i class="fa-solid fa-${S.muted?"microphone-slash":"microphone"}"></i>
          </button>
          <button class="cc-btn end" data-a="toggleCall" title="Start/End">
            <i class="fa-solid fa-${S.callActive?"phone-slash":"phone"}"></i>
          </button>
          <button class="cc-btn" data-a="showReport" title="Report">
            <i class="fa-solid fa-chart-simple"></i>
          </button>
        </div>
        <div class="call-typebar">
          <input id="callInput" type="text" placeholder="${t("Or type in English…","অথবা ইংরেজিতে লিখুন…")}" />
          <button data-a="sendTyped"><i class="fa-solid fa-paper-plane"></i></button>
        </div>
      </div>`;
    const box = $("#callBox");
    if (box) box.scrollTop = box.scrollHeight;
    const inp = $("#callInput");
    if (inp) inp.onkeydown = e => { if (e.key === "Enter") sendTyped(); };
    return;
  }

  // ---------- REPORT SCREEN ----------
  if (S.screen === "report" && S.report) {
    nav.style.display = "none";
    const r = S.report;
    app.innerHTML = `
      <div class="row sb"><button class="pill" data-a="goHome"><i class="fa-solid fa-chevron-left"></i></button><b>Report Card</b><span></span></div>
      <div class="card c glow" style="margin-top:10px">
        <div class="ring big" style="--p:${r.overall||75};--c:#38d6ff"><b>${r.overall||75}</b></div>
        <br><span class="tag gn">✦ +${r.xp||60} XP</span>
      </div>
      <div class="g g2">
        <div class="c card"><b>${r.fluency||72}</b><br><small>Fluency</small></div>
        <div class="c card"><b>${r.grammar||70}</b><br><small>Grammar</small></div>
        <div class="c card"><b>${r.vocab||74}</b><br><small>Vocabulary</small></div>
        <div class="c card"><b>${r.confidence||80}</b><br><small>Confidence</small></div>
      </div>
      ${r.mistake_original ? `<div class="card"><b>Correction</b><div class="card rdc" style="margin:6px 0">❌ ${esc(r.mistake_original)}</div><div class="card gn" style="margin:6px 0">✅ ${esc(r.mistake_corrected||"")}</div><small>${esc(r.mistake_bangla||"")}</small></div>` : ""}
      ${r.best_line ? `<div class="card gn">✦ <b>Best line</b><br><i>${esc(r.best_line)}</i></div>` : ""}
      <div class="card"><b>Next step</b><br>${esc(r.next_step || "Practice 5 minutes daily.")}</div>
      <button class="btn" data-a="goHome">Back to Home</button>`;
    return;
  }

  // ---------- MAIN NAV ----------
  nav.style.display = "flex";
  nav.innerHTML = [
    ["home","house","Home","হোম"],
    ["grammar","pen-to-square","Fix","ঠিক"],
    ["call","phone","Call","কল"],
    ["vocab","book","Words","শব্দ"],
    ["me","user","Me","আমি"],
  ].map(x => `<button class="${S.tab===x[0]?"on":""} ${x[0]==="call"?"talk":""}" data-a="tab" data-v="${x[0]}">
    <i class="fa-solid fa-${x[1]}"></i>${S.lang==="bn"?x[3]:x[2]}
  </button>`).join("");

  if (S.tab === "call") { S.screen = "call"; return render(); }

  if (S.tab === "home") {
    app.innerHTML = `
      <div class="row sb">
        <b style="font-size:19px">✈️ Sir English AI</b>
        <div class="row">
          <button class="pill" data-a="theme"><i class="fa-solid fa-circle-half-stroke"></i></button>
          <button class="pill" data-a="toggleLang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button>
        </div>
      </div>
      <div class="card glow" style="margin-top:12px;text-align:center">
        <div class="call-avatar">👩‍🏫</div>
        <b style="font-size:20px">${t("Live Voice Call with Coach Maya","কোচ মায়ার সাথে লাইভ ভয়েস কলে কথা বলুন")}</b>
        <p class="mu" style="margin-top:4px">${t("Hands-free conversation • AI speaks back","হ্যান্ডস-ফ্রি কথোপকথন • AI নিজেই কণ্ঠে উত্তর দেবে")}</p>
        <button class="btn" style="margin-top:12px" data-a="startCallFromHome">📞 ${t("Start Live Call","লাইভ কল শুরু করুন")}</button>
      </div>
      <h2>${t("Level","লেভেল")} (CEFR)</h2>
      <div class="row wrap">
        ${LV.map((l,i)=>`<button class="pill ${S.level===i?"on":""}" data-a="setLevel" data-v="${i}">${l}</button>`).join("")}
      </div>
      <div class="card" style="margin-top:12px">
        <b>${t("Practice Topic","প্র্যাকটিসের বিষয়")}</b>
        <div class="row wrap" style="margin-top:8px">
          ${["Daily Speaking","Job Interview & Viva","Restaurant","Airport","IELTS Academic"].map(x=>`<button class="pill ${S.track===x?"on":""}" data-a="setTrack" data-v="${x}">${x}</button>`).join("")}
        </div>
      </div>
    `;
    return;
  }

  if (S.tab === "grammar") {
    const r = S.grammarResult;
    app.innerHTML = `
      <div class="row sb"><b style="font-size:19px">✍️ Grammar Fix</b>
        <button class="pill" data-a="toggleLang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button>
      </div>
      <div class="card" style="margin-top:10px">
        <textarea id="gIn" rows="3" style="width:100%;background:transparent;border:0;color:var(--tx);font:inherit;outline:0">${esc(S.grammarInput)}</textarea>
      </div>
      <button class="btn" data-a="fixGrammar">✦ ${t("Fix with AI","AI দিয়ে ঠিক করুন")}</button>
      ${r ? `
        <div class="card glow" style="margin-top:12px">
          <div class="tabs">
            ${["Correct","Natural","Professional"].map((x,i)=>`<button class="${S.grammarTab===i?"on":""}" data-a="gTab" data-v="${i}">${x}</button>`).join('')}
          </div>
          <p class="c" style="font-size:17px;line-height:1.6;margin:8px 0">${esc([r.correct,r.natural,r.professional][S.grammarTab] || r.correct || "")}</p>
          ${r.rule ? `<div class="c"><span class="tag am">💡 ${esc(r.rule)}</span></div>` : ""}
          ${r.bangla ? `<div class="card" style="margin-top:8px;font-size:13.5px">${esc(r.bangla)}</div>` : ""}
          ${r.map ? `<p class="c" style="color:var(--em);margin-top:6px"><b>${esc(r.map)}</b></p>` : ""}
        </div>
      ` : ""}`;
    return;
  }

  if (S.tab === "vocab") {
    const words = [
      {w:"reliable", ipa:"/rɪˈlaɪəbəl/", en:"can be trusted to do what is expected", bn:"নির্ভরযোগ্য", ex:"She is a reliable team member."},
      {w:"achieve", ipa:"/əˈtʃiːv/", en:"to succeed in doing something", bn:"অর্জন করা", ex:"I want to achieve my goal."},
      {w:"deadline", ipa:"/ˈdedlaɪn/", en:"the time by which work must be done", bn:"সময়সীমা", ex:"The deadline is Friday."},
    ];
    const w = words[S.vocabIdx % words.length];
    app.innerHTML = `
      <div class="row sb"><b style="font-size:19px">📚 Vocabulary</b>
        <button class="pill" data-a="toggleLang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button>
      </div>
      <div class="card c glow" style="margin-top:12px;min-height:220px" data-a="flipVocab">
        <span class="tag">${S.vocabFlip ? "MEANING" : "WORD"}</span>
        ${!S.vocabFlip ? `
          <h1 style="font-size:40px;margin:12px 0 4px">${w.w}</h1>
          <div style="color:var(--cy);font-size:19px">${w.ipa}</div>
          <p class="mu" style="margin-top:18px">Tap card to flip</p>
        ` : `
          <h2 style="margin:10px 0">${w.w}</h2>
          <p style="margin:8px 0"><b>EN:</b> ${w.en}</p>
          <p style="margin:8px 0"><b>বাংলা:</b> ${w.bn}</p>
          <p style="margin:8px 0"><i>"${w.ex}"</i></p>
        `}
      </div>
      <div class="g g2">
        <button class="btn o" data-a="speakWord">🔊 Listen</button>
        <button class="btn" data-a="nextWord">Next →</button>
      </div>`;
    return;
  }

  if (S.tab === "me") {
    app.innerHTML = `
      <div class="row sb"><b style="font-size:19px">👤 Profile</b>
        <button class="pill" data-a="toggleLang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button>
      </div>
      <div class="card glow" style="margin-top:12px">
        <b>Level ${LV[S.level]}</b>
        <p class="mu">Track: ${esc(S.track)} • XP: ${S.xp}</p>
        <div class="row wrap" style="margin-top:8px">
          ${LV.map((l,i)=>`<button class="pill ${S.level===i?"on":""}" data-a="setLevel" data-v="${i}">${l}</button>`).join("")}
        </div>
      </div>`;
  }
}

async function apiPost(path, body) {
  const ctrl = new AbortController();
  const tm = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await fetch(API + path, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
    return d;
  } finally {
    clearTimeout(tm);
  }
}

// ---------- HAND-OFF TO AI ----------
async function processUserTurn(text) {
  if (!text || S.busy) return;
  S.busy = true;
  stopAudio();
  S.messages.push({ role: "user", text });
  setCallState("thinking");

  try {
    const res = await apiPost("/api/ai/chat", {
      message: text,
      level: LV[S.level],
      track: S.track,
      scenario: "Live free speaking call",
      lang: S.lang,
      history: S.messages.slice(-8).map(m => ({ role: m.role === "user" ? "user" : "assistant", text: m.text }))
    });
    S.messages.push({
      role: "ai",
      text: res.reply || "Good! Tell me more.",
      bn: res.reply_bn || "",
      fix: res.fix || ""
    });
    S.busy = false;
    setCallState("speaking");
    speakText(res.reply || "Good! Tell me more.", () => {
      if (S.callActive) setCallState("listening");
      else setCallState("idle");
      resumeVAD();
    });
  } catch (e) {
    S.busy = false;
    S.messages.push({
      role: "ai",
      text: "Server is waking up. Please wait a few seconds.",
      bn: "সার্ভার জাগছে, একটু পরে আবার বলুন।"
    });
    setCallState(S.callActive ? "listening" : "idle");
    resumeVAD();
  }
}

// ---------- VAD + AUTO RECORDING ----------
function pauseVAD() {
  if (vadTimer) { clearInterval(vadTimer); vadTimer = null; }
}
function resumeVAD() {
  if (!S.callActive || S.muted || !analyser) return;
  pauseVAD();
  silenceSince = 0;
  vadTimer = setInterval(() => {
    if (!analyser || S.muted || !S.callActive) return;
    if (S.callState === "thinking" || S.callState === "speaking") return;

    const arr = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(arr);
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = (arr[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / arr.length);

    if (rms > SPEAK_THRESHOLD) {
      silenceSince = 0;
      if (!isRecording) {
        startChunkRecording();
      }
      if (S.callState !== "hearing") setCallState("hearing");
    } else if (isRecording) {
      if (!silenceSince) silenceSince = Date.now();
      if (Date.now() - silenceSince > SILENCE_MS) {
        stopChunkRecording();
      }
    }
  }, 80);
}

function startChunkRecording() {
  if (!mediaStream || isRecording) return;
  try {
    chunks = [];
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
    recorder = new MediaRecorder(mediaStream, { mimeType: mime });
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      isRecording = false;
      if (S.callState === "muted" || S.callState === "speaking" || S.callState === "thinking") return;
      if (!chunks.length) return;
      const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
      chunks = [];
      if (blob.size < 1200) { setCallState("listening"); return; } // খুব ছোট শব্দ উপেক্ষা
      await uploadChunk(blob);
    };
    recorder.start();
    isRecording = true;
  } catch (e) {
    toast("রেকর্ডিং শুরু করা গেল না");
  }
}

function stopChunkRecording() {
  if (!isRecording || !recorder) return;
  try { recorder.stop(); } catch(e){}
}

async function uploadChunk(blob) {
  pauseVAD();
  setCallState("thinking");
  try {
    const fd = new FormData();
    fd.append("file", blob, "voice.webm");
    const r = await fetch(API + "/api/ai/transcribe", { method: "POST", body: fd });
    const d = await r.json();
    if (!r.ok || !d.text) {
      setCallState("listening");
      resumeVAD();
      return;
    }
    await processUserTurn(d.text.trim());
  } catch (e) {
    setCallState("listening");
    resumeVAD();
  }
}

async function startCall() {
  S.messages = [];
  S.callActive = true;
  S.muted = false;
  S.sessionStart = Date.now();
  S.screen = "call";
  S.tab = "call";
  setCallState("listening");
  render();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast("এই ডিভাইসে মাইক সাপোর্ট নেই—নিচে টাইপ করে লিখুন");
    return;
  }
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    const src = audioCtx.createMediaStreamSource(mediaStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    resumeVAD();
    // প্রথম স্বাগত বার্তা
    if (!S.messages.length) {
      S.messages.push({
        role: "ai",
        text: "Hello! I am Coach Maya. Let's start our live English call. Tell me about yourself.",
        bn: "হ্যালো! আমি কোচ মায়া। চলুন লাইভ ইংরেজি কলে কথা বলি। নিজের সম্পর্কে বলুন।"
      });
      render();
      speakText("Hello! I am Coach Maya. Let's start our live English call. Tell me about yourself.", () => {
        setCallState("listening");
        resumeVAD();
      });
    }
  } catch (e) {
    toast("মাইক পারমিশন দিন, অথবা নিচে টাইপ করে কথা বলুন");
  }
}

function endCall() {
  S.callActive = false;
  pauseVAD();
  stopAudio();
  stopChunkRecording();
  try { mediaStream && mediaStream.getTracks().forEach(t => t.stop()); } catch(e){}
  try { audioCtx && audioCtx.close(); } catch(e){}
  mediaStream = null; audioCtx = null; analyser = null;
  showReport();
}

async function showReport() {
  if (!S.messages.length) { S.screen = "home"; S.tab = "home"; render(); return; }
  const dur = Math.max(1, Math.round((Date.now() - (S.sessionStart || Date.now())) / 60000));
  S.screen = "report";
  S.report = {
    overall: 75, fluency: 74, grammar: 72, vocab: 76, confidence: 80, xp: 60,
    mistake_original: "", mistake_corrected: "", mistake_bangla: "",
    best_line: "", next_step: "Practice 5 minutes daily speaking."
  };
  render();
  try {
    const r = await apiPost("/api/ai/report", {
      level: LV[S.level],
      duration_min: dur,
      transcript: S.messages.map(m => ({ role: m.role === "user" ? "user" : "assistant", text: m.text }))
    });
    S.report = r;
    S.xp += Number(r.xp || 60);
    render();
  } catch (e) { /* ডিফল্ট রিপোর্টই থাকবে */ }
}

function toggleMute() {
  S.muted = !S.muted;
  if (S.muted) {
    pauseVAD();
    stopChunkRecording();
    setCallState("muted");
  } else {
    if (S.callActive) { setCallState("listening"); resumeVAD(); }
  }
}

function sendTyped() {
  const inp = $("#callInput");
  const v = inp ? inp.value.trim() : "";
  if (!v) return;
  if (inp) inp.value = "";
  processUserTurn(v);
}

// ---------- CLICK EVENTS ----------
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-a]");
  if (!el) return;
  const a = el.dataset.a, v = el.dataset.v;
  try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred("light"); } catch(e){}

  if (a === "toggleLang") { S.lang = S.lang === "en" ? "bn" : "en"; render(); }
  else if (a === "theme") { S.theme = S.theme === "dark" ? "light" : "dark"; render(); }
  else if (a === "tab") {
    if (v === "call") { startCall(); return; }
    S.screen = "home"; S.tab = v; render();
  }
  else if (a === "goHome") { S.screen = "home"; S.tab = "home"; render(); }
  else if (a === "setLevel") { S.level = +v; render(); }
  else if (a === "setTrack") { S.track = v; render(); }
  else if (a === "startCallFromHome") { startCall(); }
  else if (a === "toggleCall") { if (S.callActive) endCall(); else startCall(); }
  else if (a === "endCall") { if (S.callActive) endCall(); else { S.screen="home"; S.tab="home"; render(); } }
  else if (a === "toggleMute") { toggleMute(); }
  else if (a === "showReport") { endCall(); }
  else if (a === "sendTyped") { sendTyped(); }
  else if (a === "fixGrammar") {
    const inp = $("#gIn");
    S.grammarInput = inp ? inp.value.trim() : S.grammarInput;
    toast("AI ঠিক করছে…");
    try {
      S.grammarResult = await apiPost("/api/ai/grammar", { text: S.grammarInput, level: LV[S.level] });
      render();
    } catch (err) { toast("একটু পরে চেষ্টা করুন"); }
  }
  else if (a === "gTab") { S.grammarTab = +v; render(); }
  else if (a === "flipVocab") { S.vocabFlip = !S.vocabFlip; render(); }
  else if (a === "nextWord") { S.vocabIdx++; S.vocabFlip = false; render(); }
  else if (a === "speakWord") {
    const words = ["reliable","achieve","deadline"];
    speakText(words[S.vocabIdx % words.length]);
  }
});

render();
