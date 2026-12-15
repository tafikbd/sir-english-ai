const tg = window.Telegram && Telegram.WebApp;
if (tg) { try { tg.ready(); tg.expand(); } catch (e) {} }
const $ = s => document.querySelector(s);
const API = "https://sir-english-ai.onrender.com";
const LV = ["A1","A2","B1","B2","C1","C2"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = s => String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
const now = () => Date.now();

/* ---------------- Storage ---------------- */
const getLS = (k,d) => { try { const v = localStorage.getItem("sea_"+k); return v===null?d:JSON.parse(v); } catch(e){ return d; } };
const setLS = (k,v) => { try { localStorage.setItem("sea_"+k, JSON.stringify(v)); } catch(e){} };

/* ---------------- I18N ---------------- */
const I18N = {
  bn: {
    home:"হোম", practice:"প্র্যাকটিস", call:"কল", words:"শব্দ", me:"আমি",
    welcome:"স্বাগতম", sub:"আত্মবিশ্বাসের সাথে ইংরেজি বলুন",
    goalQ:"আপনার লক্ষ্য কী?", dailyQ:"দৈনিক প্র্যাকটিসের সময়",
    place:"লেভেল টেস্ট", placeSub:"৫টি প্রশ্নে আপনার লেভেল নির্ণয়",
    startTest:"টেস্ট শুরু", startMission:"প্রথম মিশন শুরু করুন",
    todayPlan:"আজকের পরিকল্পনা", viewAll:"সব দেখুন",
    talkNow:"এখনই কথা বলুন", talkSub:"AI কথোপকথন",
    fixSentence:"বাক্য ঠিক করুন", fixSub:"গ্রামার ও স্টাইল",
    reviewWords:"শব্দ রিভিউ", reviewSub:"স্পেসড রিপিটিশন",
    recordPitch:"পিচ রেকর্ড", recordSub:"প্র্যাকটিস ও ফিডব্যাক",
    continueMission:"চলমান মিশন", level:"লেভেল", activeTrack:"সক্রিয় ট্র্যাক",
    streak:"দিনের স্ট্রিক", weeklyGoal:"সাপ্তাহিক লক্ষ্য",
    missions:"মিশন", tracks:"ট্র্যাক", tools:"টুলস",
    all:"সব", decks:"ডেক", flip:"উল্টান", listen:"শুনুন", fill:"ফাঁকা পূরণ", speak:"বলুন",
    howWell:"কতটা মনে ছিল?", again:"আবার", hard:"কঠিন", good:"ভালো", easy:"সহজ",
    grammarFix:"গ্রামার ফিক্স", yourInput:"আপনার লেখা", fixIt:"AI দিয়ে ঠিক করুন",
    correct:"সঠিক", natural:"স্বাভাবিক", professional:"প্রফেশনাল",
    hear:"শুনুন", saveMistake:"ভুল হিসেবে সেভ করুন", practiceSimilar:"অনুরূপ প্র্যাকটিস",
    history:"হিস্টোরি", myMistakes:"আমার ভুল",
    profile:"প্রোফাইল", progress:"অগ্রগতি", leaderboard:"লিডারবোর্ড", levelUp:"লেভেল-আপ",
    dailyGoal:"দৈনিক লক্ষ্য", voiceSpeed:"ভয়েসের গতি", cefr:"CEFR লেভেল",
    persona:"পার্সোনা", badges:"ব্যাজ", premium:"প্রিমিয়াম",
    weeklyMinutes:"সাপ্তাহিক মিনিট", trends:"৪-দক্ষতার ট্রেন্ড",
    report:"রিপোর্ট কার্ড", share:"শেয়ার", nextStep:"পরবর্তী ধাপ",
    bestLine:"সেরা বাক্য", mistake:"ভুল", endSession:"সেশন শেষ",
    liveCall:"লাইভ ভয়েস কল", liveSub:"কোচ মায়ার সাথে সরাসরি কথা বলুন",
    startCall:"লাইভ কল শুরু করুন", stopCall:"কল শেষ করুন",
    listening:"শুনছি… ইংরেজিতে বলুন", hearing:"আপনার কথা শুনছি…",
    thinking:"কোচ ভাবছে…", speaking:"কোচ মায়া বলছে…", muted:"মাইক বন্ধ",
    typeHere:"অথবা ইংরেজিতে লিখুন…", whatTopic:"কী বিষয়?", howToSay:"কিভাবে বলব?",
    simpleQ:"সহজ প্রশ্ন", giveHint:"ইঙ্গিত দিন",
    topic:"বিষয়", selectTopic:"কথোপকথনের বিষয় বাছুন", chooseLevel:"লেভেল বাছুন",
    pitch:"পিচ রেকর্ড", startPitch:"রেকর্ডিং শুরু", stopPitch:"রেকর্ডিং বন্ধ",
    clarity:"স্পষ্টতা", pace:"গতি", confidence:"আত্মবিশ্বাস",
    recError:"মাইক পাওয়া যায়নি—নিচে টাইপ করুন",
    savedOk:"সেভ হয়েছে ✓", copyOk:"কপি হয়েছে ✓", reportLoading:"রিপোর্ট তৈরি হচ্ছে…",
    newBadge:"নতুন"
  },
  en: {
    home:"Home", practice:"Practice", call:"Call", words:"Words", me:"Me",
    welcome:"Welcome", sub:"Speak English with confidence",
    goalQ:"What's your goal?", dailyQ:"Daily practice time",
    place:"Placement Test", placeSub:"Quick 5-question assessment to set your level",
    startTest:"Start test", startMission:"Start my first mission",
    todayPlan:"Today's Plan", viewAll:"View all",
    talkNow:"Talk now", talkSub:"AI conversation",
    fixSentence:"Fix a sentence", fixSub:"Grammar & style",
    reviewWords:"Review words", reviewSub:"Spaced repetition",
    recordPitch:"Record a pitch", recordSub:"Practice & get feedback",
    continueMission:"Continue Mission", level:"Level", activeTrack:"Active track",
    streak:"days streak", weeklyGoal:"Weekly goal",
    missions:"Missions", tracks:"Tracks", tools:"Tools",
    all:"All", decks:"Decks", flip:"Flip", listen:"Listen", fill:"Fill blank", speak:"Speak",
    howWell:"How well did you remember?", again:"Again", hard:"Hard", good:"Good", easy:"Easy",
    grammarFix:"Grammar Fix", yourInput:"Your input", fixIt:"Fix with AI",
    correct:"Correct", natural:"Natural", professional:"Professional",
    hear:"Hear", saveMistake:"Save as mistake", practiceSimilar:"Practice similar",
    history:"History", myMistakes:"My Mistakes",
    profile:"Profile", progress:"Progress", leaderboard:"Leaderboard", levelUp:"Level-Up",
    dailyGoal:"Daily Goal", voiceSpeed:"Voice Speed", cefr:"CEFR Level",
    persona:"Persona", badges:"Badges", premium:"Premium",
    weeklyMinutes:"Weekly Minutes", trends:"4-Skill Trends",
    report:"Report Card", share:"Share", nextStep:"Next step",
    bestLine:"Best line", mistake:"Mistake", endSession:"End session",
    liveCall:"Live Voice Call", liveSub:"Talk directly with Coach Maya",
    startCall:"Start Live Call", stopCall:"End Call",
    listening:"Listening… Speak in English", hearing:"Hearing you…",
    thinking:"Coach is thinking…", speaking:"Coach Maya is speaking…", muted:"Mic muted",
    typeHere:"Or type in English…", whatTopic:"What topic?", howToSay:"How to say?",
    simpleQ:"Simple question", giveHint:"Give hint",
    topic:"Topic", selectTopic:"Choose Speaking Topic", chooseLevel:"Choose Level",
    pitch:"Record a Pitch", startPitch:"Start recording", stopPitch:"Stop recording",
    clarity:"Clarity", pace:"Pace", confidence:"Confidence",
    recError:"Mic unavailable—please type below",
    savedOk:"Saved ✓", copyOk:"Copied ✓", reportLoading:"Generating report…",
    newBadge:"New"
  }
};
const t = k => (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k;

/* ---------------- Data ---------------- */
const GOALS = [["briefcase","Job","চাকরি"],["graduation-cap","IELTS","আইইএলটিএস"],["plane","Study Abroad","বিদেশে পড়া"],["wand-magic-sparkles","Confidence","আত্মবিশ্বাস"],["building","Business","ব্যবসা"],["gamepad","Fun","মজা"]];
const PQ = [
  ["She ___ to school every day.",["go","goes","going"],1],
  ["I have lived here ___ 2020.",["for","since","from"],1],
  ["If I ___ rich, I would travel.",["am","was","were"],2],
  ["He is good ___ math.",["at","in","on"],0],
  ["The report ___ by the team yesterday.",["wrote","was written","is writing"],1]
];
const TOPICS = [
  { id:"Daily Routine", bn:"দৈনন্দিন রুটিন", icon:"sun" },
  { id:"Job Interview", bn:"চাকরির ইন্টারভিউ", icon:"briefcase" },
  { id:"Restaurant & Food", bn:"রেস্টুরেন্ট ও খাবার", icon:"utensils" },
  { id:"Travel & Airport", bn:"ভ্রমণ ও বিমানবন্দর", icon:"plane" },
  { id:"Technology & Future", bn:"প্রযুক্তি ও ভবিষ্যৎ", icon:"microchip" },
  { id:"Hobbies & Free Time", bn:"শখ ও অবসর", icon:"gamepad" }
];
const SCENARIOS = [
  { icon:"briefcase", title:"HR Interview: Junior Marketer", lv:[1,3], turns:6, xp:60, track:"Job Interview & Viva", diff:2, obj:"Self-intro, Strengths, Salary, Closing" },
  { icon:"mug-hot", title:"Ordering at a Cafe", lv:[0,1], turns:4, xp:30, track:"Daily Speaking", diff:1, obj:"Greet, Order food, Ask for bill" },
  { icon:"headset", title:"Client Negotiation Call", lv:[3,4], turns:10, xp:100, track:"Corporate English", diff:3, obj:"Negotiate terms, Handle objections, Close deal" },
  { icon:"graduation-cap", title:"IELTS Speaking Part 2", lv:[2,4], turns:5, xp:50, track:"IELTS Academic", diff:2, obj:"Describe topic, 1-min answer, Structure" },
  { icon:"rocket", title:"60-Second Startup Pitch", lv:[4,5], turns:4, xp:40, track:"Future Skills", diff:3, obj:"Pitch idea, Defend, Close", lockedBelow:4 }
];
const TRACKS = ["Job Interview & Viva","Daily Speaking","Corporate English","IELTS Academic"];
const PERSONAS = [["Coach Leo","Playful guide for A1–A2",0,1],["Coach Maya","Supportive coach for B1–B2 • practical & encouraging",2,3],["Dr. Ray","Sharp examiner for C1–C2",4,5]];
const per = () => PERSONAS.find(p => S.level>=p[2] && S.level<=p[3]) || PERSONAS[1];
const WORDS = [
  { w:"reliable", ipa:"/rɪˈlaɪəbəl/", pos:"adjective", en:"can be trusted to do what is expected", bn:"নির্ভরযোগ্য", ex:"She is a reliable team member.", co:"reliable source" },
  { w:"achieve", ipa:"/əˈtʃiːv/", pos:"verb", en:"to succeed in doing something", bn:"অর্জন করা", ex:"I want to achieve my goal.", co:"achieve success" },
  { w:"deadline", ipa:"/ˈdedlaɪn/", pos:"noun", en:"the time by which work must be done", bn:"সময়সীমা", ex:"The deadline is Friday.", co:"meet a deadline" },
  { w:"confident", ipa:"/ˈkɑːnfɪdənt/", pos:"adjective", en:"feeling sure about yourself", bn:"আত্মবিশ্বাসী", ex:"I feel confident today.", co:"confident speaker" }
];
const DEFAULT_MISTAKES = [
  { o:"I am agree with you.", c:"I agree with you.", r:"Stative verb", b:"Stative verb (agree) continuous tense-এ ব্যবহৃত হয় না।" },
  { o:"She do not like tea.", c:"She does not like tea.", r:"Subject–verb agreement", b:"He/She/It এর সাথে does ব্যবহার করতে হয়।" },
  { o:"I am go to school.", c:"I go to school.", r:"Present simple", b:"Present simple-এ base verb বসে, am + verb নয়।" }
];

/* ---------------- State ---------------- */
const S = {
  onboarded: getLS("onboarded", false),
  screen: getLS("onboarded", false) ? "main" : "onb",
  tab: "home",
  lang: getLS("lang", (tg?.initDataUnsafe?.user?.language_code||"").startsWith("en") ? "en" : "bn"),
  theme: getLS("theme", "dark"),
  level: getLS("level", 2),
  goal: 0,
  mins: getLS("mins", 10),
  xp: getLS("xp", 420),
  streak: getLS("streak", 12),
  track: getLS("track", "Job Interview & Viva"),
  dailyGoal: getLS("dailyGoal", 10),
  spd: getLS("spd", 1),
  pt: null,
  filter: "all",
  ptab: "profile",
  toolsTab: "missions",
  deck: 0,
  wi: 0,
  flip: false,
  done: 0,
  due: [12, 7, 4, 0],
  todo: getLS("todo", [1,0,0]),
  chat: [],
  topic: TOPICS[0].id,
  // Call state
  callActive: false,
  callState: "idle", // idle | listening | hearing | thinking | speaking | muted
  muted: false,
  sessionStart: 0,
  busy: false,
  // Grammar
  gIn: "Yesterday I go to market and buy some vegetable.",
  gRes: null,
  gTab: 0,
  hist: getLS("hist", [["Just now","She do not like..."],["2h ago","I am go to school..."]]),
  mistakes: getLS("mistakes", DEFAULT_MISTAKES),
  // Report
  rep: null,
  savedDeck: true,
  // Pitch
  pitch: { on:false, sec:0, tm:null, res:null }
};
if (S.due) S.due[3] = S.mistakes.length;

function toast(msg) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.className = "on";
  setTimeout(() => el.className = "", 2500);
}
function hap() { try { tg?.HapticFeedback?.impactOccurred("light"); } catch(e){} }
function persist() {
  setLS("level", S.level); setLS("xp", S.xp); setLS("track", S.track);
  setLS("todo", S.todo); setLS("hist", S.hist); setLS("mistakes", S.mistakes);
  setLS("dailyGoal", S.dailyGoal); setLS("spd", S.spd); setLS("mins", S.mins);
}
function syncUser() {
  const uid = String(tg?.initDataUnsafe?.user?.id || "guest");
  fetch(`${API}/api/user/save`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ user_id: uid, level: LV[S.level], xp: S.xp, streak: S.streak, track: S.track }) }).catch(()=>{});
}
function confetti() {
  for (let i=0; i<60; i++) {
    const d = document.createElement("i");
    d.className = "cf";
    d.style.cssText = `left:${Math.random()*100}vw;background:hsl(${Math.random()*360},90%,60%);animation-delay:${Math.random()}s;animation-duration:${2+Math.random()*2}s`;
    document.body.append(d);
    setTimeout(()=>d.remove(), 4500);
  }
}

