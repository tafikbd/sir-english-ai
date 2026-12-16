(() => {
'use strict';

const API = 'https://sir-english-ai.onrender.com';
const STORE = 'sirEnglish.v1';
const TIMEOUT = 60000;
const VAD = { minThreshold: 0.018, onsetMs: 150, silenceMs: 1300, idleMs: 8000, maxMs: 30000 };

const $ = id => document.getElementById(id);
const tg = window.Telegram && window.Telegram.WebApp;
const userId = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? String(tg.initDataUnsafe.user.id) : null;

/* ---------- i18n ---------- */
const I18N = {
  en: {
    subtitle: 'Live English speaking practice', statMin: 'Min today', statStreak: 'Day streak', statXp: 'Total XP', statMistakes: 'Mistakes',
    level: 'LEVEL', track: 'TRACK', topic: 'TOPIC', explain: 'EXPLANATIONS IN', handsfree: 'Hands-free (auto listen)',
    start: 'Start Call', startHint: 'Tap Start Call and allow the microphone.', grammarFix: 'Grammar Fix', typeHere: 'Or type here...', end: 'End',
    listening: 'Listening... speak now', hearing: 'Hearing you...', thinking: 'Thinking...', speaking: 'Speaking...', paused: 'Paused',
    reportTitle: 'Call Report', again: 'Practice Again', backSetup: 'Back to Setup', gPlaceholder: 'Type or speak an English sentence...',
    speak: 'Speak', stop: 'Stop', transcribing: 'Transcribing...', fixAi: 'Fix with AI', fixing: 'Fixing...',
    tCorrect: 'Correct', tNatural: 'Natural', tPro: 'Professional', hear: 'Hear', saveMistake: 'Save to My Mistakes', myMistakes: 'My Mistakes',
    rule: 'RULE', bangla: 'BENGALI EXPLANATION', map: 'WRONG → RIGHT', pron: 'PRONUNCIATION TIP',
    overall: 'Overall', fluency: 'Fluency', grammar: 'Grammar', vocab: 'Vocabulary', confidence: 'Confidence',
    mistake: 'MISTAKE CORRECTION', best: 'YOUR BEST LINE', next: 'NEXT STEP', making: 'Preparing your report...', retry: 'Retry',
    noTurns: 'You did not speak or type in this call, so there is nothing to score.',
    empty: 'No saved mistakes yet. Save one from Grammar Fix or a call report.',
    waking: 'Server waking up... this can take up to a minute.', netErr: 'Could not reach the server. Please try again.',
    micDenied: 'Microphone not available. You can type instead.', notHeard: 'I could not hear that. Please try again.',
    ttsFail: 'Voice could not be played.', saved: 'Saved to My Mistakes', already: 'Already saved', writeFirst: 'Write or speak a sentence first.'
  },
  bn: {
    subtitle: 'লাইভ ইংরেজি স্পিকিং প্র্যাকটিস', statMin: 'আজ মিনিট', statStreak: 'টানা দিন', statXp: 'মোট XP', statMistakes: 'ভুল',
    level: 'লেভেল', track: 'ট্র্যাক', topic: 'টপিক', explain: 'ব্যাখ্যার ভাষা', handsfree: 'হ্যান্ডস-ফ্রি (নিজে থেকে শুনবে)',
    start: 'কল শুরু করুন', startHint: 'কল শুরু চাপুন এবং মাইক্রোফোনের অনুমতি দিন।', grammarFix: 'গ্রামার ঠিক করুন', typeHere: 'অথবা এখানে লিখুন...', end: 'শেষ',
    listening: 'শুনছি... বলুন', hearing: 'আপনার কথা শুনছি...', thinking: 'ভাবছি...', speaking: 'বলছি...', paused: 'বিরতি',
    reportTitle: 'কল রিপোর্ট', again: 'আবার প্র্যাকটিস', backSetup: 'সেটআপে ফিরুন', gPlaceholder: 'একটি ইংরেজি বাক্য লিখুন বা বলুন...',
    speak: 'বলুন', stop: 'থামান', transcribing: 'লেখা হচ্ছে...', fixAi: 'AI দিয়ে ঠিক করুন', fixing: 'ঠিক করা হচ্ছে...',
    tCorrect: 'সঠিক', tNatural: 'স্বাভাবিক', tPro: 'প্রফেশনাল', hear: 'শুনুন', saveMistake: 'ভুলটি সেভ করুন', myMistakes: 'আমার ভুলগুলো',
    rule: 'নিয়ম', bangla: 'বাংলা ব্যাখ্যা', map: 'ভুল → সঠিক', pron: 'উচ্চারণ টিপস',
    overall: 'সামগ্রিক', fluency: 'সাবলীলতা', grammar: 'গ্রামার', vocab: 'শব্দভান্ডার', confidence: 'আত্মবিশ্বাস',
    mistake: 'ভুল সংশোধন', best: 'আপনার সেরা বাক্য', next: 'পরের ধাপ', making: 'রিপোর্ট তৈরি হচ্ছে...', retry: 'আবার চেষ্টা করুন',
    noTurns: 'এই কলে আপনি কিছু বলেননি বা লেখেননি, তাই স্কোর দেওয়ার কিছু নেই।',
    empty: 'এখনো কোনো ভুল সেভ করা নেই। গ্রামার ফিক্স বা কল রিপোর্ট থেকে সেভ করুন।',
    waking: 'সার্ভার চালু হচ্ছে... এক মিনিট পর্যন্ত লাগতে পারে।', netErr: 'সার্ভারে সংযোগ হয়নি। আবার চেষ্টা করুন।',
    micDenied: 'মাইক্রোফোন পাওয়া যায়নি। লিখে চালাতে পারেন।', notHeard: 'কথা বোঝা যায়নি। আবার বলুন।',
    ttsFail: 'ভয়েস চালানো যায়নি।', saved: 'সেভ হয়েছে', already: 'আগেই সেভ করা আছে', writeFirst: 'আগে একটি বাক্য লিখুন বা বলুন।'
  }
};
const t = key => I18N[data.settings.uiLang][key] || I18N.en[key] || key;

/* ---------- storage + sync ---------- */
const defaults = () => ({
  xp: 0, days: {}, mistakes: [], deleted: [],
  settings: { uiLang: 'en', level: 'Intermediate', track: 'General', topic: 'Daily conversation', lang: 'bn', handsfree: true }
});

function loadLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE + '.' + (userId || 'guest'))) || {};
    const d = defaults();
    return { ...d, ...raw, settings: { ...d.settings, ...raw.settings } };
  } catch (_) { return defaults(); }
}
let data = loadLocal();

