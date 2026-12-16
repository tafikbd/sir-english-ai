(() => {
  "use strict";
  const API_BASE = "https://sir-english-ai.onrender.com";
  const STORAGE_KEY = "sirEnglishAI.phase1.v1";
  const $ = (id) => document.getElementById(id);
  const state = {
    level: "A1", track: "General", topic: "Daily life and routine", lang: "bn",
    handsFree: true, userId: "", xp: 0, streak: 0, lastPracticeDate: "",
    mistakes: [], callActive: false, paused: false, micMuted: false,
    mediaStream: null, recorder: null, chunks: [], audioContext: null,
    analyser: null, micSource: null, vadFrame: null, silenceSince: 0,
    isSpeaking: false, isTranscribing: false, isProcessing: false,
    callStartedAt: 0, timerInterval: null, transcript: [], lastGrammar: null,
    grammarTab: "correct", audioElement: null, audioSource: null, callGeneration: 0
  };

  function loadLocal() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      state.xp = Number(saved.xp || 0);
      state.streak = Number(saved.streak || 0);
      state.lastPracticeDate = saved.lastPracticeDate || "";
      state.mistakes = Array.isArray(saved.mistakes) ? saved.mistakes.slice(0, 100) : [];
      state.userId = saved.userId || "";
    } catch (_) {}
    const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
    if (tgUser?.id) state.userId = `tg_${tgUser.id}`;
    if (!state.userId) {
      state.userId = "web_" + (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`);
    }
    saveLocal();
    renderProgress();
  }
  function saveLocal() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      userId: state.userId, xp: state.xp, streak: state.streak,
      lastPracticeDate: state.lastPracticeDate, mistakes: state.mistakes
    }));
  }
  function renderProgress() {
    $("xpValue").textContent = state.xp;
    $("streakValue").textContent = state.streak;
    $("mistakeValue").textContent = state.mistakes.length;
    const list = $("mistakeList");
    if (!state.mistakes.length) {
      list.innerHTML = '<div class="empty-state">Your saved corrections will appear here after practice.</div>';
      return;
    }
    list.innerHTML = state.mistakes.slice(0, 8).map((m, i) =>
      `<article class="mistake-item"><b>${escapeHtml(m.corrected || m.original || "Saved correction")}</b><p>${escapeHtml(m.original || "")}${m.bangla ? " · " + escapeHtml(m.bangla) : ""}</p></article>`
    ).join("");
  }
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  }
  let toastTimer;
  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }
  async function api(path, options = {}) {
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(options.headers || {}) }
    });
    const type = response.headers.get("content-type") || "";
    const data = type.includes("application/json") ? await response.json() : await response.arrayBuffer();
    if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
    return data;
  }
  async function syncLoad() {
    try {
      const data = await api(`/api/user/load?user_id=${encodeURIComponent(state.userId)}`);
      if (data && typeof data === "object") {
        state.xp = Math.max(state.xp, Number(data.xp || 0));
        state.streak = Math.max(state.streak, Number(data.streak || 0));
        if (Array.isArray(data.mistakes)) state.mistakes = data.mistakes.slice(0, 100);
        saveLocal(); renderProgress();
      }
    } catch (e) { console.warn("Progress load skipped:", e.message); }
  }
  let syncTimer;
  function syncSave() {
    saveLocal();
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        await api("/api/user/save", { method: "POST", body: JSON.stringify({
          user_id: state.userId, xp: state.xp, streak: state.streak,
          lastPracticeDate: state.lastPracticeDate, mistakes: state.mistakes.slice(0, 100)
        }) });
      } catch (e) { console.warn("Progress sync failed:", e.message); }
    }, 350);
  }
  async function healthCheck() {
    try {
      await api("/api/health");
      $("connectionPill").classList.add("online");
      $("connectionPill").innerHTML = "<i></i> Backend online";
    } catch (_) {
      $("connectionPill").classList.remove("online");
      $("connectionPill").innerHTML = "<i></i> Offline / waking";
    }
  }
  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
    document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.nav === id || (id === "reportScreen" && n.dataset.nav === "homeScreen")));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function setCallStatus(status, hint = "") {
    $("callStatus").textContent = status; $("callHint").textContent = hint;
  }
  function addBubble(role, text, translation = "", fix = "") {
    const wrap = document.createElement("div");
    wrap.className = `chat-bubble ${role}`;
    wrap.textContent = text;
    if (role === "coach" && state.lang === "bn" && translation) {
      const t = document.createElement("span"); t.className = "bubble-translation"; t.textContent = translation; wrap.appendChild(t);
    }
    if (role === "coach" && fix) {
      const f = document.createElement("span"); f.className = "bubble-fix"; f.textContent = "Grammar tip: " + fix; wrap.appendChild(f);
    }
    $("chatMessages").appendChild(wrap);
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
  }
  function addTranscript(role, text) {
    state.transcript.push({ role, text: String(text || "").slice(0, 2000) });
    if (state.transcript.length > 40) state.transcript = state.transcript.slice(-40);
  }
  function updateTimer() {
    if (!state.callStartedAt) return;
    const sec = Math.floor((Date.now() - state.callStartedAt) / 1000);
    $("callTimer").textContent = `${String(Math.floor(sec/60)).padStart(2,"0")}:${String(sec%60).padStart(2,"0")}`;
  }

  async function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error("এই Browser-এ Web Audio API পাওয়া যাচ্ছে না।");
    if (!state.audioContext) state.audioContext = new AudioCtx();
    if (state.audioContext.state === "suspended") await state.audioContext.resume();
  }
  async function playTTS(text) {
    if (!text) return;
    await stopListeningCapture();
    state.isSpeaking = true;
    setCallStatus("Coach Maya is speaking…", "Please wait. Microphone is paused while the coach speaks.");
    try {
      await ensureAudioContext();
      const response = await fetch(API_BASE + "/api/tts", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: String(text).slice(0, 300) })
      });
      if (!response.ok) {
        let msg = "TTS request failed";
        try { msg = (await response.json()).error || msg; } catch (_) {}
        throw new Error(msg);
      }
      const bytes = await response.arrayBuffer();
      const audioBuffer = await state.audioContext.decodeAudioData(bytes.slice(0));
      await new Promise((resolve, reject) => {
        const source = state.audioContext.createBufferSource();
        source.buffer = audioBuffer; source.connect(state.audioContext.destination);
        state.audioSource = source;
        source.onended = () => { if (state.audioSource === source) state.audioSource = null; resolve(); };
        source.start(0);
        source.onerror = reject;
      });
    } finally {
      state.isSpeaking = false;
      if (state.callActive && !state.paused && state.handsFree && !state.micMuted) {
        await startListeningCapture();
      } else if (state.callActive) {
        setCallStatus(state.paused ? "Practice paused" : "Your turn", "Tap the microphone or type your answer.");
      }
    }
  }
  function stopPlayback() {
    try { state.audioSource?.stop(); } catch (_) {}
    state.audioSource = null;
    state.isSpeaking = false;
  }
  async function startCall() {
    state.level = document.querySelector("#levelChoices button.selected")?.dataset.level || "A1";
    state.track = $("trackSelect").value;
    state.topic = $("topicSelect").value;
    state.lang = $("explainSelect").value;
    state.handsFree = $("handsFreeToggle").checked;
    state.paused = false; state.micMuted = !state.handsFree; state.transcript = [];
    state.callActive = true; state.callStartedAt = Date.now(); state.callGeneration++;
    $("chatMessages").innerHTML = ""; $("callFeedback").classList.add("hidden");
    $("pauseButton").innerHTML = "<span>Ⅱ</span><small>Pause</small>";
    showScreen("callScreen");
    $("callSubtitle").textContent = `${state.track} · ${state.level} · ${state.topic}`;
    $("callTimer").textContent = "00:00";
    clearInterval(state.timerInterval); state.timerInterval = setInterval(updateTimer, 1000);
    setCallStatus("Starting your session…", "Preparing Coach Maya.");
    try {
      // A user gesture (Start Call) unlocks audio playback on mobile WebViews.
      await ensureAudioContext();
      if (state.handsFree) await requestMicrophone();
      setCallStatus("Coach Maya is getting ready…", "Your first question is on its way.");
      const data = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({
        message: "__START__", level: state.level, scenario: state.topic,
        track: `${state.track} — ${state.topic}`, lang: state.lang, history: []
      }) });
      if (!state.callActive) return;
      const reply = data.reply || "Hello! Let's practise English together. How are you today?";
      addBubble("coach", reply, data.reply_bn || "", data.fix || "");
      addTranscript("assistant", reply);
      if (data.reply_bn) addTranscript("assistant_bn", data.reply_bn);
      if (data.fix) addTranscript("fix", data.fix);
      await playTTS(reply);
    } catch (e) {
      setCallStatus("Could not start the session", e.message);
      toast(e.message);
      if (!state.mediaStream) toast("Microphone unavailable. You can still use text input.");
    }
  }
  async function requestMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone API unavailable. Open this app in HTTPS or a supported Telegram WebView.");
    if (state.mediaStream) return;
    state.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    await ensureAudioContext();
    state.micSource = state.audioContext.createMediaStreamSource(state.mediaStream);
    state.analyser = state.audioContext.createAnalyser();
    state.analyser.fftSize = 2048;
    state.micSource.connect(state.analyser);
    $("micButton").classList.add("active");
  }
  async function startListeningCapture(force = false) {
    if (!state.callActive || state.paused || state.micMuted || state.isSpeaking || state.isProcessing || (!state.handsFree && !force)) return;
    try {
      if (!state.mediaStream) await requestMicrophone();
      if (!window.MediaRecorder) throw new Error("MediaRecorder not supported. Please type your answer.");
      if (state.recorder && state.recorder.state !== "inactive") return;
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(t => MediaRecorder.isTypeSupported?.(t));
      state.chunks = [];
      state.recorder = mime ? new MediaRecorder(state.mediaStream, { mimeType: mime }) : new MediaRecorder(state.mediaStream);
      state.recorder.ondataavailable = e => { if (e.data?.size) state.chunks.push(e.data); };
      state.recorder.onstop = async () => {
        const blob = new Blob(state.chunks, { type: state.recorder?.mimeType || "audio/webm" });
        state.chunks = [];
        if (blob.size > 0 && blob.size < 20 * 1024 * 1024 && state.callActive && !state.paused) {
          await transcribeBlob(blob);
        }
      };
      state.recorder.start(250);
      setCallStatus("Listening to you…", "Speak naturally. Pause briefly when you finish.");
      monitorSilence();
    } catch (e) {
      setCallStatus("Microphone not available", "You can continue by typing your answer.");
      toast(e.message);
    }
  }
  function monitorSilence() {
    cancelAnimationFrame(state.vadFrame);
    if (!state.analyser || !state.recorder || state.recorder.state !== "recording") return;
    const data = new Uint8Array(state.analyser.fftSize);
    let speechSeen = false;
    const tick = () => {
      if (!state.callActive || state.paused || !state.recorder || state.recorder.state !== "recording") return;
      state.analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / data.length);
      if (rms > 0.025) { speechSeen = true; state.silenceSince = 0; }
      else if (speechSeen) {
        if (!state.silenceSince) state.silenceSince = Date.now();
        if (Date.now() - state.silenceSince > 1250) { stopListeningCapture(); return; }
      }
      state.vadFrame = requestAnimationFrame(tick);
    };
    state.vadFrame = requestAnimationFrame(tick);
  }
  async function stopListeningCapture() {
    cancelAnimationFrame(state.vadFrame); state.vadFrame = null;
    if (state.recorder && state.recorder.state === "recording") {
      try { state.recorder.stop(); } catch (_) {}
    }
  }
  async function transcribeBlob(blob) {
    if (state.isTranscribing || !state.callActive) return;
    state.isTranscribing = true; state.isProcessing = true;
    setCallStatus("Understanding your answer…", "Converting your voice into text.");
    try {
      const form = new FormData();
      const ext = blob.type.includes("mp4") ? "m4a" : "webm";
      form.append("file", blob, `answer.${ext}`);
      const data = await api("/api/ai/transcribe", { method: "POST", body: form });
      const text = (data.text || "").trim();
      state.isProcessing = false;
      if (text) await sendToCoach(text);
      else if (state.callActive) { setCallStatus("I didn't catch that", "Please try again or type your answer."); if (state.handsFree) await startListeningCapture(); }
    } catch (e) {
      state.isProcessing = false; setCallStatus("Voice transcription failed", "Try speaking again or use text input."); toast(e.message);
      if (state.callActive && state.handsFree && !state.paused) await startListeningCapture();
    } finally { state.isTranscribing = false; }
  }
  async function sendToCoach(text) {
    if (!text || !state.callActive || state.isProcessing) return;
    state.isProcessing = true;
    addBubble("user", text); addTranscript("user", text);
    setCallStatus("Coach Maya is thinking…", "Preparing a helpful response.");
    try {
      const history = state.transcript.filter(x => x.role === "user" || x.role === "assistant").slice(-12);
      const data = await api("/api/ai/chat", { method: "POST", body: JSON.stringify({
        message: text, level: state.level, scenario: state.topic,
        track: `${state.track} — ${state.topic}`, lang: state.lang,
        history: history.map(x => ({ role: x.role, text: x.text }))
      }) });
      if (!state.callActive) return;
      const reply = data.reply || "That's interesting. Could you tell me a little more?";
      addBubble("coach", reply, data.reply_bn || "", data.fix || "");
      addTranscript("assistant", reply);
      if (data.reply_bn) addTranscript("assistant_bn", data.reply_bn);
      if (data.fix) {
        addTranscript("fix", data.fix);
        $("callFeedback").innerHTML = `<b>Grammar tip</b><br>${escapeHtml(data.fix)}`;
        $("callFeedback").classList.remove("hidden");
        addMistake(text, data.fix, "");
      } else $("callFeedback").classList.add("hidden");
      state.isProcessing = false;
      await playTTS(reply);
    } catch (e) {
      state.isProcessing = false; setCallStatus("Message failed", "Check your connection and try again."); toast(e.message);
      if (state.handsFree && !state.paused) await startListeningCapture();
    }
  }
  function addMistake(original, corrected, bangla) {
    if (!original || !corrected) return;
    if (state.mistakes.some(m => m.original === original && m.corrected === corrected)) return;
    state.mistakes.unshift({ original, corrected, bangla: bangla || "", at: new Date().toISOString() });
    state.mistakes = state.mistakes.slice(0, 100); renderProgress(); syncSave();
  }
  async function sendTypedMessage() {
    const input = $("messageInput"); const text = input.value.trim();
    if (!text || state.isProcessing || !state.callActive) return;
    input.value = "";
    await stopListeningCapture();
    await sendToCoach(text);
  }
  async function togglePause() {
    if (!state.callActive) return;
    state.paused = !state.paused;
    if (state.paused) {
      await stopListeningCapture(); stopPlayback();
      $("pauseButton").innerHTML = "<span>▶</span><small>Resume</small>";
      setCallStatus("Practice paused", "Press Resume when you are ready.");
    } else {
      $("pauseButton").innerHTML = "<span>Ⅱ</span><small>Pause</small>";
      setCallStatus("Your turn", "Speak or type your answer.");
      if (state.handsFree && !state.micMuted) await startListeningCapture();
    }
  }
  async function toggleMic() {
    if (!state.callActive) return;
    const recording = state.recorder && state.recorder.state === "recording";
    if (recording || !state.micMuted) {
      state.micMuted = true;
      await stopListeningCapture();
      $("micButton").classList.remove("active");
      toast("Microphone muted");
    } else {
      state.micMuted = false;
      $("micButton").classList.add("active");
      toast("Microphone enabled");
      if (!state.paused && !state.isSpeaking) await startListeningCapture(true);
    }
  }
  async function endCall() {
    if (!state.callActive) return;
    state.callActive = false; state.callGeneration++;
    await stopListeningCapture(); stopPlayback();
    clearInterval(state.timerInterval); state.timerInterval = null;
    cancelAnimationFrame(state.vadFrame);
    if (state.mediaStream) { state.mediaStream.getTracks().forEach(t => t.stop()); state.mediaStream = null; }
    state.micSource?.disconnect(); state.micSource = null; state.analyser = null;
    $("micButton").classList.remove("active");
    setCallStatus("Session ended");
    const duration = Math.max(1, Math.round((Date.now() - state.callStartedAt) / 60000));
    showScreen("reportScreen");
    ["reportOverall","reportFluency","reportGrammar","reportVocab","reportConfidence","reportXp"].forEach(id => $(id).textContent = "…");
    try {
      const report = await api("/api/ai/report", { method: "POST", body: JSON.stringify({
        level: state.level, topic: state.topic, duration_min: duration,
        transcript: state.transcript.slice(-20)
      }) });
      displayReport(report);
      const earned = Math.max(0, Number(report.xp || 0));
      state.xp += earned;
      updateStreak();
      syncSave(); renderProgress();
    } catch (e) {
      toast("Report could not be loaded: " + e.message);
      displayReport({ overall:"—",fluency:"—",grammar:"—",vocab:"—",confidence:"—",xp:0,next_step:"Please try again when the connection is available." });
    }
  }
  function updateStreak() {
    const today = new Date().toISOString().slice(0,10);
    if (state.lastPracticeDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0,10);
      state.streak = state.lastPracticeDate === yesterday ? state.streak + 1 : 1;
      state.lastPracticeDate = today;
    }
  }
  function displayReport(r) {
    $("reportOverall").textContent = score(r.overall);
    $("reportFluency").textContent = score(r.fluency);
    $("reportGrammar").textContent = score(r.grammar);
    $("reportVocab").textContent = score(r.vocab);
    $("reportConfidence").textContent = score(r.confidence);
    $("reportXp").textContent = `+${Number(r.xp || 0)} XP`;
    $("reportMistakeOriginal").textContent = r.mistake_original || "No specific mistake recorded.";
    $("reportMistakeCorrected").textContent = r.mistake_corrected || "";
    $("reportMistakeRule").textContent = r.mistake_rule || "";
    $("reportMistakeBangla").textContent = r.mistake_bangla || "";
    $("reportBestLine").textContent = r.best_line || "Keep practising to build your best line.";
    $("reportNextStep").textContent = r.next_step || "Continue practising regularly.";
    if (r.mistake_original && r.mistake_corrected) addMistake(r.mistake_original, r.mistake_corrected, r.mistake_bangla || "");
  }
  function score(v) { return v === undefined || v === null || v === "" ? "—" : `${v}${typeof v === "number" ? "%" : ""}`; }

  async function grammarCheck() {
    const text = $("grammarInput").value.trim();
    if (!text) { $("grammarError").textContent = "Please write or dictate a sentence first."; $("grammarError").classList.remove("hidden"); return; }
    $("grammarError").classList.add("hidden"); $("grammarSubmit").disabled = true; $("grammarSubmit").textContent = "Checking…";
    try {
      const data = await api("/api/ai/grammar", { method: "POST", body: JSON.stringify({ text, level: state.level || "B1" }) });
      state.lastGrammar = { ...data, original: text };
      state.grammarTab = "correct";
      renderGrammar();
      $("grammarResult").classList.remove("hidden");
    } catch (e) {
      $("grammarError").textContent = e.message; $("grammarError").classList.remove("hidden");
    } finally { $("grammarSubmit").disabled = false; $("grammarSubmit").textContent = "Check grammar ↗"; }
  }
  function renderGrammar() {
    if (!state.lastGrammar) return;
    document.querySelectorAll(".result-tabs button").forEach(b => b.classList.toggle("active", b.dataset.result === state.grammarTab));
    $("grammarOutput").textContent = state.lastGrammar[state.grammarTab] || state.lastGrammar.correct || "";
    $("grammarRule").textContent = state.lastGrammar.rule || "";
    $("grammarBangla").textContent = state.lang === "en" ? "" : (state.lastGrammar.bangla || "");
    $("grammarMap").textContent = state.lastGrammar.map || "";
    $("grammarPronunciation").textContent = state.lastGrammar.pronunciation || "";
  }
  async function grammarMic() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast("Voice recording is not supported here."); return; }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = async () => {
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          const form = new FormData(); form.append("file", blob, "grammar-voice.webm");
          const data = await api("/api/ai/transcribe", { method: "POST", body: form });
          if (data.text) $("grammarInput").value = ($("grammarInput").value + " " + data.text).trim();
          else toast("No speech detected.");
        } catch (e) { toast(e.message); }
        finally { stream.getTracks().forEach(t => t.stop()); }
      };
      recorder.start();
      toast("Listening… tap Speak again to finish.");
      $("grammarMic").textContent = "■ Stop recording";
      $("grammarMic").onclick = () => { if (recorder.state !== "inactive") recorder.stop(); $("grammarMic").textContent = "🎙 Speak"; $("grammarMic").onclick = grammarMic; };
      setTimeout(() => { if (recorder.state !== "inactive") { recorder.stop(); $("grammarMic").textContent = "🎙 Speak"; $("grammarMic").onclick = grammarMic; } }, 15000);
    } catch (e) { stream?.getTracks().forEach(t => t.stop()); toast(e.message); }
  }
  async function hearGrammar() {
    const text = state.lastGrammar?.[state.grammarTab] || "";
    if (!text) return;
    try {
      await ensureAudioContext();
      const res = await fetch(API_BASE + "/api/tts", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({text:text.slice(0,300)}) });
      if (!res.ok) throw new Error("Audio request failed");
      const buffer = await state.audioContext.decodeAudioData(await res.arrayBuffer());
      const source = state.audioContext.createBufferSource(); source.buffer = buffer; source.connect(state.audioContext.destination); source.start();
    } catch (e) { toast(e.message); }
  }
  function bindEvents() {
    $("heroStart").onclick = () => showScreen("setupScreen");
    $("quickCall").onclick = () => showScreen("setupScreen");
    $("quickGrammar").onclick = () => showScreen("grammarScreen");
    document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => showScreen(b.dataset.go));
    document.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => showScreen(b.dataset.nav));
    document.querySelectorAll("#levelChoices button").forEach(b => b.onclick = () => {
      document.querySelectorAll("#levelChoices button").forEach(x => x.classList.remove("selected")); b.classList.add("selected");
    });
    $("startCallButton").onclick = startCall;
    $("sendMessage").onclick = sendTypedMessage;
    $("messageInput").addEventListener("keydown", e => { if (e.key === "Enter") sendTypedMessage(); });
    $("pauseButton").onclick = togglePause;
    $("micButton").onclick = toggleMic;
    $("endCallButton").onclick = endCall;
    $("callBack").onclick = () => { toast("End the call to return to setup."); };
    $("reportHome").onclick = $("reportDone").onclick = () => showScreen("homeScreen");
    $("grammarSubmit").onclick = grammarCheck;
    $("grammarMic").onclick = grammarMic;
    $("grammarHear").onclick = hearGrammar;
    document.querySelectorAll(".result-tabs button").forEach(b => b.onclick = () => { state.grammarTab = b.dataset.result; renderGrammar(); });
    $("saveGrammarMistake").onclick = () => {
      if (!state.lastGrammar) return;
      addMistake(state.lastGrammar.original, state.lastGrammar.correct || "", state.lastGrammar.bangla || "");
      toast("Correction saved to your revision list.");
    };
    $("clearMistakes").onclick = () => { state.mistakes = []; syncSave(); renderProgress(); };
    $("handsFreeToggle").onchange = e => { state.handsFree = e.target.checked; };
  }
  function initTelegram() {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;
    try { tg.ready(); tg.expand(); tg.setHeaderColor("#090d1b"); tg.setBackgroundColor("#090d1b"); } catch (_) {}
  }
  async function init() {
    initTelegram(); loadLocal(); bindEvents(); healthCheck(); syncLoad();
    setInterval(healthCheck, 60000);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.callActive && state.handsFree) stopListeningCapture();
  });
  window.addEventListener("beforeunload", () => {
    try { stopPlayback(); state.mediaStream?.getTracks().forEach(t => t.stop()); } catch (_) {}
  });
  init();
})();