/* ---------------- Audio / TTS ---------------- */
const audioEl = new Audio();
audioEl.preload = "auto";
audioEl.setAttribute("playsinline", "");
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    const sil = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAAAAAA==";
    audioEl.src = sil;
    audioEl.play().catch(()=>{});
  } catch(e){}
}
document.addEventListener("click", unlockAudio, { once:true });
document.addEventListener("touchstart", unlockAudio, { once:true });

function stopAudio() {
  try { audioEl.pause(); audioEl.currentTime = 0; } catch(e){}
  try { window.speechSynthesis && speechSynthesis.cancel(); } catch(e){}
}

async function speakText(text, onDone) {
  stopAudio();
  const clean = String(text||"").replace(/[*_#`~]/g,"").replace(/\s+/g," ").trim().slice(0,260);
  if (!clean) { onDone && onDone(); return; }
  try {
    const r = await fetch(API+"/api/tts", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ text: clean })
    });
    if (!r.ok) throw new Error("tts "+r.status);
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    audioEl.src = url;
    audioEl.playbackRate = S.spd || 1;
    audioEl.onended = () => { URL.revokeObjectURL(url); onDone && onDone(); };
    audioEl.onerror = () => { URL.revokeObjectURL(url); onDone && onDone(); };
    await audioEl.play();
  } catch(e) {
    try {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "en-US";
      u.rate = S.spd || 1;
      u.onend = () => onDone && onDone();
      u.onerror = () => onDone && onDone();
      speechSynthesis.speak(u);
    } catch(err) { onDone && onDone(); }
  }
}