function persist() {
  try { localStorage.setItem(STORE + '.' + (userId || 'guest'), JSON.stringify(data)); } catch (_) {}
}
function save() { persist(); renderStats(); scheduleSync(); }

function merge(remote) {
  if (!remote || typeof remote !== 'object') return;
  data.xp = Math.max(data.xp, Number(remote.xp) || 0);
  for (const [day, sec] of Object.entries(remote.days || {})) data.days[day] = Math.max(data.days[day] || 0, Number(sec) || 0);
  data.deleted = [...new Set([...data.deleted, ...(Array.isArray(remote.deleted) ? remote.deleted : [])])];
  const byId = new Map();
  [...(Array.isArray(remote.mistakes) ? remote.mistakes : []), ...data.mistakes].forEach(m => { if (m && m.id) byId.set(m.id, m); });
  data.mistakes = [...byId.values()].filter(m => !data.deleted.includes(m.id)).sort((a, b) => b.ts - a.ts).slice(0, 200);
}

// Never upload before a successful download, so an empty phone cannot overwrite cloud progress.
let cloudReady = false, syncTimer = null;
async function cloudLoad() {
  if (!userId) return false;
  try {
    const res = await api('/api/user/load?user_id=' + encodeURIComponent(userId), { quiet: true });
    let remote = res && (res.data !== undefined ? res.data : res.user !== undefined ? res.user : res);
    if (typeof remote === 'string') remote = JSON.parse(remote);
    merge(remote);
    cloudReady = true;
    persist(); renderStats();
    return true;
  } catch (_) { return false; }
}
function scheduleSync() {
  if (!userId) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    if (!cloudReady && !(await cloudLoad())) return;
    const { settings, ...progress } = data;
    api('/api/user/save', { json: { user_id: userId, data: progress }, quiet: true }).catch(() => {});
  }, 1500);
}

/* ---------- UI helpers ---------- */
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}
const str = v => {
  if (v === null || v === undefined || v === false) return '';
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join('\n');
  if (typeof v === 'object') {
    const from = v.wrong || v.original, to = v.right || v.corrected || v.correct;
    return from && to ? from + ' → ' + to : Object.values(v).map(str).filter(Boolean).join(' — ');
  }
  const s = String(v).trim();
  return /^(null|none|n\/a)$/i.test(s) ? '' : s;
};

let toastTimer;
function toast(msg, ms = 3000) {
  $('toast').textContent = msg;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), ms);
}
function haptic() { try { tg.HapticFeedback.impactOccurred('light'); } catch (_) {} }

let current = 'setup';
function show(name) {
  current = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
  try { name === 'setup' ? tg.BackButton.hide() : tg.BackButton.show(); } catch (_) {}
}

