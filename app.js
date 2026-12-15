const tg = window.Telegram && Telegram.WebApp;
if (tg) { try { tg.ready(); tg.expand(); } catch (e) {} }
const $ = s => document.querySelector(s);
const API = "https://sir-english-ai.onrender.com";
const LV = ["A1","A2","B1","B2","C1","C2"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// Inject extra CSS for the clean dedicated Live Chat bar without touching style.css
const st = document.createElement("style");
st.textContent = `
.lc-wrap{display:flex;flex-direction:column;min-height:calc(100vh - 170px)}
.lc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.lc-status{font-size:12px;color:var(--cy);font-weight:700;text-align:center;margin:4px 0}
.lc-box{flex:1;min-height:300px;max-height:52vh;overflow-y:auto;padding:10px;border-radius:20px;border:1px solid var(--bd);background:var(--card);margin-bottom:10px}
.lc-row{display:flex;margin:8px 0}
.lc-row.me{justify-content:flex-end}
.lc-bub{max-width:86%;padding:11px 14px;border-radius:18px;background:#1e2a4a;border:1px solid var(--bd);font-size:15px;line-height:1.45}
.lc-row.me .lc-bub{background:linear-gradient(135deg,#4f7cff,#8b5cf6);border-color:transparent;color:#fff}
.lc-bn{display:block;margin-top:5px;font-size:12.5px;color:#b7c4ff}
.lc-fix{display:inline-block;margin-top:6px;font-size:12px;color:#fbbf24;background:#fbbf2422;padding:2px 8px;border-radius:99px}
.lc-bar{display:flex;gap:8px;align-items:center;position:sticky;bottom:78px;z-index:6;background:var(--card);padding:8px;border-radius:22px;border:1px solid var(--bd);backdrop-filter:blur(16px)}
.lc-bar input{flex:1;background:transparent;border:0;outline:0;color:var(--tx);font:inherit;padding:10px 8px}
.lc-btn{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:18px;flex:none;background:#ffffff14;border:1px solid var(--bd);color:var(--tx)}
.lc-btn.mic.rec{background:#e11d48;color:#fff;animation:pulse 1s infinite}
.lc-btn.send{background:linear-gradient(135deg,#38d6ff,#6366f1);color:#fff;border:0}
.lc-chips{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px}
.lc-chip{padding:7px 12px;border-radius:99px;background:#ffffff12;border:1px solid var(--bd);font-size:12.5px;white-space:nowrap;color:var(--tx)}
`;
document.head.appendChild(st);

let audioEl = new Audio();
let audioUnlocked = false;
document.addEventListener("click", () => {
  if (!audioUnlocked) {
    audioUnlocked = true;
    try { audioEl.muted = true; audioEl.play().catch(()=>{}); audioEl.muted = false; } catch(e){}
  }
}, { once: true });

function speakVoice(text, lang="en") {
  if (!text) return;
  stopSpeak();
  setStatus("Speaking…");
  const clean = text.replace(/[*_#`]/g, "").slice(0, 220);
  const tl = lang === "bn" ? "bn" : "en";
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(clean)}`;
  audioEl.src = url;
  audioEl.play().then(() => {
    audioEl.onended = () => setStatus("Ready • Tap mic or type in English");
  }).catch(() => {
    // Fallback to browser TTS
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = tl === "bn" ? "bn-BD" : "en-US";
      u.onend = () => setStatus("Ready • Tap mic or type in English");
      speechSynthesis.speak(u);
    } catch (e) { setStatus("Ready • Tap mic or type in English"); }
  });
}
function stopSpeak() {
  try { audioEl.pause(); audioEl.currentTime = 0; } catch(e){}
  try { speechSynthesis.cancel(); } catch(e){}
}

const S = {
  screen: "home",          // home | live | grammar | vocab | me | report
  tab: "home",
  lang: "en",
  theme: "dark",
  level: 2,                // B1
  track: "Daily Speaking",
  xp: 120,
  messages: [],            // {role:'user'|'ai', text, bn, fix}
  status: "Ready • Tap mic or type in English",
  recording: false,
  mediaRecorder: null,
  chunks: [],
  busy: false,
  sessionStart: Date.now(),
  report: null,
  grammarInput: "Yesterday I go to market and buy some vegetable.",
  grammarResult: null,
  grammarTab: 0,
  vocabIdx: 0,
  vocabFlip: false,
  hist: [],
  autoVoice: true,
};

function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.className = "on";
  setTimeout(() => el.className = "", 2600);
}
function setStatus(s) {
  S.status = s;
  const e = $("#lcStatus");
  if (e) e.textContent = s;
}
function render() {
  document.documentElement.lang = S.lang;
  document.body.className = S.theme;
  const app = $("#app"), nav = $("#nav");
  const t = (en, bn) => S.lang === "bn" ? bn : en;

  if (S.screen === "live") {
    nav.style.display = "none";
    app.innerHTML = `
      <div class="lc-wrap">
        <div class="lc-head">
          <button class="pill" data-a="goHome"><i class="fa-solid fa-chevron-left"></i></button>
          <b>🎙 Live English Practice</b>
          <button class="pill" data-a="toggleLang">${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</button>
        </div>
        <div class="row sb" style="margin-bottom:6px">
          <small>${t("Level","লেভেল")}: <b>${LV[S.level]}</b></small>
          <small>${t("Coach Maya • Groq AI","কোচ মায়া • গ্রোক এআই")}</small>
          <button class="pill" data-a="endSession">${t("End & Report","শেষ ও রিপোর্ট")}</button>
        </div>
        <div class="lc-status" id="lcStatus">${esc(S.status)}</div>
        <div class="lc-box" id="lcBox">
          ${S.messages.length ? S.messages.map(m => `
            <div class="lc-row ${m.role==="user"?"me":""}">
              <div class="lc-bub">
                ${esc(m.text)}
                ${m.bn ? `<span class="lc-bn">🇧🇩 ${esc(m.bn)}</span>` : ""}
                ${m.fix ? `<br><span class="lc-fix">✎ ${esc(m.fix)}</span>` : ""}
              </div>
            </div>
          `).join("") : `
            <div style="text-align:center;padding:24px 10px;color:var(--mu)">
              <div style="font-size:38px">🎙️</div>
              <b>${t("Speak English with Coach Maya","কোচ মায়ার সাথে ইংরেজিতে কথা বলুন")}</b>
              <p style="margin-top:6px;font-size:13px">${t("Type in the box below OR tap the mic and talk. AI will reply and speak aloud.","নিচের বক্সে ইংরেজি টাইপ করুন অথবা মাইক চেপে কথা বলুন। AI উত্তর দেবে ও জোরে বলবে।")}</p>
            </div>
          `}
        </div>
        <div class="lc-chips">
          <button class="lc-chip" data-a="quick" data-v="Tell me about your daily routine.">Daily routine</button>
          <button class="lc-chip" data-a="quick" data-v="Ask me job interview questions.">Interview practice</button>
          <button class="lc-chip" data-a="quick" data-v="Let's practice ordering food in a restaurant.">Restaurant</button>
          <button class="lc-chip" data-a="quick" data-v="Correct my English and teach me better words.">Fix my English</button>
        </div>
        <div class="lc-bar">
          <button class="lc-btn mic ${S.recording?"rec":""}" data-a="mic" title="Mic">
            <i class="fa-solid fa-${S.recording?"stop":"microphone"}"></i>
          </button>
          <input id="lcInput" type="text" placeholder="${t("Type English message…","ইংরেজিতে লিখুন…")}" autocomplete="off" />
          <button class="lc-btn send" data-a="sendChat" title="Send"><i class="fa-solid fa-paper-plane"></i></button>
        </div>
      </div>`;
    const box = $("#lcBox");
    if (box) box.scrollTop = box.scrollHeight;
    const inp = $("#lcInput");
    if (inp) inp.onkeydown = e => { if (e.key === "Enter") sendChat(); };
    return;
  }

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
      <button class="btn" data-a="goHome">Continue Practice</button>`;
    return;
  }

  // Main tab screens: Home | Practice | Live | Words | Me
  nav.style.display = "flex";
  nav.innerHTML = [
    ["home","house","Home","হোম"],
    ["grammar","pen-to-square","Fix","ঠিক"],
    ["live","microphone","Live","লাইভ"],
    ["vocab","book","Words","শব্দ"],
    ["me","user","Me","আমি"],
  ].map(x => `<button class="${S.tab===x[0]?"on":""} ${x[0]==="live"?"talk":""}" data-a="tab" data-v="${x[0]}">
    <i class="fa-solid fa-${x[1]}"></i>${S.lang==="bn"?x[3]:x[2]}
  </button>`).join("");

  if (S.tab === "live") { S.screen = "live"; return render(); }

  if (S.tab === "home") {
    app.innerHTML = `
      <div class="row sb">
        <b style="font-size:19px">✈️ Sir English AI</b>
        <div class="row">
          <button class="pill" data-a="theme"><i class="fa-solid fa-circle-half-stroke"></i></button>
          <button class="pill" data-a="toggleLang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button>
        </div>
      </div>
      <div class="card glow" style="margin-top:12px">
        <div class="row sb">
          <div>
            <b style="font-size:20px">${t("Live English Practice","লাইভ ইংরেজি প্র্যাকটিস")}</b>
            <p class="mu" style="margin-top:4px">${t("Talk or type with AI Coach Maya","AI কোচ মায়ার সাথে কথা বলুন বা লিখুন")}</p>
          </div>
          <i class="fa-solid fa-microphone-lines" style="font-size:26px;color:var(--cy)"></i>
        </div>
        <button class="btn" style="margin-top:12px" data-a="tab" data-v="live">${t("Start Live Chat Room 🎙","লাইভ চ্যাট রুম খুলুন 🎙")}</button>
      </div>
      <h2>${t("Level","লেভেল")} (CEFR)</h2>
      <div class="row wrap">
        ${LV.map((l,i)=>`<button class="pill ${S.level===i?"on":""}" data-a="setLevel" data-v="${i}">${l}</button>`).join("")}
      </div>
      <div class="card" style="margin-top:12px">
        <b>${t("Active Mode","সক্রিয় মোড")}</b>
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
            ${["Correct","Natural","Professional"].map((x,i)=>`<button class="${S.grammarTab===i?"on":""}" data-a="gTab" data-v="${i}">${x}</button>`).join("")}
          </div>
          <p class="c" style="font-size:17px;line-height:1.6;margin:8px 0">${esc([r.correct,r.natural,r.professional][S.grammarTab] || r.correct || "")}</p>
          ${r.rule ? `<div class="c"><span class="tag am">💡 ${esc(r.rule)}</span></div>` : ""}
          ${r.bangla ? `<div class="card" style="margin-top:8px;font-size:13.5px">${esc(r.bangla)}</div>` : ""}
          ${r.map ? `<p class="c" style="color:var(--em);margin-top:6px"><b>${esc(r.map)}</b></p>` : ""}
        </div>
      ` : ""}
    `;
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
      </div>
    `;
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
      </div>
      <div class="card">
        <div class="row sb"><b>Theme</b>
          <button class="pill" data-a="theme">${S.theme==="dark"?"Dark 🌙":"Light ☀️"}</button>
        </div>
        <div class="row sb" style="margin-top:10px"><b>Auto Voice Reply</b>
          <button class="pill ${S.autoVoice?"on":""}" data-a="toggleVoice">${S.autoVoice?"ON":"OFF"}</button>
        </div>
      </div>
    `;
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

async function sendChat(forcedText = null) {
  if (S.busy) return;
  const inp = $("#lcInput");
  const text = (forcedText ?? (inp ? inp.value : "")).trim();
  if (!text) return;
  if (inp) inp.value = "";
  S.busy = true;
  S.messages.push({ role: "user", text });
  setStatus("Thinking… AI উত্তর তৈরি করছে");
  render();

  try {
    const res = await apiPost("/api/ai/chat", {
      message: text,
      level: LV[S.level],
      track: S.track,
      scenario: "Free English conversation practice",
      lang: S.lang,
      history: S.messages.slice(-8).map(m => ({ role: m.role === "user" ? "user" : "assistant", text: m.text }))
    });
    S.messages.push({
      role: "ai",
      text: res.reply || "Good! Tell me more in English.",
      bn: res.reply_bn || "",
      fix: res.fix || ""
    });
    S.busy = false;
    render();
    if (S.autoVoice) speakVoice(res.reply || "Good! Tell me more in English.", "en");
    else setStatus("Ready • Tap mic or type in English");
  } catch (e) {
    S.busy = false;
    toast("সার্ভার জাগছে বা সমস্যা—একটু পরে আবার পাঠান");
    S.messages.push({
      role: "ai",
      text: "Server is waking up. Please wait a few seconds and try again.",
      bn: "সার্ভার জাগছে। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।"
    });
    setStatus("Ready • Tap mic or type in English");
    render();
  }
}

async function toggleMic() {
  if (S.recording) {
    S.recording = false;
    try { S.mediaRecorder && S.mediaRecorder.stop(); } catch(e){}
    render();
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    toast("এই ডিভাইসে মাইক রেকর্ডিং সাপোর্ট করে না—নিচে টাইপ করে লিখুন");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    S.chunks = [];
    const rec = new MediaRecorder(stream);
    S.mediaRecorder = rec;
    rec.ondataavailable = e => { if (e.data && e.data.size) S.chunks.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      setStatus("Transcribing voice…");
      render();
      try {
        const blob = new Blob(S.chunks, { type: "audio/webm" });
        const fd = new FormData();
        fd.append("file", blob, "voice.webm");
        const r = await fetch(API + "/api/ai/transcribe", { method: "POST", body: fd });
        const d = await r.json();
        if (!r.ok || !d.text) throw new Error(d.error || "No speech detected");
        S.recording = false;
        await sendChat(d.text);
      } catch (e) {
        S.recording = false;
        setStatus("Ready • Tap mic or type in English");
        toast("ভয়েস বোঝা যায়নি—নিচে টাইপ করে লিখুন");
        render();
      }
    };
    rec.start();
    S.recording = true;
    setStatus("Listening… মাইকে ইংরেজিতে বলুন");
    render();
  } catch (e) {
    toast("মাইক পারমিশন পাওয়া যায়নি—নিচে টাইপ করুন");
  }
}

async function endSession() {
  stopSpeak();
  const dur = Math.max(1, Math.round((Date.now() - S.sessionStart) / 60000));
  if (!S.messages.length) {
    toast("আগে অন্তত एकবার কথা বলুন বা লিখুন");
    return;
  }
  setStatus("Generating Report…");
  try {
    const r = await apiPost("/api/ai/report", {
      level: LV[S.level],
      duration_min: dur,
      transcript: S.messages.map(m => ({ role: m.role === "user" ? "user" : "assistant", text: m.text }))
    });
    S.report = r;
    S.xp += Number(r.xp || 60);
    S.screen = "report";
    render();
  } catch (e) {
    toast("রিপোর্ট তৈরিতে সমস্যা হয়েছে");
    setStatus("Ready • Tap mic or type in English");
  }
}

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-a]");
  if (!el) return;
  const a = el.dataset.a, v = el.dataset.v;
  try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred("light"); } catch(e){}

  if (a === "toggleLang") { S.lang = S.lang === "en" ? "bn" : "en"; render(); }
  else if (a === "theme") { S.theme = S.theme === "dark" ? "light" : "dark"; render(); }
  else if (a === "tab") {
    if (v === "live") { S.screen = "live"; S.tab = "live"; S.sessionStart = Date.now(); }
    else { S.screen = "home"; S.tab = v; }
    render();
  }
  else if (a === "goHome") { stopSpeak(); S.screen = "home"; S.tab = "home"; render(); }
  else if (a === "setLevel") { S.level = +v; render(); }
  else if (a === "setTrack") { S.track = v; render(); }
  else if (a === "toggleVoice") { S.autoVoice = !S.autoVoice; render(); }
  else if (a === "sendChat") { sendChat(); }
  else if (a === "quick") { sendChat(v); }
  else if (a === "mic") { toggleMic(); }
  else if (a === "endSession") { endSession(); }
  else if (a === "fixGrammar") {
    const inp = $("#gIn");
    S.grammarInput = inp ? inp.value.trim() : S.grammarInput;
    toast("AI ঠিক করছে…");
    try {
      S.grammarResult = await apiPost("/api/ai/grammar", { text: S.grammarInput, level: LV[S.level] });
      render();
    } catch (err) { toast("সার্ভার জায়গা করছে—একটু পরে চেষ্টা করুন"); }
  }
  else if (a === "gTab") { S.grammarTab = +v; render(); }
  else if (a === "flipVocab") { S.vocabFlip = !S.vocabFlip; render(); }
  else if (a === "nextWord") { S.vocabIdx++; S.vocabFlip = false; render(); }
  else if (a === "speakWord") {
    const words = ["reliable","achieve","deadline"];
    speakVoice(words[S.vocabIdx % words.length], "en");
  }
});

render();