/* ---------------- API ---------------- */
async function apiPost(path, body) {
  const ctrl = new AbortController();
  const tm = setTimeout(()=>ctrl.abort(), 60000);
  try {
    const r = await fetch(API+path, {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || ("HTTP "+r.status));
    return d;
  } finally { clearTimeout(tm); }
}

/* ---------------- VAD & Recording for Call ---------------- */
let mediaStream=null, audioCtx=null, analyser=null, vadTimer=null;
let recorder=null, chunks=[], isRecording=false, silenceSince=0;
let micStreamForGrammar=null, micRecForGrammar=null, micChunksForGrammar=[];

function pauseVAD() { if (vadTimer) { clearInterval(vadTimer); vadTimer=null; } }
function resumeVAD() {
  if (!S.callActive || S.muted || !analyser) return;
  pauseVAD();
  silenceSince = 0;
  vadTimer = setInterval(() => {
    if (!analyser || S.muted || !S.callActive) return;
    if (S.callState==="thinking" || S.callState==="speaking") return;
    const arr = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(arr);
    let sum=0;
    for (let i=0;i<arr.length;i++){ const v=(arr[i]-128)/128; sum+=v*v; }
    const rms = Math.sqrt(sum/arr.length);
    if (rms > 0.045) {
      silenceSince = 0;
      if (!isRecording) startChunkRec();
      if (S.callState!=="hearing") setCallState("hearing");
    } else if (isRecording) {
      if (!silenceSince) silenceSince = now();
      if (now()-silenceSince > 1100) stopChunkRec();
    }
  }, 80);
}
function startChunkRec() {
  if (!mediaStream || isRecording) return;
  try {
    chunks=[];
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
    recorder = new MediaRecorder(mediaStream, { mimeType: mime });
    recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = async () => {
      isRecording=false;
      if (S.callState==="muted" || S.callState==="speaking" || S.callState==="thinking") return;
      if (!chunks.length) return;
      const blob = new Blob(chunks, { type: recorder.mimeType||"audio/webm" });
      chunks=[];
      if (blob.size < 1200) { setCallState("listening"); return; }
      await uploadCallChunk(blob);
    };
    recorder.start(); isRecording=true;
  } catch(e){ toast(t("recError")); }
}
function stopChunkRec() { if (isRecording && recorder) { try{ recorder.stop(); }catch(e){} } }
async function uploadCallChunk(blob) {
  pauseVAD(); setCallState("thinking");
  try {
    const fd = new FormData();
    fd.append("file", blob, "voice.webm");
    const r = await fetch(API+"/api/ai/transcribe", { method:"POST", body:fd });
    const d = await r.json();
    if (!r.ok || !d.text) { setCallState("listening"); resumeVAD(); return; }
    await processCallTurn(d.text.trim());
  } catch(e){ setCallState("listening"); resumeVAD(); }
}

/* ---------------- Call Logic ---------------- */
function setCallState(st) { S.callState = st; if (S.screen==="call") render(); }

async function processCallTurn(text) {
  if (!text || S.busy) return;
  S.busy = true;
  stopAudio(); pauseVAD();
  if (text !== "__START__") S.chat.push({ role:"user", text });
  setCallState("thinking");

  try {
    const res = await apiPost("/api/ai/chat", {
      message: text,
      level: LV[S.level],
      scenario: S.topic,
      track: S.track,
      lang: S.lang,
      history: S.chat.slice(-8).map(m=>({ role: m.role==="user"?"user":"assistant", text: m.text }))
    });
    const reply = res.reply || "Let's talk about this topic.";
    S.chat.push({ role:"ai", text: reply, bn: res.reply_bn||"", fix: res.fix||"" });
    S.busy = false;
    setCallState("speaking");
    render();
    await speakText(reply, () => {
      if (S.callActive && !S.muted) { setCallState("listening"); resumeVAD(); }
      else setCallState(S.callActive ? "muted" : "idle");
    });
  } catch(e) {
    S.busy = false;
    S.chat.push({ role:"ai", text:"Server is waking up. Please wait a few seconds.", bn:"সার্ভার জাগছে, একটু পরে আবার বলুন।" });
    setCallState(S.callActive && !S.muted ? "listening" : "idle");
    render(); resumeVAD();
  }
}

async function startCall(topicId) {
  unlockAudio();
  if (topicId) S.topic = topicId;
  S.chat = [];
  S.callActive = true;
  S.muted = false;
  S.sessionStart = now();
  S.screen = "call"; S.tab = "call";
  setCallState("thinking");
  render();

  if (navigator.mediaDevices?.getUserMedia) {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true, autoGainControl:true } });
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      const src = audioCtx.createMediaStreamSource(mediaStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
    } catch(e) {
      toast(t("recError"));
    }
  }
  await processCallTurn("__START__");
}

function endCall() {
  S.callActive = false;
  pauseVAD(); stopAudio(); stopChunkRec();
  try { mediaStream?.getTracks().forEach(tk=>tk.stop()); } catch(e){}
  try { audioCtx?.close(); } catch(e){}
  mediaStream=null; audioCtx=null; analyser=null;
  makeReport();
}

async function makeReport() {
  if (!S.chat.length) { S.screen="main"; S.tab="home"; render(); return; }
  const dur = Math.max(1, Math.round((now()-(S.sessionStart||now()))/60000));
  S.screen = "report";
  S.rep = { o:75,f:74,g:72,v:76,c:80,xp:60,min:dur,mo:"",mc:"",mr:"",mb:"",bl:"",ns:"Practice speaking 5 minutes daily." };
  render();
  try {
    const r = await apiPost("/api/ai/report", {
      level: LV[S.level], topic: S.topic, duration_min: dur,
      transcript: S.chat.map(m=>({ role: m.role==="user"?"user":"assistant", text: m.text }))
    });
    S.rep = {
      o:r.overall||75, f:r.fluency||74, g:r.grammar||70, v:r.vocab||76, c:r.confidence||80,
      xp:r.xp||60, min:dur, mo:r.mistake_original||"", mc:r.mistake_corrected||"",
      mr:r.mistake_rule||"", mb:r.mistake_bangla||"", bl:r.best_line||"", ns:r.next_step||"Keep practicing."
    };
    S.xp += Number(r.xp||0);
    if (r.mistake_original) {
      S.mistakes.unshift({ o:r.mistake_original, c:r.mistake_corrected||"", r:r.mistake_rule||"Grammar", b:r.mistake_bangla||"" });
      S.due[3] = S.mistakes.length;
    }
    persist(); syncUser(); render();
  } catch(e) {}
}