/* ---------- API ---------- */
async function api(path, { json, form, binary, quiet, signal } = {}) {
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  if (signal) signal.aborted ? abort() : signal.addEventListener('abort', abort);
  const kill = setTimeout(abort, TIMEOUT);
  const wake = quiet ? null : setTimeout(() => toast(t('waking'), 8000), 5000);
  try {
    const opts = { signal: ctrl.signal };
    if (json) { opts.method = 'POST'; opts.headers = { 'Content-Type': 'application/json' }; opts.body = JSON.stringify(json); }
    if (form) { opts.method = 'POST'; opts.body = form; }
    const res = await fetch(API + path, opts);
    if (!res.ok) { const err = new Error('HTTP ' + res.status); err.status = res.status; throw err; }
    return binary ? await res.arrayBuffer() : await res.json();
  } finally {
    clearTimeout(kill); clearTimeout(wake);
    if (signal) signal.removeEventListener('abort', abort);
  }
}

/* ---------- audio output ---------- */
let audioCtx = null, source = null, stopPlayback = null, playToken = 0;
const player = new Audio();

function silentWavUrl() {
  const bytes = new Uint8Array(46), v = new DataView(bytes.buffer);
  const text = (o, s) => [...s].forEach((c, i) => { bytes[o + i] = c.charCodeAt(0); });
  text(0, 'RIFF'); v.setUint32(4, 38, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, 2, true);
  return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
}

// Must run synchronously inside a user gesture.
let playerPrimed = false;
function unlockAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (Ctx) {
    if (!audioCtx || audioCtx.state === 'closed') audioCtx = new Ctx();
    if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
    const s = audioCtx.createBufferSource();
    s.buffer = audioCtx.createBuffer(1, 1, 22050);
    s.connect(audioCtx.destination);
    s.start(0);
  }
  if (!playerPrimed) {
    playerPrimed = true;
    player.src = silentWavUrl();
    player.play().catch(() => { playerPrimed = false; });
  }
}

function stopSpeaking() {
  playToken++;
  if (stopPlayback) stopPlayback();
}

// Each player resolves when playback ends or is stopped, and rejects if it cannot start.
function playBuffer(buffer) {
  return new Promise(resolve => {
    const node = audioCtx.createBufferSource();
    let guard;
    const done = () => {
      clearTimeout(guard);
      node.onended = null;
      try { node.stop(); } catch (_) {}
      if (source === node) { source = null; stopPlayback = null; }
      resolve();
    };
    node.buffer = buffer;
    node.connect(audioCtx.destination);
    node.onended = done;
    source = node; stopPlayback = done;
    guard = setTimeout(done, buffer.duration * 1000 + 1500);
    node.start(0);
  });
}
function playElement(arrayBuf) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([arrayBuf], { type: 'audio/mpeg' }));
    const done = err => {
      player.onended = player.onerror = null;
      player.pause();
      URL.revokeObjectURL(url);
      stopPlayback = null;
      err ? reject(err) : resolve();
    };
    player.onended = () => done();
    player.onerror = () => done(new Error('audio'));
    stopPlayback = () => done();
    player.src = url;
    player.play().catch(done);
  });
}
function playSynth(text) {
  return new Promise(resolve => {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) { toast(t('ttsFail')); return resolve(); }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    let guard;
    const done = () => { clearTimeout(guard); u.onend = u.onerror = null; stopPlayback = null; resolve(); };
    u.onend = done;
    u.onerror = () => { toast(t('ttsFail')); done(); };
    stopPlayback = () => { synth.cancel(); done(); };
    guard = setTimeout(done, 3000 + text.length * 100);
    synth.cancel();
    synth.speak(u);
  });
}

async function speak(text, signal) {
  stopSpeaking();
  const token = playToken;
  let bytes = null;
  try { bytes = await api('/api/tts', { json: { text }, binary: true, signal }); } catch (_) {}
  if (token !== playToken) return;
  if (bytes && bytes.byteLength) {
    if (audioCtx) {
      try {
        if (audioCtx.state !== 'running') await Promise.race([audioCtx.resume(), new Promise(r => setTimeout(r, 800))]);
        if (audioCtx.state !== 'running') throw new Error('suspended');
        // decodeAudioData detaches its input, so decode a copy and keep the original for the fallback.
        const buffer = await new Promise((ok, no) => {
          const p = audioCtx.decodeAudioData(bytes.slice(0), ok, no);
          if (p) p.catch(no);
        });
        if (token !== playToken) return;
        return await playBuffer(buffer);
      } catch (_) {}
    }
    if (token !== playToken) return;
    try { return await playElement(bytes); } catch (_) {}
  }
  if (token === playToken) await playSynth(text);
}

/* ---------- recording ---------- */
const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
const getMic = () => canRecord()
  ? navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
  : Promise.reject(new Error('unsupported'));
const releaseStream = stream => stream && stream.getTracks().forEach(tr => tr.stop());

function createRecorder(stream) {
  const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
    .find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise(resolve => { rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || type || 'audio/webm' })); });
  rec.start(250);
  return { stop() { if (rec.state !== 'inactive') rec.stop(); return done; } };
}

async function transcribe(blob, signal) {
  const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const form = new FormData();
  form.append('file', blob, 'speech.' + ext);
  return str((await api('/api/ai/transcribe', { form, signal })).text);
}

/* ---------- live call ---------- */
let call = null;
const alive = c => call === c;

function setState(state) {
  if (!call) return;
  call.state = state;
  $('status').dataset.state = state;
  $('statusText').textContent = t(state);
  $('micBtn').classList.toggle('paused', state === 'paused');
  if (state !== 'hearing') $('micRing').style.opacity = 0;
}

function addBubble(role, text) {
  const bubble = el('div', 'bubble ' + role);
  bubble.append(el('div', 'en', text));
  $('chat').append(bubble);
  $('chat').scrollTop = $('chat').scrollHeight;
  return bubble;
}

async function startCall() {
  if (call) return;
  unlockAudio();
  const s = data.settings;
  const c = call = {
    level: s.level, track: s.track, topic: s.topic, handsfree: s.handsfree,
    start: Date.now(), history: [], turns: 0, state: 'thinking', abort: new AbortController(),
    stream: null, rec: null, analyser: null, micSource: null, paused: false, busy: true
  };
  $('chat').replaceChildren();
  $('topicHint').hidden = true;
  $('textInput').value = '';
  $('topicLine').textContent = [c.topic, c.track, c.level].join(' · ');
  $('timer').textContent = '00:00';
  renderCallLang();
  show('call');
  setState('thinking');
  c.tick = setInterval(() => {
    const sec = Math.floor((Date.now() - c.start) / 1000);
    $('timer').textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }, 500);
  try { tg.enableClosingConfirmation(); } catch (_) {}

  try {
    const stream = await getMic();
    if (!alive(c)) return releaseStream(stream);
    c.stream = stream;
    if (audioCtx) {
      c.analyser = audioCtx.createAnalyser();
      c.analyser.fftSize = 1024;
      c.micSource = audioCtx.createMediaStreamSource(stream);
      c.micSource.connect(c.analyser);
      c.vad = setInterval(() => vadTick(c), 60);
    }
  } catch (_) {
    if (!alive(c)) return;
    toast(t('micDenied'), 4000);
  }
  sendMessage('__START__', c);
}

async function sendMessage(message, c = call) {
  if (!c || !alive(c)) return;
  const isStart = message === '__START__';
  c.busy = true;
  discardRecording(c);
  stopSpeaking();
  setState('thinking');
  if (!isStart) { addBubble('user', message); c.turns++; }
  const history = c.history.slice(-12);
  if (!isStart) c.history.push({ role: 'user', content: message });
  const typing = addBubble('coach typing', '•••');
  let res;
  try {
    res = await api('/api/ai/chat', {
      json: { message, level: c.level, scenario: c.topic, track: c.track, lang: data.settings.lang, history },
      signal: c.abort.signal
    });
    if (!str(res.reply)) throw new Error('empty');
  } catch (_) {
    if (!alive(c)) return;
    typing.remove();
    toast(t('netErr'));
    const retry = el('button', 'pill retry', t('retry'));
    retry.type = 'button';
    retry.onclick = () => {
      if (c.busy) return;
      unlockAudio();
      retry.remove();
      if (!isStart) {
        const i = c.history.map(h => h.content).lastIndexOf(message);
        if (i >= 0) c.history.splice(i, 1);
        c.turns--;
        const mine = [...$('chat').querySelectorAll('.bubble.user')].reverse().find(b => b.textContent === message);
        if (mine) mine.remove();
      }
      sendMessage(message, c);
    };
    $('chat').append(retry);
    c.busy = false;
    resumeListening(c);
    return;
  }
  if (!alive(c)) return;
  typing.remove();
  const reply = str(res.reply);
  c.history.push({ role: 'assistant', content: reply });

  const bubble = addBubble('coach', reply);
  if (str(res.reply_bn)) bubble.append(el('div', 'bn', str(res.reply_bn)));
  const fix = str(res.fix);
  if (fix) bubble.append(el('span', 'fix', '✎ ' + fix));
  const replay = el('button', 'replay');
  replay.type = 'button';
  replay.setAttribute('aria-label', t('hear'));
  replay.append(el('i', 'fa-solid fa-volume-high'));
  replay.onclick = () => { unlockAudio(); if (!c.busy) say(c, reply); };
  bubble.append(replay);
  $('chat').scrollTop = $('chat').scrollHeight;

  const hint = str(res.topic_hint);
  $('topicHint').textContent = hint;
  $('topicHint').hidden = !hint;
  await say(c, reply);
}