/* ---------------- Inject CSS ---------------- */
const st = document.createElement("style");
st.textContent = `
.call-wrap{display:flex;flex-direction:column;min-height:calc(100vh - 130px);text-align:center}
.call-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;text-align:left}
.call-avatar{width:60px;height:60px;border-radius:50%;margin:4px auto;display:grid;place-items:center;font-size:28px;background:linear-gradient(135deg,#4f7cff,#8b5cf6);box-shadow:0 0 26px #6366f188}
.call-status{font-size:14px;font-weight:700;color:var(--cy);letter-spacing:.5px;margin:4px 0}
.topic-bar{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px;text-align:left}
.topic-pill{padding:7px 11px;border-radius:14px;background:#ffffff12;border:1px solid var(--bd);font-size:12px;white-space:nowrap;color:var(--tx)}
.topic-pill.on{background:linear-gradient(135deg,#4f7cff,#8b5cf6);border-color:transparent;color:#fff;font-weight:700}
.orb-big{width:110px;height:110px;border-radius:50%;margin:10px auto;background:radial-gradient(circle at 35% 30%,#f0abfc,#a21caf 60%,#4c1d95);box-shadow:0 0 60px #d946ef88,0 0 0 16px #d946ef22;animation:pulse 1.8s infinite;transition:.3s}
.orb-big.listening{background:radial-gradient(circle at 35% 30%,#67e8f9,#0891b2 60%,#164e63);box-shadow:0 0 55px #22d3ee88,0 0 0 16px #22d3ee22}
.orb-big.hearing{animation:pulse .7s infinite;background:radial-gradient(circle at 35% 30%,#86efac,#16a34a 60%,#14532d);box-shadow:0 0 65px #22c55e99}
.orb-big.thinking{animation:spin 1.1s linear infinite}
.orb-big.speaking{background:radial-gradient(circle at 35% 30%,#f0abfc,#a21c55 60%,#4c1d95);animation:pulse 1s infinite}
.call-box{flex:1;min-height:150px;max-height:36vh;overflow-y:auto;padding:10px;border-radius:20px;border:1px solid var(--bd);background:var(--card);margin:6px 0;text-align:left}
.call-bub{max-width:90%;padding:10px 13px;border-radius:16px;margin:6px 0;background:#1e2a4a;border:1px solid var(--bd);font-size:14.5px;line-height:1.45}
.call-bub.me{margin-left:auto;background:linear-gradient(135deg,#4f7cff,#8b5cf6);color:#fff;border-color:transparent}
.call-bn{display:block;margin-top:5px;font-size:12.5px;color:#b7c4ff}
.call-fix{display:inline-block;margin-top:5px;font-size:12px;color:#fbbf24;background:#fbbf2422;padding:2px 8px;border-radius:99px}
.call-controls{display:flex;justify-content:center;align-items:center;gap:16px;margin-top:6px}
.cc-btn{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-size:19px;background:#ffffff16;border:1px solid var(--bd);color:var(--tx)}
.cc-btn.end{width:66px;height:66px;background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;border:0;box-shadow:0 0 26px #ef444488}
.cc-btn.mute.off{background:#f59e0b55;border-color:#f59e0b}
.call-typebar{display:flex;gap:8px;align-items:center;background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:6px 10px;margin-top:8px}
.call-typebar input{flex:1;background:transparent;border:0;outline:0;color:var(--tx);font:inherit;padding:8px 4px}
.call-typebar button{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#38d6ff,#6366f1);color:#fff;border:0;font-size:15px}
.help-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px}
.help-chip{padding:6px 10px;border-radius:99px;background:#ffffff10;border:1px solid var(--bd);font-size:12px;white-space:nowrap;color:var(--cy)}
`;
document.head.appendChild(st);

/* ---------------- Templates ---------------- */
const bar = p => `<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
const ring = (v,l,d,c) => `<div class="c card" style="margin:0"><div class="ring" style="--p:${v};--c:${c||"#38d6ff"}"><b>${v}</b></div><b>${l}</b><br><span class="tag gn">↑ +${d}</span></div>`;
const head = (sub) => `<div class="row sb"><div class="row"><div class="ic" style="width:38px;height:38px"><i class="fa-solid fa-shield-halved"></i></div><div><b style="font-size:18px">Sir English AI</b>${sub?`<br><small>${sub}</small>`:""}</div></div><div class="row"><button class="pill" data-a="theme"><i class="fa-solid fa-circle-half-stroke"></i></button><button class="pill" data-a="lang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button></div></div>`;
const goHome = () => { S.screen="main"; S.tab="home"; render(); };