async function say(c, text) {
  c.busy = true;
  discardRecording(c);
  setState('speaking');
  const mine = c.speech = (c.speech || 0) + 1;
  await speak(text, c.abort.signal);
  if (!alive(c) || c.speech !== mine || c.state !== 'speaking') return;
  c.busy = false;
  // short gap so the tail of Maya's voice is not picked up
  setTimeout(() => { if (alive(c) && !c.busy && !c.rec) resumeListening(c); }, 350);
}

function resumeListening(c) {
  if (!alive(c) || c.busy || c.rec) return;
  if (c.handsfree && c.stream && c.analyser && !c.paused && !document.hidden && document.activeElement !== $('textInput')) startRecording(c, 'auto');
  else setState('paused');
}

function startRecording(c, mode) {
  try {
    c.rec = { mode, recorder: createRecorder(c.stream), at: Date.now(), loud: 0, lastVoice: 0, spoke: false, noise: c.noise || 0.006 };
    setState(mode === 'auto' ? 'listening' : 'hearing');
  } catch (_) { toast(t('micDenied')); setState('paused'); }
}

function discardRecording(c) {
  if (c.rec) { c.rec.recorder.stop(); c.rec = null; }
}

async function finishRecording(c) {
  const rec = c.rec;
  if (!rec) return;
  c.rec = null;
  c.busy = true;
  setState('thinking');
  const length = Date.now() - rec.at;
  const blob = await rec.recorder.stop();
  if (!alive(c)) return;
  let text = '';
  if (length > 400 && blob.size) {
    try { text = await transcribe(blob, c.abort.signal); }
    catch (_) { if (alive(c)) toast(t('netErr')); }
  }
  if (!alive(c)) return;
  if (text) return sendMessage(text, c);
  toast(t('notHeard'));
  c.busy = false;
  resumeListening(c);
}

function vadTick(c) {
  const rec = c.rec;
  if (!rec || !c.analyser) return;
  const buf = new Uint8Array(c.analyser.fftSize);
  c.analyser.getByteTimeDomainData(buf);
  let sum = 0;
  for (const v of buf) sum += ((v - 128) / 128) ** 2;
  const rms = Math.sqrt(sum / buf.length);
  const threshold = Math.max(VAD.minThreshold, rec.noise * 3);
  const loud = rms > threshold;
  $('micRing').style.opacity = loud ? Math.min(1, rms * 12) : 0;
  if (rec.mode !== 'auto') {
    if (Date.now() - rec.at > VAD.maxMs * 2) finishRecording(c);
    return;
  }
  const now = Date.now();
  if (loud) {
    rec.loud += 60;
    rec.lastVoice = now;
    if (!rec.spoke && rec.loud >= VAD.onsetMs) { rec.spoke = true; rec.at = Math.min(rec.at, now - 500); setState('hearing'); }
  } else {
    if (!rec.spoke) { rec.loud = 0; c.noise = rec.noise = rec.noise * 0.95 + rms * 0.05; }
  }
  if (rec.spoke && (now - rec.lastVoice > VAD.silenceMs || now - rec.at > VAD.maxMs)) finishRecording(c);
  else if (!rec.spoke && now - rec.at > VAD.idleMs) { discardRecording(c); startRecording(c, 'auto'); }
}

/* mic button: hold = push-to-talk, tap = send / pause / resume */
let press = null;
function micDown(e) {
  e.preventDefault();
  const c = call;
  if (!c) return;
  unlockAudio();
  haptic();
  if (!c.stream) return toast(t('micDenied'));
  if (c.state === 'thinking') return;
  try { $('micBtn').setPointerCapture(e.pointerId); } catch (_) {}
  const before = c.state;
  if (c.state === 'speaking') { c.speech++; stopSpeaking(); c.busy = false; }
  c.paused = false;
  let fresh = false;
  if (!c.rec) { startRecording(c, 'manual'); fresh = true; }
  press = { at: Date.now(), before, fresh };
}
function micUp() {
  const p = press, c = call;
  press = null;
  if (!p || !c || !c.rec) return;
  const held = Date.now() - p.at > 450;
  if (held) return finishRecording(c);
  if (p.fresh) {
    // tap while idle: hands-free goes back to auto listening; otherwise keep recording until the next tap
    if (c.handsfree && c.analyser) { c.rec.mode = 'auto'; setState('listening'); }
  } else if (c.rec.mode === 'manual' || c.rec.spoke) finishRecording(c);
  else { c.paused = true; discardRecording(c); setState('paused'); }
}

function teardownCall() {
  const c = call;
  if (!c) return null;
  call = null;
  clearInterval(c.tick); clearInterval(c.vad);
  c.abort.abort();
  stopSpeaking();
  discardRecording(c);
  if (c.micSource) c.micSource.disconnect();
  releaseStream(c.stream);
  try { tg.disableClosingConfirmation(); } catch (_) {}
  c.seconds = Math.round((Date.now() - c.start) / 1000);
  return c;
}

/* ---------- report ---------- */
let lastReport = null;
const todayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

function endCall() {
  const c = teardownCall();
  if (!c) return;
  if (c.turns) {
    data.days[todayKey()] = (data.days[todayKey()] || 0) + c.seconds;
    save();
  }
  lastReport = { call: c, result: null, loading: false };
  show('report');
  fetchReport(lastReport);
}

async function fetchReport(report) {
  const body = $('reportBody');
  const c = report.call;
  if (!c.turns) { body.replaceChildren(el('div', 'empty', t('noTurns'))); return; }
  report.loading = true;
  renderReport();
  const lines = c.history.map(h => (h.role === 'user' ? 'Student: ' : 'Coach: ') + h.content);
  const payload = { level: c.level, topic: c.topic, duration_min: Math.max(1, Math.round(c.seconds / 60)), transcript: lines.join('\n') };
  try {
    try { report.result = await api('/api/ai/report', { json: payload }); }
    catch (err) {
      if (err.status !== 422) throw err;
      report.result = await api('/api/ai/report', { json: { ...payload, transcript: c.history } });
    }
    data.xp += Math.max(0, Math.round(Number(report.result.xp) || 0));
    save();
  } catch (_) { report.result = null; }
  report.loading = false;
  if (lastReport === report) renderReport();
}

function textCard(title, ...nodes) {
  const card = el('div', 'card');
  card.append(el('span', 'label', title), ...nodes);
  return card;
}

function renderReport() {
  const body = $('reportBody');
  const report = lastReport;
  if (!report) return;
  if (!report.call.turns) return body.replaceChildren(el('div', 'empty', t('noTurns')));
  if (report.loading) {
    const wrap = el('div', 'center');
    wrap.append(el('div', 'spinner'), el('p', 'hint', t('making')));
    return body.replaceChildren(wrap);
  }
  const r = report.result;
  if (!r) {
    const retry = el('button', 'btn btn-ghost', t('retry'));
    retry.type = 'button';
    retry.onclick = () => fetchReport(report);
    return body.replaceChildren(el('div', 'empty', t('netErr')), retry);
  }
  const keys = ['overall', 'fluency', 'grammar', 'vocab', 'confidence'];
  const nums = keys.map(k => parseFloat(r[k])).filter(Number.isFinite);
  const max = nums.length && Math.max(...nums) <= 10 ? 10 : 100;
  const pct = v => Math.max(0, Math.min(100, (parseFloat(v) || 0) / max * 100));
  const val = v => Number.isFinite(parseFloat(v)) ? String(parseFloat(v)) : '–';

  const top = el('div', 'card');
  const ring = el('div', 'ring');
  ring.style.setProperty('--p', pct(r.overall));
  const inner = el('div');
  inner.append(el('b', '', val(r.overall)), el('span', '', t('overall') + ' / ' + max));
  ring.append(inner);
  top.append(ring, el('p', 'xp', '+' + Math.max(0, Math.round(Number(r.xp) || 0)) + ' XP'));

  const meters = el('div', 'card');
  keys.slice(1).forEach(k => {
    const m = el('div', 'meter'), head = el('div'), bar = el('progress');
    head.append(el('span', '', t(k)), el('b', '', val(r[k])));
    bar.max = 100; bar.value = pct(r[k]);
    m.append(head, bar);
    meters.append(m);
  });

  const out = [top, meters];
  const original = str(r.mistake_original), corrected = str(r.mistake_corrected);
  if (original && corrected) {
    const nodes = [el('p', 'bad', '❌ ' + original), el('p', 'good', '✅ ' + corrected)];
    if (str(r.mistake_rule)) nodes.push(el('p', 'note', str(r.mistake_rule)));
    if (str(r.mistake_bangla)) nodes.push(el('p', 'note', str(r.mistake_bangla)));
    const btn = el('button', 'btn btn-ghost', t('saveMistake'));
    btn.type = 'button';
    btn.style.margin = '12px 0 0';
    btn.onclick = () => addMistake({ original, corrected, rule: str(r.mistake_rule), bangla: str(r.mistake_bangla) });
    nodes.push(btn);
    out.push(textCard(t('mistake'), ...nodes));
  }
  if (str(r.best_line)) out.push(textCard(t('best'), el('p', 'big', str(r.best_line))));
  if (str(r.next_step)) out.push(textCard(t('next'), el('p', 'note', str(r.next_step))));
  body.replaceChildren(...out);
}