const V = {
onb() {
  const p = S.pt;
  return `${head()}
    <div class="c" style="margin:18px 0">
      <h1 style="font-size:32px">${t("welcome")}<br>Sir English AI</h1>
      <p class="mu" style="margin-top:6px">${t("sub")}</p>
    </div>
    <h2 class="c">${t("goalQ")}</h2>
    <div class="g g3">${GOALS.map((g,i)=>`<button class="goal ${S.goal===i?"on":""}" data-a="goal" data-v="${i}"><i class="fa-solid fa-${g[0]}"></i>${S.lang==="bn"?g[2]:g[1]}</button>`).join("")}</div>
    <h2 class="c">${t("dailyQ")}</h2>
    <div class="g g3">${[5,10,20].map(m=>`<button class="pill ${S.mins===m?"on":""}" style="justify-content:center" data-a="mins" data-v="${m}">${m} min</button>`).join("")}</div>
    <div class="card" style="margin-top:12px">
      <b>${t("place")}</b>
      ${p && p.i<5 ? `<p style="margin:8px 0">${p.i+1}/5 · ${esc(PQ[p.i][0])}</p><div class="g">${PQ[p.i][1].map((o,j)=>`<button class="pill" data-a="ans" data-v="${j}">${o}</button>`).join("")}</div>` : `<p class="mu">${t("placeSub")}</p>`}
      <div class="row sb" style="margin-top:10px">
        <span class="dots">${PQ.map((_,i)=>`<i class="${p && i<p.i?"on":""}"></i>`).join("")}</span>
        ${p && p.i>=5 ? `<span class="tag">${LV[S.level]} ${S.level===2?"Communicator":""}</span>` : `<button class="pill on" data-a="pt">${p?"…":t("startTest")}</button>`}
      </div>
    </div>
    <button class="btn" style="margin-top:8px" data-a="begin">${t("startMission")}</button>`;
},
home() {
  const need = 9000, pc = Math.min(100, S.xp/need*100);
  return `${head("Mini App")}
    <div class="row sb" style="margin:12px 0">
      <h1 style="font-size:28px">${S.lang==="bn"?"হ্যালো,":"Hi,"} Asikul</h1>
      <span class="pill" style="border-color:#f59e0b;box-shadow:0 0 18px #f59e0b55">🔥 ${S.streak} ${t("streak")}</span>
    </div>
    <div class="card glow">
      <div class="row sb">
        <div><b style="font-size:18px">${t("level")} ${LV[S.level]} ${S.lang==="bn"?["শুরুকারী","অন্বেষক","যোগাযোগকারী","অর্জনকারী","বিশেষজ্ঞ","মাস্টার"][S.level]:["Starter","Explorer","Communicator","Achiever","Expert","Master"][S.level]}</b><br><small>sub-step 2/3</small></div>
        <div class="pill c"><small>${t("activeTrack")}</small><br><b style="color:var(--cy)">${esc(S.track)}</b></div>
      </div>
      <p style="margin:8px 0 4px">XP ${S.xp} / ${need}</p>
      ${bar(pc)}
      <small style="color:var(--cy)">${Math.max(0,need-S.xp)} XP → ${LV[Math.min(5,S.level+1)]}</small>
    </div>
    <div class="card glow" style="text-align:center">
      <div class="call-avatar">👩‍🏫</div>
      <b style="font-size:18px">${t("liveCall")}</b>
      <p class="mu" style="margin-top:2px">${t("liveSub")}</p>
      <button class="btn" style="margin-top:10px" data-a="startCallHome">📞 ${t("startCall")}</button>
    </div>
    <div class="row sb"><h2>${t("todayPlan")}</h2><button class="pill" data-a="tab" data-v="practice">${t("viewAll")}</button></div>
    ${[["Speak for 5 minutes","Conversational practice • +50 XP","5m"],["Review 15 words","Spaced repetition • +30 XP","Due 15"],["Finish 1 interview mission","+100 XP • Bonus","🎁"]].map((x,i)=>`<div class="card todo ${S.todo[i]?"d":""}" style="padding:10px" data-a="todo" data-v="${i}"><div class="ck">${S.todo[i]?"✓":""}</div><div class="f1"><b>${x[0]}</b><br><small>${x[1]}</small></div><span class="tag am">${x[2]}</span></div>`).join("")}
    <div class="g g2">
      ${[["microphone",t("talkNow"),t("talkSub"),"startCallHome"],["pen-to-square",t("fixSentence"),t("fixSub"),"goGrammar"],["layer-group",t("reviewWords"),t("reviewSub"),"goVocab"],["microphone-lines",t("recordPitch"),t("recordSub"),"goPitch"]].map(q=>`<button class="card row" style="text-align:left;margin:0" data-a="${q[3]}"><i class="fa-solid fa-${q[0]}" style="color:var(--cy);font-size:20px"></i><div><b>${q[1]}</b><br><small>${q[2]}</small></div></button>`).join("")}
    </div>
    <div class="card glow" style="margin-top:10px">
      <span class="tag">▶ ${t("continueMission")}</span>
      <h2 style="margin:8px 0 2px">HR Interview — Junior Marketer</h2>
      <small>Roleplay • Behavioral questions</small>
      <div class="row" style="margin:8px 0"><div class="f1">${bar(40)}</div><button class="pill" data-a="startScenario" data-v="0">${S.lang==="bn"?"চালিয়ে যান":"Continue"} →</button></div>
    </div>`;
},
practice() {
  const f = S.filter;
  const ok = s => f==="all" || (s.lv[0] <= ({a:1,b:3,c:5})[f] && s.lv[1] >= ({a:0,b:2,c:4})[f]);
  let body = "";
  if (S.toolsTab === "missions") {
    body = `<div class="row wrap" style="margin-bottom:10px">${[["all",t("all")],["a","A1-A2"],["b","B1-B2"],["c","C1-C2"]].map(x=>`<button class="pill ${f===x[0]?"on":""}" data-a="filter" data-v="${x[0]}">${x[1]}</button>`).join("")}</div>` +
      SCENARIOS.map((s,i)=>({s,i})).filter(o=>ok(o.s)).map(({s,i})=>{
        const locked = (s.lockedBelow && S.level < s.lockedBelow);
        return `<button class="card ${locked?"lock":""}" style="width:100%;text-align:left" data-a="startScenario" data-v="${i}">
          <div class="row"><div class="ic"><i class="fa-solid fa-${locked?"lock":s.icon}"></i></div>
          <div class="f1"><b>${esc(s.title)}</b><br><small>${LV[s.lv[0]]}–${LV[s.lv[1]]} • ${s.turns} turns • ${s.xp} XP</small></div>
          <span class="tag ${["gn","am","vc"][s.diff-1]||"vc"}">${locked?"Locked • Level 15+":"🔥 Difficulty • "+s.diff}</span></div>
          <div style="margin-top:8px"><span class="tag vc">Track: ${esc(s.track)}</span><br><small>Objectives: ${esc(s.obj)}</small></div></button>`;
      }).join("");
  } else if (S.toolsTab === "tracks") {
    body = TRACKS.map((x,i)=>`<div class="card row"><div class="ic"><i class="fa-solid fa-route"></i></div><div class="f1"><b>${esc(x)}</b>${bar(30+i*15)}</div><button class="pill ${S.track===x?"on":""}" data-a="trk" data-v="${x}">${S.track===x?"Active":"Select"}</button></div>`).join("");
  } else {
    body = [["microphone","Live Voice Chat","startCallHome"],["spell-check","Grammar Fix","goGrammar"],["layer-group","Vocabulary SRS","goVocab"],["microphone-lines","Record a Pitch","goPitch"]].map(x=>`<button class="card row" style="width:100%;text-align:left" data-a="${x[2]}"><div class="ic"><i class="fa-solid fa-${x[0]}"></i></div><b>${x[1]}</b></button>`).join("");
  }
  return `${head("PRACTICE • English Coach")}
    <div class="tabs" style="margin-top:12px">${["missions","tracks","tools"].map(k=>`<button class="${S.toolsTab===k?"on":""}" data-a="tt" data-v="${k}">${t(k)}</button>`).join("")}</div>
    ${body}`;
},
call() {
  const P = per();
  const stText = {
    idle: t("startCall"), listening: t("listening"), hearing: t("hearing"),
    thinking: t("thinking"), speaking: t("speaking"), muted: t("muted")
  }[S.callState] || "Ready";
  const secs = Math.floor((now()-(S.sessionStart||now()))/1000);
  return `<div class="call-wrap">
    <div class="call-top">
      <button class="pill" data-a="backHome"><i class="fa-solid fa-chevron-left"></i></button>
      <b>🎙 ${esc(P[0])} • ${esc(S.topic)}</b>
      <button class="pill" data-a="lang"><b>${S.lang==="en"?"EN | বাংলা":"বাংলা | EN"}</b></button>
    </div>
    <div class="topic-bar">${TOPICS.map(tp=>`<button class="topic-pill ${S.topic===tp.id?"on":""}" data-a="setTopic" data-v="${tp.id}">${tp.bn}</button>`).join("")}</div>
    <div class="call-avatar">👩‍🏫</div>
    <div class="call-status">${stText}</div>
    <div class="orb-big ${S.callState}"></div>
    <div class="call-box" id="callBox">
      ${S.chat.length ? S.chat.map(m=>`
        <div class="call-bub ${m.role==="user"?"me":""}">${esc(m.text)}
          ${m.bn?`<span class="call-bn">🇧🇩 ${esc(m.bn)}</span>`:""}
          ${m.fix?`<br><span class="call-fix">✎ ${esc(m.fix)}</span>`:""}
        </div>`).join("") : `<div class="c mu" style="padding:14px;font-size:13px">Tap 📞 and speak English. Coach Maya will reply out loud.</div>`}
    </div>
    <div class="help-chips">
      <button class="help-chip" data-a="quick" data-v="What is the current topic? Please explain and give me starter sentences.">${t("whatTopic")}</button>
      <button class="help-chip" data-a="quick" data-v="How do I say this in English? Teach me useful phrases for this topic.">${t("howToSay")}</button>
      <button class="help-chip" data-a="quick" data-v="Please ask me a very simple question for my level.">${t("simpleQ")}</button>
      <button class="help-chip" data-a="quick" data-v="Give me a hint to answer your question.">${t("giveHint")}</button>
    </div>
    <div class="call-controls">
      <button class="cc-btn mute ${S.muted?"off":""}" data-a="toggleMute"><i class="fa-solid fa-${S.muted?"microphone-slash":"microphone"}"></i></button>
      <button class="cc-btn end" data-a="toggleCall"><i class="fa-solid fa-${S.callActive?"phone-slash":"phone"}"></i></button>
      <button class="cc-btn" data-a="endCall"><i class="fa-solid fa-chart-simple"></i></button>
    </div>
    <div class="call-typebar">
      <input id="callInput" type="text" placeholder="${t("typeHere")}" />
      <button data-a="sendTyped"><i class="fa-solid fa-paper-plane"></i></button>
    </div>
  </div>`;
},
grammar() {
  const r = S.gRes;
  const tabs = [t("correct"), t("natural"), t("professional")];
  return `<div class="row sb"><button class="pill" data-a="backHome"><i class="fa-solid fa-chevron-left"></i></button><h1 style="font-size:21px">${t("grammarFix")}</h1><span></span></div>
    <div class="card" style="margin-top:10px">
      <span class="tag">✎ ${t("yourInput")}</span>
      <textarea id="gi" rows="3" style="margin:8px 0">${esc(S.gIn)}</textarea>
      <div class="row" style="justify-content:flex-end">
        <button class="pill" data-a="gmic"><i class="fa-solid fa-microphone"></i></button>
      </div>
    </div>
    <button class="btn" data-a="fixit">✦ ${t("fixIt")}</button>
    ${r ? `<div class="card glow" style="margin-top:12px">
      <div class="tabs">${tabs.map((x,i)=>`<button class="${S.gTab===i?"on":""}" data-a="gt" data-v="${i}">${x}</button>`).join("")}</div>
      <p class="c" style="font-size:17px;line-height:1.6;margin:8px 0">${esc([r.correct,r.natural,r.professional][S.gTab]||r.correct||"")}</p>
      ${r.rule?`<div class="c"><span class="tag am">💡 ${esc(r.rule)}</span></div>`:""}
      ${r.bangla?`<div class="card" style="margin-top:8px;font-size:13.5px">${esc(r.bangla)}</div>`:""}
      ${r.map?`<p class="c" style="color:var(--em);margin-top:6px"><b>${esc(r.map)}</b></p>`:""}
    </div>
    <div class="g g3">
      <button class="pill" style="justify-content:center" data-a="hearGrammar"><i class="fa-solid fa-volume-high"></i> ${t("hear")}</button>
      <button class="pill" style="justify-content:center" data-a="saveGrammarMistake"><i class="fa-regular fa-bookmark"></i> ${t("saveMistake")}</button>
      <button class="pill" style="justify-content:center" data-a="gsim"><i class="fa-solid fa-repeat"></i> ${t("practiceSimilar")}</button>
    </div>` : ""}
    <h2>${t("history")}</h2>
    ${S.hist.map(h=>`<div class="card row sb" style="padding:10px"><span>🕘 <small>${esc(h[0])}</small> · "${esc(h[1])}"</span><span class="tag gn">Fixed</span></div>`).join("")}`;
},
vocab() {
  const d = S.deck;
  const w = WORDS[S.wi % WORDS.length];
  const ic = ["book","link","comment-dots","triangle-exclamation"];
  const cl = ["#3b82f6","#8b5cf6","#2dd4bf","#f97316"];
  const names = [LV[S.level]+" Core","Phrasal Verbs","Idioms",t("myMistakes")];
  const pc = Math.round(S.done/12*100);
  return `<div class="row sb"><button class="pill" data-a="backHome"><i class="fa-solid fa-chevron-left"></i></button><b>VOCABULARY SRS</b><span></span></div>
    <h2>${t("decks")}</h2>
    ${names.map((n,i)=>`<button class="card row ${d===i?"mine":""}" style="width:100%;text-align:left;margin-bottom:8px" data-a="deck" data-v="${i}">
      <div class="ic" style="color:${cl[i]}"><i class="fa-solid fa-${ic[i]}"></i></div>
      <div class="f1"><b>${esc(n)}</b>${i===0?`<br><small>🕒 due ${S.due[0]} · ➕ new 10 · ✔ mastered 142</small>`:""}</div>
      ${i?`<span class="am tag">due ${S.due[i]}</span>`:""}<i class="fa-solid fa-chevron-right mu"></i></button>`).join("")}
    <p class="c mu">⚡ Active Session<br>Session • ${S.done}/12 • ${pc}%</p>
    ${bar(pc)}
    <div class="flip" style="margin:12px 0">
      <div class="fc ${S.flip?"f":""}" data-a="flip">
        <div><span class="tag">FLIPCARD</span><h1 style="font-size:40px;margin-top:8px">${w.w}</h1><div style="color:var(--cy);font-size:19px">${w.ipa}</div><span class="tag vc">${w.pos}</span><p class="mu" style="margin-top:44px">Tap to flip · <i class="fa-solid fa-rotate"></i></p></div>
        <div class="bk"><h2 style="margin:0">${w.w}</h2><p>🌐 <b>${w.en}</b></p><p>🔗 বাংলা: <b>${w.bn}</b></p><p>❝ <b>“${w.ex}”</b></p><small>collocation: <span style="color:var(--cy)">${w.co}</span></small></div>
      </div>
    </div>
    <div class="g" style="grid-template-columns:repeat(3,1fr)">
      <button class="pill on" style="justify-content:center" data-a="flip">${t("flip")}</button>
      <button class="pill" style="justify-content:center" data-a="speakWord">🔊 ${t("listen")}</button>
      <button class="pill" style="justify-content:center" data-a="vqSpk">🎤 ${t("speak")}</button>
    </div>
    <p class="c" style="margin:12px">${t("howWell")}</p>
    <div class="rate">
      ${[["again","10m","#fb7185"],["hard","1d","#fb923c"],["good","3d","#38bdf8"],["easy","7d","#34d399"]].map(x=>`<button style="color:${x[2]};border-color:${x[2]}88;background:${x[2]}18" data-a="rate">${t(x[0])}<br><small>${x[1]}</small></button>`).join("")}
    </div>`;
},
mistakes() {
  return `<div class="row sb"><button class="pill" data-a="goVocab"><i class="fa-solid fa-chevron-left"></i></button><b>${t("myMistakes")}</b><span class="tag am">due ${S.mistakes.length}</span></div>
    ${S.mistakes.length ? S.mistakes.map(m=>`<div class="card" style="margin-top:10px">
      <div class="card rdc" style="margin:0 0 6px"><del>${esc(m.o)}</del></div>
      <div class="card gn" style="margin:0 0 6px">${esc(m.c)}</div>
      <span class="tag am">💡 ${esc(m.r)}</span>
      <p style="margin-top:6px"><small>${esc(m.b)}</small></p>
    </div>`).join("") : `<div class="card c mu">No mistakes saved yet.</div>`}
    <button class="btn" data-a="mclear">Mark all reviewed</button>`;
},
me() {
  const P = per();
  const p = S.ptab;
  const tabs = ["profile","progress","leaderboard","levelup"];
  let b = "";
  if (p === "profile") {
    b = `<div class="card glow">
      <div class="row"><div class="ic" style="width:74px;height:74px;border-radius:50%;font-size:32px">😎</div>
      <div class="f1"><div>Rank: <b style="color:var(--cy)">Speaker</b></div>
      <div>${t("level")}: <b>${LV[S.level]}</b></div></div></div>
      <b style="display:block;margin-top:6px">Asikul</b></div>
      <div class="card">
        <div class="row sb"><b>⏱ ${t("dailyGoal")}</b><b style="color:var(--cy)">${S.dailyGoal} mins</b></div>
        <input type="range" min="5" max="60" value="${S.dailyGoal}" data-i="gl">
        <div class="row sb" style="margin-top:8px"><b>🔊 ${t("voiceSpeed")}</b><b id="spv">${S.spd}x</b></div>
        <input type="range" min="0.5" max="1.5" step="0.1" value="${S.spd}" data-i="spd">
      </div>
      <div class="card"><b>${t("cefr")}</b><div class="row wrap" style="margin-top:8px">${LV.map((l,i)=>`<button class="pill ${S.level===i?"on":""}" data-a="lvl" data-v="${i}">${l}</button>`).join("")}</div></div>
      <div class="card row sb"><div><b>👤 ${t("persona")}</b><br><b>${esc(P[0])}</b><br><small>${esc(P[1])}</small></div><span class="tag vc">${LV[P[2]]}-${LV[P[3]]}</span></div>
      <div class="g g2">
        <div class="card"><b>${t("badges")}</b><div class="g g2" style="margin-top:8px">${[["⭐","First Word",1],["🔥","7-Day Flame",1],["🔒","Interview Ace",0],["🔒","Pronunciation Pro",0]].map(x=>`<div class="card c ${x[2]?"":"lock"}" style="margin:0;padding:8px"><div style="font-size:22px">${x[0]}</div><small>${x[1]}<br>${x[2]?"Earned":"Locked"}</small></div>`).join("")}</div></div>
        ${lb()}
      </div>`;
  } else if (p === "progress") {
    const wk = [8,12,10,15,9,14,10], D = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
    const col = ["#38d6ff","#a855f7","#f472b6","#fb7185"];
    const ser = [[3,4,5,6,5,4,6],[2,3,3,4,4,5,5],[1,2,2,2,3,3,4],[1,1,2,2,2,3,3]];
    b = `<div class="card"><b>📊 ${t("weeklyMinutes")}</b><div class="bars" style="margin-top:8px">${wk.map((v,i)=>`<div><small>${D[i]}</small><i style="height:${v*6}px"></i>${v}</div>`).join("")}</div></div>
      <div class="card"><b>📈 ${t("trends")}</b><svg viewBox="0 0 300 110" width="100%">${ser.map((s,k)=>`<polyline fill="none" stroke="${col[k]}" stroke-width="2.5" points="${s.map((v,i)=>`${i*48+6},${100-v*14}`).join(" ")}"/>`).join("")}</svg>
      <div class="row wrap"><small style="color:${col[0]}">● Speaking</small><small style="color:${col[1]}">● Listening</small><small style="color:${col[2]}">● Reading</small><small style="color:${col[3]}">● Writing</small></div></div>`;
  } else if (p === "leaderboard") {
    b = lb();
  } else {
    b = `<div class="card c glow"><div style="font-size:66px">🏅</div><h1>${LV[Math.min(5,S.level+1)]}</h1><p class="mu">${Math.max(0,9000-S.xp)} XP to go</p>${bar(S.xp/90)}<button class="btn" style="margin-top:12px" data-a="levelup">🎉 Level up!</button></div>`;
  }
  return `<div class="row sb"><b style="font-size:19px">✈️ Sir English AI</b><div class="row"><button class="pill" data-a="theme"><i class="fa-solid fa-circle-half-stroke"></i></button><button class="pill" data-a="lang"><b>EN | বাংলা</b></button></div></div>
    <div class="tabs" style="margin-top:12px">${tabs.map(k=>`<button class="${p===k?"on":""}" data-a="me" data-v="${k}">${t(k==="profile"?"profile":k==="progress"?"progress":k==="leaderboard"?"leaderboard":"levelUp")}</button>`).join("")}</div>
    ${b}`;
},
report() {
  const r = S.rep;
  return `<div class="row sb"><button class="pill" data-a="backHome"><i class="fa-solid fa-chevron-left"></i></button><b>${t("report")}</b><button class="pill" data-a="shareReport"><i class="fa-solid fa-share-nodes"></i></button></div>
    <div class="card c" style="margin-top:10px"><div class="ring big" style="--p:${r.o};--c:#38d6ff"><b>${r.o}</b></div><br><span class="tag gn">✦ +${r.xp} XP</span></div>
    <div class="g g2">${ring(r.f,"Fluency",3,"#38d6ff")}${ring(r.g,"Grammar",1,"#a855f7")}${ring(r.v,"Vocabulary",4,"#fbbf24")}${ring(r.c,"Confidence",6,"#34d399")}</div>
    ${r.mo ? `<div class="card"><b>${t("mistake")}</b><div class="card rdc" style="margin:6px 0">Original: ${esc(r.mo)}</div><div class="card gn" style="margin:6px 0">Corrected: ${esc(r.mc)}</div><div class="card am" style="margin:6px 0">💡 ${esc(r.mr)}</div><small>${esc(r.mb)}</small></div>` : ""}
    ${r.bl ? `<div class="card gn">✦ <b>${t("bestLine")}</b><br><i>${esc(r.bl)}</i></div>` : ""}
    <div class="card"><b>🎯 ${t("nextStep")}</b><br>${esc(r.ns)}</div>
    <div class="row"><button class="btn o f1" data-a="shareReport">${t("share")}</button><button class="btn f1" data-a="backHome">${S.lang==="bn"?"চালিয়ে যান":"Continue"} ›</button></div>`;
}
};
const lb = () => `<div class="card"><b>🏆 ${t("leaderboard")}</b><br><small>Silver • Top 10</small>${[["Nadia K",1820],["Rahim U",1710],["Tanvir A",1604],["You",1540],["Sadia M",1388]].map((x,i)=>`<div class="row sb ${x[0]==="You"?"card mine":""}" style="padding:6px;margin:4px 0"><span>${i+1}. <b>${x[0]}</b></span><span>${x[1]}</span></div>`).join("")}</div>`;

/* ---------------- Render ---------------- */
function render() {
  document.documentElement.lang = S.lang;
  document.body.className = S.theme;
  const app = $("#app"), nav = $("#nav");
  let sc = S.screen;
  if (sc === "main") {
    if (S.tab === "home") sc = "home";
    else if (S.tab === "practice") sc = "practice";
    else if (S.tab === "call") sc = "call";
    else if (S.tab === "words") sc = "vocab";
    else if (S.tab === "me") sc = "me";
  }
  if (sc === "grammar") app.innerHTML = V.grammar();
  else if (sc === "mistakes") app.innerHTML = V.mistakes();
  else app.innerHTML = V[sc]();

  const showNav = (S.screen === "main" && sc !== "call" && sc !== "grammar" && sc !== "mistakes");
  nav.style.display = showNav ? "flex" : "none";
  if (showNav) {
    nav.innerHTML = [
      ["home","house",t("home")],
      ["practice","book-open",t("practice")],
      ["call","microphone",t("call")],
      ["words","book",t("words")],
      ["me","user",t("me")]
    ].map(x=>`<button class="${S.tab===x[0]?"on":""} ${x[0]==="call"?"talk":""}" data-a="tab" data-v="${x[0]}"><i class="fa-solid fa-${x[1]}"></i>${x[2]}</button>`).join("");
  }
  const box = $("#callBox"); if (box) box.scrollTop = box.scrollHeight;
  const inp = $("#callInput"); if (inp) inp.onkeydown = e => { if (e.key==="Enter") sendTyped(); };
}