/* ---------- mistakes + progress ---------- */
function addMistake(m) {
  const key = (m.original + '|' + m.corrected).toLowerCase();
  let hash = 5381;
  for (const ch of key) hash = ((hash << 5) + hash + ch.codePointAt(0)) >>> 0;
  const id = 'm' + hash.toString(36);
  if (data.mistakes.some(x => x.id === id)) return toast(t('already'));
  data.deleted = data.deleted.filter(x => x !== id);
  data.mistakes.unshift({ id, ts: Date.now(), ...m });
  data.mistakes = data.mistakes.slice(0, 200);
  save();
  haptic();
  toast(t('saved'));
}

function streak() {
  const d = new Date();
  if (!data.days[todayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (data.days[todayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderStats() {
  $('statMin').textContent = Math.round((data.days[todayKey()] || 0) / 60);
  $('statStreak').textContent = streak();
  $('statXp').textContent = data.xp;
  $('statMistakes').textContent = data.mistakes.length;
}

function renderMistakes() {
  if (!data.mistakes.length) return $('mistakeList').replaceChildren(el('div', 'empty', t('empty')));
  $('mistakeList').replaceChildren(...data.mistakes.map(m => {
    const card = el('div', 'card');
    card.append(el('p', 'bad', '❌ ' + m.original), el('p', 'good', '✅ ' + m.corrected));
    if (m.rule) card.append(el('p', 'note', m.rule));
    if (m.bangla) card.append(el('p', 'note', m.bangla));
    const actions = el('div', 'item-actions');
    const icon = (name, label, fn) => {
      const b = el('button', 'icon-btn');
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.append(el('i', 'fa-solid ' + name));
      b.onclick = fn;
      return b;
    };
    actions.append(
      icon('fa-volume-high', t('hear'), () => { unlockAudio(); speak(m.corrected); }),
      icon('fa-trash', 'Delete', () => {
        data.mistakes = data.mistakes.filter(x => x.id !== m.id);
        data.deleted.push(m.id);
        save();
        renderMistakes();
      })
    );
    card.append(actions);
    return card;
  }));
}

/* ---------- grammar ---------- */
let grammar = null, gTab = 'correct', gRec = null, gBusy = false;

function gMicState(label, icon) {
  $('gMicLabel').textContent = t(label);
  $('gMic').querySelector('i').className = 'fa-solid ' + icon;
}
async function grammarMic() {
  if (gBusy) return;
  if (gRec) {
    const rec = gRec;
    gRec = null;
    clearTimeout(rec.limit);
    gBusy = true;
    $('gMic').disabled = true;
    gMicState('transcribing', 'fa-spinner fa-spin');
    const blob = await rec.recorder.stop();
    releaseStream(rec.stream);
    try {
      const text = await transcribe(blob);
      if (text) $('gInput').value = ($('gInput').value.trim() + ' ' + text).trim();
      else toast(t('notHeard'));
    } catch (_) { toast(t('netErr')); }
    gBusy = false;
    $('gMic').disabled = false;
    gMicState('speak', 'fa-microphone');
    return;
  }
  gBusy = true;
  stopSpeaking();
  try {
    const stream = await getMic();
    if (current !== 'grammar') releaseStream(stream);
    else {
      gRec = { stream, recorder: createRecorder(stream), limit: setTimeout(grammarMic, 45000) };
      gMicState('stop', 'fa-stop');
    }
  } catch (_) { toast(t('micDenied')); }
  gBusy = false;
}
function cancelGrammarMic() {
  if (!gRec) return;
  clearTimeout(gRec.limit);
  gRec.recorder.stop();
  releaseStream(gRec.stream);
  gRec = null;
  gMicState('speak', 'fa-microphone');
}

async function grammarFix() {
  const text = $('gInput').value.trim();
  if (!text) return toast(t('writeFirst'));
  $('gFix').disabled = true;
  $('gFix').querySelector('span').textContent = t('fixing');
  try {
    const res = await api('/api/ai/grammar', { json: { text, level: data.settings.level } });
    if (!str(res.correct)) throw new Error('empty');
    grammar = { text, res };
    gTab = 'correct';
    renderGrammar();
  } catch (_) { toast(t('netErr')); }
  $('gFix').disabled = false;
  $('gFix').querySelector('span').textContent = t('fixAi');
}
function renderGrammar() {
  $('gResult').hidden = !grammar;
  if (!grammar) return;
  const r = grammar.res;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === gTab));
  $('gOutput').textContent = str(r[gTab]) || str(r.correct);
  $('gDetails').replaceChildren(...[['rule', r.rule], ['bangla', r.bangla], ['map', r.map], ['pron', r.pronunciation]]
    .filter(([, v]) => str(v))
    .map(([k, v]) => {
      const p = el('p', 'note', str(v));
      p.style.whiteSpace = 'pre-line';
      return textCard(t(k), p);
    }));
}

/* ---------- language + settings ---------- */
function applyLanguage() {
  const lang = data.settings.uiLang;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
  $('uiLangLabel').textContent = lang === 'en' ? 'বাংলা' : 'English';
  gMicState('speak', 'fa-microphone');
  renderGrammar();
}
function renderCallLang() {
  $('callLangBtn').textContent = data.settings.lang === 'bn' ? 'বাংলা' : 'English';
  $('chat').classList.toggle('no-bn', data.settings.lang !== 'bn');
}

/* ---------- navigation + events ---------- */
function goSetup() {
  cancelGrammarMic();
  stopSpeaking();
  renderStats();
  show('setup');
}
function back() { current === 'call' ? endCall() : goSetup(); }

function init() {
  try {
    tg.ready(); tg.expand();
    tg.setHeaderColor('#0a0e1f'); tg.setBackgroundColor('#0a0e1f');
    if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    tg.BackButton.onClick(back);
  } catch (_) {}

  ['level', 'track', 'topic', 'lang'].forEach(id => {
    $(id).value = data.settings[id];
    $(id).onchange = () => { data.settings[id] = $(id).value; persist(); };
  });
  $('handsfree').checked = data.settings.handsfree;
  $('handsfree').onchange = () => { data.settings.handsfree = $('handsfree').checked; persist(); };

  $('uiLangBtn').onclick = () => { data.settings.uiLang = data.settings.uiLang === 'en' ? 'bn' : 'en'; persist(); applyLanguage(); };
  $('callLangBtn').onclick = () => {
    data.settings.lang = $('lang').value = data.settings.lang === 'bn' ? 'en' : 'bn';
    persist(); renderCallLang();
  };

  $('startBtn').onclick = startCall;
  $('endBtn').onclick = endCall;
  $('againBtn').onclick = () => { stopSpeaking(); startCall(); };
  $('reportBack').onclick = goSetup;
  $('openGrammar').onclick = () => show('grammar');
  $('openMistakes').onclick = () => { renderMistakes(); show('mistakes'); };
  document.querySelectorAll('[data-back]').forEach(b => { b.onclick = goSetup; });

  $('typeForm').onsubmit = e => {
    e.preventDefault();
    const c = call, text = $('textInput').value.trim();
    if (!c || !text) return;
    unlockAudio();
    if (c.state === 'thinking') return;
    if (c.state === 'speaking') c.speech++;
    $('textInput').value = '';
    $('textInput').blur();
    sendMessage(text, c);
  };
  // stop auto-listening while the user is typing
  $('textInput').onfocus = () => { const c = call; if (c && c.rec) { discardRecording(c); setState('paused'); } };
  $('textInput').onblur = () => setTimeout(() => { const c = call; if (c && !$('textInput').value && !c.busy) resumeListening(c); }, 200);

  const mic = $('micBtn');
  mic.addEventListener('pointerdown', micDown);
  mic.addEventListener('pointerup', micUp);
  mic.addEventListener('pointercancel', micUp);
  mic.addEventListener('contextmenu', e => e.preventDefault());

  $('gMic').onclick = () => { unlockAudio(); grammarMic(); };
  $('gFix').onclick = grammarFix;
  document.querySelectorAll('.tab').forEach(b => { b.onclick = () => { gTab = b.dataset.tab; renderGrammar(); }; });
  $('gHear').onclick = () => { unlockAudio(); if (grammar) speak($('gOutput').textContent); };
  $('gSave').onclick = () => {
    if (!grammar) return;
    const { text, res } = grammar;
    addMistake({ original: text, corrected: str(res.correct), rule: str(res.rule), bangla: str(res.bangla) });
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopSpeaking();
      cancelGrammarMic();
      if (call && call.rec) { discardRecording(call); setState('paused'); }
    } else if (call && !call.busy && !call.rec) resumeListening(call);
  });

  applyLanguage();
  renderStats();
  // wake the Render instance early
  fetch(API + '/', { mode: 'no-cors' }).catch(() => {});
  cloudLoad();
}

init();
})();