/* ---------------- Actions ---------------- */
function sendTyped() {
  unlockAudio();
  const inp = $("#callInput");
  const v = inp ? inp.value.trim() : "";
  if (!v) return;
  if (inp) inp.value = "";
  processCallTurn(v);
}

async function runGrammar() {
  const inp = $("#gi");
  S.gIn = inp ? inp.value.trim() : S.gIn;
  toast("AI fixing…");
  try {
    S.gRes = await apiPost("/api/ai/grammar", { text: S.gIn, level: LV[S.level] });
    S.hist.unshift(["Just now", S.gIn.slice(0,24)+(S.gIn.length>24?"...":"")]);
    persist(); render();
  } catch(e) { toast("Server waking up, try again in a moment"); }
}

async function startGrammarMic() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast(t("recError")); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio:true });
    micChunksForGrammar = [];
    const rec = new MediaRecorder(stream);
    micRecForGrammar = rec;
    rec.ondataavailable = e => { if (e.data?.size) micChunksForGrammar.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach(tk=>tk.stop());
      toast("Transcribing…");
      try {
        const blob = new Blob(micChunksForGrammar, { type:"audio/webm" });
        const fd = new FormData(); fd.append("file", blob, "voice.webm");
        const r = await fetch(API+"/api/ai/transcribe", { method:"POST", body:fd });
        const d = await r.json();
        if (r.ok && d.text) { S.gIn = d.text; render(); toast("Done ✓"); }
        else toast(t("recError"));
      } catch(e){ toast(t("recError")); }
    };
    rec.start(); toast("🎤 Listening… tap mic again to stop");
    const btn = document.querySelector('[data-a="gmic"]');
    if (btn) btn.dataset.a = "gmicStop";
  } catch(e){ toast(t("recError")); }
}
function stopGrammarMic() {
  if (micRecForGrammar && micRecForGrammar.state !== "inactive") {
    try { micRecForGrammar.stop(); } catch(e){}
  }
  const btn = document.querySelector('[data-a="gmicStop"]');
  if (btn) btn.dataset.a = "gmic";
}

function openPitch() {
  S.pitch = { on:false, sec:0, tm:null, res:null };
  $("#modal").className = "";
  renderPitch();
}
function renderPitch() {
  const p = S.pitch;
  $("#modal").innerHTML = `<div class="card c">
    <h2>🎙 ${t("pitch")}</h2>
    <div class="orb-big ${p.on?"hearing":"idle"}"></div>
    <h1 id="pt">${fmt(p.sec)}</h1>
    <p class="mu">${p.on ? (S.lang==="bn"?"রেকর্ড হচ্ছে… থামাতে চাপুন":"Recording… tap to stop") : (S.lang==="bn"?"৬০ সেকেন্ডের পিচ শুরু করুন":"Tap to start your 60-second pitch")}</p>
    <button class="mic" style="margin:10px auto" data-a="pitchToggle"><i class="fa-solid fa-${p.on?"stop":"microphone"}"></i></button>
    ${p.res ? `<div class="g g3 c" style="margin-top:8px">${ring(p.res.clarity,"Clarity",4,"#38d6ff")}${ring(p.res.pace,"Pace",2,"#a855f7")}${ring(p.res.confidence,"Confidence",5,"#34d399")}</div>
      <p class="mu" style="margin:8px">${esc(p.res.tip||"")}</p>` : ""}
    <button class="btn o" style="margin-top:10px" data-a="pitchClose">Close</button>
  </div>`;
}

async function togglePitch() {
  const p = S.pitch;
  if (!p.on) {
    p.on = true; p.sec = 0; p.res = null;
    p.tm = setInterval(()=>{ p.sec++; const el=$("#pt"); if (el) el.textContent = fmt(p.sec); }, 1000);
    renderPitch();
  } else {
    p.on = false; clearInterval(p.tm);
    renderPitch();
    toast("Analyzing pitch…");
    try {
      p.res = await apiPost("/api/ai/pitch", { text: S.gIn || "My name is Asikul and I want to improve my English speaking for my future career." });
    } catch(e) {
      p.res = { clarity:82, pace:74, confidence:79, tip:"Speak slowly and pause after key points." };
    }
    renderPitch();
  }
}

/* ---------------- Click Handler ---------------- */
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-a]");
  if (!el) return;
  const a = el.dataset.a, v = el.dataset.v;
  hap(); unlockAudio();

  if (a === "theme") { S.theme = S.theme==="dark"?"light":"dark"; setLS("theme",S.theme); render(); }
  else if (a === "lang") { S.lang = S.lang==="en"?"bn":"en"; setLS("lang",S.lang); render(); }
  else if (a === "goal") { S.goal = +v; render(); }
  else if (a === "mins") { S.mins = +v; persist(); render(); }
  else if (a === "pt") { S.pt = { i:0, s:0 }; render(); }
  else if (a === "ans") {
    const p = S.pt; if (!p) return;
    if (+v === PQ[p.i][2]) p.s++;
    p.i++;
    if (p.i >= 5) S.level = [0,1,2,2,3,4][p.s] ?? 2;
    render();
  }
  else if (a === "begin") { S.onboarded = true; setLS("onboarded",true); goHome(); }
  else if (a === "tab") {
    if (v === "call") { if (S.screen==="call" && S.callActive) { render(); } else startCall(); return; }
    S.screen = "main"; S.tab = v; render();
    if (v === "me") S.ptab = S.ptab || "profile";
  }
  else if (a === "backHome") { if (S.callActive) endCall(); else goHome(); }
  else if (a === "todo") { S.todo[+v] ^= 1; if (S.todo[+v]) confetti(); persist(); render(); }
  else if (a === "startCallHome") { startCall(S.topic); }
  else if (a === "goGrammar") { S.screen = "grammar"; render(); }
  else if (a === "goVocab") { S.screen = "main"; S.tab = "words"; render(); }
  else if (a === "goPitch") { openPitch(); }
  else if (a === "filter") { S.filter = v; render(); }
  else if (a === "tt") { S.toolsTab = v; render(); }
  else if (a === "trk") { S.track = v; persist(); syncUser(); toast("Track: "+v); render(); }
  else if (a === "startScenario") {
    const sc = SCENARIOS[+v];
    if (sc.lockedBelow && S.level < sc.lockedBelow) { toast("🔒 Locked • Level up first"); return; }
    S.track = sc.track; S.topic = sc.title;
    startCall(sc.title);
  }
  else if (a === "setTopic") { S.topic = v; if (S.callActive) { S.chat=[]; processCallTurn("__START__"); } else render(); }
  else if (a === "toggleMute") {
    S.muted = !S.muted;
    if (S.muted) { pauseVAD(); stopChunkRec(); setCallState("muted"); }
    else if (S.callActive) { setCallState("listening"); resumeVAD(); }
  }
  else if (a === "toggleCall") { if (S.callActive) endCall(); else startCall(S.topic); }
  else if (a === "endCall") { endCall(); }
  else if (a === "sendTyped") { sendTyped(); }
  else if (a === "quick") { processCallTurn(v); }
  else if (a === "fixit") { runGrammar(); }
  else if (a === "gt") { S.gTab = +v; render(); }
  else if (a === "gmic") { startGrammarMic(); }
  else if (a === "gmicStop") { stopGrammarMic(); }
  else if (a === "hearGrammar") {
    const r = S.gRes;
    if (r) speakText([r.correct,r.natural,r.professional][S.gTab] || r.correct);
  }
  else if (a === "saveGrammarMistake") {
    const r = S.gRes;
    if (r) {
      S.mistakes.unshift({ o:S.gIn, c:r.correct||"", r:r.rule||"Grammar", b:r.bangla||"" });
      S.due[3] = S.mistakes.length;
      persist(); toast(t("savedOk"));
    }
  }
  else if (a === "gsim") {
    S.gIn = "Last week she go to school and eat rice.";
    S.gRes = null; S.gTab = 0; render(); toast("Try this one!");
  }
  else if (a === "deck") {
    S.deck = +v;
    if (+v === 3) { S.screen = "mistakes"; render(); return; }
    S.wi = 0; S.flip = false; render();
  }
  else if (a === "flip") { S.flip = !S.flip; render(); }
  else if (a === "speakWord") { speakText(WORDS[S.wi % WORDS.length].w); }
  else if (a === "vqSpk") { toast("🎤 Say: " + WORDS[S.wi % WORDS.length].w); speakText(WORDS[S.wi % WORDS.length].w); }
  else if (a === "rate") {
    S.done++; S.due[S.deck] = Math.max(0, S.due[S.deck]-1); S.wi++; S.flip = false;
    if (S.done >= 12) { S.done = 0; S.xp += 30; confetti(); toast("Session complete! +30 XP"); }
    persist(); syncUser(); render();
  }
  else if (a === "mclear") { S.mistakes = []; S.due[3] = 0; persist(); S.screen="main"; S.tab="words"; render(); toast("Reviewed ✓"); }
  else if (a === "me") { S.ptab = v; render(); }
  else if (a === "lvl") { S.level = +v; persist(); syncUser(); toast(LV[+v]); render(); }
  else if (a === "levelup") {
    confetti(); S.level = Math.min(5,S.level+1); S.xp = 0; persist(); syncUser();
    $("#modal").className = "";
    $("#modal").innerHTML = `<div class="card c glow"><div style="font-size:64px">🏅</div><h1>Level ${LV[S.level]}!</h1><p class="mu">${t("level")} ${LV[S.level]}</p><button class="btn" data-a="modalClose">Awesome</button></div>`;
  }
  else if (a === "modalClose" || a === "pitchClose") {
    if (S.pitch?.tm) clearInterval(S.pitch.tm);
    $("#modal").className = "hide";
  }
  else if (a === "pitchToggle") { togglePitch(); }
  else if (a === "shareReport") {
    const m = `I scored ${S.rep?.o||75} on Sir English AI! +${S.rep?.xp||60} XP 🔥`;
    if (tg?.openTelegramLink) tg.openTelegramLink("https://t.me/share/url?url="+encodeURIComponent("https://t.me/SirEnglishAIBot")+"&text="+encodeURIComponent(m));
    else { try { navigator.clipboard.writeText(m); } catch(e){} toast(t("copyOk")); }
  }
});

/* Sliders */
document.addEventListener("input", e => {
  const k = e.target.dataset.i;
  if (!k) return;
  if (k === "gl") S.dailyGoal = +e.target.value;
  if (k === "spd") { S.spd = +e.target.value; const s = $("#spv"); if (s) s.textContent = S.spd+"x"; }
  persist();
});

/* Start */
render();
