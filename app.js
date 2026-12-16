const API="https://sir-english-ai.onrender.com";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const TG=window.Telegram&&Telegram.WebApp;if(TG){TG.ready();TG.expand()}
const T={tag:["Your Personal AI English Academy","আপনার ব্যক্তিগত AI ইংরেজি একাডেমি"],learn:["Learn English, The Smart Way","আপনার ব্যক্তিগত AI শিক্ষক"],learnbn:["with Coach Maya","কোচ মায়ার সাথে"],
f1:["Personalized Learning • আপনার লেভেল অনুযায়ী","Personalized Learning • আপনার লেভেল অনুযায়ী"],f2:["Speaking Practice • AI এর সাথে কথা বলো","Speaking Practice • AI এর সাথে কথা বলো"],f3:["Track Your Progress • প্রতিদিন উন্নতি দেখো","Track Your Progress • প্রতিদিন উন্নতি দেখো"],
start:["Get Started • শুরু করুন","শুরু করুন • Get Started"],pers:["Let's personalize your learning • আপনার জন্য সেরা প্ল্যান","আপনার জন্য সেরা প্ল্যান • Personalize"],name:["Your name • আপনার নাম","আপনার নাম • Your name"],
goal:["What's your goal? • আপনার লক্ষ্য কী?","আপনার লক্ষ্য কী? • Goal"],daily:["Daily time • প্রতিদিন কত সময়?","প্রতিদিন কত সময়? • Daily time"],ulang:["Preferred language • পছন্দের ভাষা","পছন্দের ভাষা • Language"],cont:["Continue • এগিয়ে যান","এগিয়ে যান • Continue"],
place:["Placement Test • লেভেল টেস্ট","লেভেল টেস্ট • Placement Test"],placeNote:["10 questions. Practice estimate only, not an official score. • এটি অনুমান মাত্র","১০টি প্রশ্ন। এটি অনুমান মাত্র, অফিসিয়াল স্কোর নয়"],skip:["Skip • এড়িয়ে যান","এড়িয়ে যান • Skip"],
cefr:["CEFR Level","CEFR লেভেল"],talk:["Talk to Maya • মায়ার সাথে কথা বলুন","মায়ার সাথে কথা বলুন • Talk to Maya"],plan:["Today's Plan • আজকের প্ল্যান","আজকের প্ল্যান • Today's Plan"],quick:["Quick Actions • দ্রুত অ্যাকশন","দ্রুত অ্যাকশন • Quick Actions"],
turnNote:["Turn-based Voice • Not a live call. You speak, then Maya replies.","টার্ন-ভিত্তিক ভয়েস • সত্যিকারের লাইভ কল নয়। আপনি বলুন, তারপর মায়া উত্তর দেবে।"],
echo:["AI কথা বলার সময় mic বন্ধ থাকবে, যাতে নিজের voice রেকর্ড না হয়","AI কথা বলার সময় mic বন্ধ থাকবে, যাতে নিজের voice রেকর্ড না হয়"],hold:["Hold to Talk • ধরে রেখে বলুন","ধরে রেখে বলুন • Hold to Talk"],
callOn:["📞 Call mode","📞 কল মোড"],callOff:["📞 End call","📞 কল শেষ"],hands:["Hands-free","হ্যান্ডস-ফ্রি"],mute:["Mute","মিউট"],stop:["Stop","থামান"],hint:["Hint","ইঙ্গিত"],clear:["Clear Chat","চ্যাট মুছুন"],report:["Speaking Report","স্পিকিং রিপোর্ট"],
check:["Check grammar • ব্যাকরণ দেখুন","ব্যাকরণ দেখুন • Check grammar"],mastery:["Mastery","মাস্টারি"],listen:["🔊 Listen","🔊 শুনুন"],flip:["Tap to flip","উল্টান"],addWord:["Add personal word • নিজের শব্দ","নিজের শব্দ যোগ করুন"],add:["Add • যোগ করুন","যোগ করুন • Add"],
chooseRole:["Choose Roleplay • রোলপ্লে বাছুন","রোলপ্লে বাছুন • Choose Roleplay"],restart:["Restart","আবার"],pause:["Pause","বিরতি"],tapStart:["🎙 Tap to Start","🎙 শুরু করুন"],tapStop:["⏹ Tap to Stop","⏹ থামান"],finish:["Finish & Get Report","শেষ করে রিপোর্ট নিন"],
soon:["Academy, Exams, Learning Lab and File Help are not built yet.","অ্যাকাডেমি, পরীক্ষা, লার্নিং ল্যাব ও ফাইল হেল্প এখনো তৈরি হয়নি।"],micErr:["Microphone permission denied or unsupported. Use text instead.","মাইক্রোফোনের অনুমতি নেই বা সমর্থিত নয়। টাইপ করুন।"],
listening:["Listening...","শুনছি..."],thinking:["Maya is thinking...","মায়া ভাবছে..."],speaking:["Maya is speaking (mic off)","মায়া বলছে (mic বন্ধ)"],idle:["Ready","প্রস্তুত"],netErr:["Server error. Try again.","সার্ভার সমস্যা। আবার চেষ্টা করুন।"],
home:["Home","হোম"],coach:["Coach","কোচ"],grammar:["Grammar","গ্রামার"],vocab:["Vocab","ভোকাব"],role:["Roleplay","রোলপ্লে"],pitch:["Pitch","পিচ"],academy:["Academy","একাডেমি"],prog:["Progress","প্রগ্রেস"],
saveM:["Save Mistake • সেভ করুন","সেভ করুন • Save Mistake"],saved:["Saved","সেভ হয়েছে"],why:["Why is it wrong?","কেন ভুল?"]};
const S=JSON.parse(localStorage.getItem("se")||"null")||{lang:"bn",name:"",goal:"",mins:10,ulang:"bn",done:false,cefr:"A1",vocab:[],mistakes:[],hist:[],persona:"friendly"};
const save=()=>localStorage.setItem("se",JSON.stringify(S));
const t=k=>(T[k]||[k,k])[S.lang==="bn"?1:0];
function i18n(){$$("[data-i]").forEach(e=>e.textContent=t(e.dataset.i));$("#langBtn").textContent=S.lang.toUpperCase();buildNav();renderStatic();
 $("#pSt").textContent=pit.on?"RECORDING":"/ 01:00";$("#callBtn").textContent=t(V.call?"callOff":"callOn");$("#pMic").textContent=t(pit.on?"tapStop":"tapStart")}
function toast(m){const e=$("#toast");e.textContent=m;e.style.display="block";setTimeout(()=>e.style.display="none",3500)}
// ---- API ----
let SESSION=localStorage.getItem("ses")||"";
async function hdr(){const h={};if(TG&&TG.initData)h["X-Init-Data"]=TG.initData;else{if(!SESSION){const r=await fetch(API+"/api/session",{method:"POST"});SESSION=(await r.json()).session;localStorage.setItem("ses",SESSION)}h["X-Session"]=SESSION}return h}
async function api(p,body,raw){try{const h=await hdr();let o={headers:h};if(body instanceof FormData){o.method="POST";o.body=body}else if(body){o.method="POST";h["Content-Type"]="application/json";o.body=JSON.stringify(body)}
 const r=await fetch(API+p,o);if(!r.ok){let m="";try{m=(await r.text()).slice(0,120)}catch(_){}throw new Error(r.status+" "+m)}return raw?r:await r.json()}catch(e){toast(t("netErr")+" ("+p+") "+e.message);throw e}}
// ---- router ----
const NAV=[["home","🏠","home"],["coach","🎙️","coach"],["studio","🎛️","studio"],["grammar","✍️","grammar"],["vocab","📚","vocab"],["role","🎭","role"],["pitch","⏱","pitch"],["listen","🎧","listen"],["write","📝","write"],["academy","🎓","academy"],["exam","📋","exam"],["lab","🧪","lab"],["tools","🧰","tools"],["prog","📊","prog"]];
const SCR={home:"s-home",studio:"s-studio",tools:"s-tools",coach:"s-coach",grammar:"s-grammar",vocab:"s-vocab",role:"s-role",pitch:"s-pitch",listen:"s-listen",write:"s-write",academy:"s-academy",exam:"s-exam",lab:"s-lab",prog:"s-prog"};
let cur="home";
function go(n){if(!S.done&&!["onb","pers","place"].includes(n))return;if(V.call&&n!=="coach")endCall();cur=n;$$(".scr").forEach(s=>s.classList.remove("on"));
 const id=SCR[n]||"s-"+n;$("#"+id).classList.add("on");$("#nav").style.display=S.done?"flex":"none";$$("#nav button").forEach(b=>b.classList.toggle("on",b.dataset.n===n));
 if(n==="home")renderHome();if(n==="vocab")showCard();if(n==="role")renderRole();if(n==="prog")renderProg();if(n==="academy")renderAcademy();if(n==="exam")renderExam();if(n==="lab")renderLab();if(n==="studio")renderStudio();if(n==="tools")renderTools();window.scrollTo(0,0)}
function buildNav(){$("#nav").innerHTML=NAV.map(([n,i,k])=>`<button data-n="${n}" class="${n===cur?"on":""}"><span>${i}</span>${t(k)}</button>`).join("");$$("#nav button").forEach(b=>b.onclick=()=>go(b.dataset.n))}
let U={xp:0,minutes:0,streak:0,rank:"-",cefr:S.cefr};
async function sync(){try{const u=await api("/api/user/load");U=u;S.cefr=u.cefr||S.cefr;if(u.data&&u.data.vocab&&!S.vocab.length){Object.assign(S,u.data)}save();await api("/api/user/save",{name:S.name,data:{lang:S.lang,goal:S.goal,mins:S.mins,ulang:S.ulang,vocab:S.vocab,mistakes:S.mistakes,hist:S.hist,done:S.done,persona:S.persona,lessons:S.lessons,exams:S.exams,mem:S.mem,memOn:S.memOn,mode:S.mode,roadmap:S.roadmap,notes:S.notes}});renderHome()}catch(e){}}
// ---- onboarding ----
const GOALS=[["Job & Career","চাকরি ও ক্যারিয়ার"],["Speaking Fluently","সাবলীলভাবে কথা বলা"],["Exam Preparation","পরীক্ষার প্রস্তুতি"],["Daily Conversation","দৈনন্দিন কথোপকথন"]];
function chips(el,items,key,fmt){$(el).innerHTML=items.map(i=>`<span class="chip ${S[key]==i[0]?"sel":""}" data-v="${i[0]}">${fmt(i)}</span>`).join("");$$(el+" .chip").forEach(c=>c.onclick=()=>{S[key]=isNaN(c.dataset.v)?c.dataset.v:+c.dataset.v;save();chips(el,items,key,fmt)})}
function renderStatic(){chips("#goals",GOALS,"goal",g=>g[0]+" • "+g[1]);chips("#mins",[5,10,15,30].map(x=>[x]),"mins",x=>x[0]+" min");chips("#langs",[["bn","বাংলা"],["en","English"]],"ulang",x=>x[1]);
 $$("#chips").forEach(()=>{});$("#chips").innerHTML=SC.map(([k,l])=>`<span class="chip ${k===scen?"sel":""}" data-k="${k}">${l}</span>`).join("")+PERS.map(([k,l])=>`<span class="chip ${k===S.persona?"sel":""}" data-p="${k}">${l}</span>`).join("");
 $$("#chips [data-k]").forEach(c=>c.onclick=()=>{scen=c.dataset.k;renderStatic()});$$("#chips [data-p]").forEach(c=>c.onclick=()=>{S.persona=c.dataset.p;save();renderStatic()})}
const SC=[["daily","Daily Talk"],["school","At School"],["travel","Travel"],["interview","Interview"]],PERS=[["friendly","Friendly"],["strict","Strict"],["partner","Partner"],["interviewer","Interviewer"]];let scen="daily";
$("#startBtn").onclick=()=>go("pers");
$("#contBtn").onclick=()=>{S.name=$("#inName").value.trim()||S.name;if(!S.name)return toast("Name?");if(!S.goal)return toast("Goal?");S.lang=S.ulang;save();i18n();go("place");loadQuiz()};
let QS=[],QA=[];
async function loadQuiz(){try{QS=await api("/api/quiz/questions");QA=[];showQ()}catch(e){}}
function showQ(){const i=QA.length;if(i>=QS.length)return finishQ();$("#qBar").style.width=i*10+"%";const q=QS[i];$("#qBox").innerHTML=`<b>${i+1}/10 ${q.q}</b><br><br>`+q.o.map((o,k)=>`<div class="chip" data-k="${k}" style="display:block">${o}</div>`).join("");$$("#qBox .chip").forEach(c=>c.onclick=()=>{QA.push(+c.dataset.k);showQ()})}
async function finishQ(){try{const r=await api("/api/quiz/score",{answers:QA});S.cefr=r.cefr;toast(`${r.score}/${r.total} → ${r.cefr} (estimate)`)}catch(e){}S.done=true;save();go("home");sync()}
$("#skipPlace").onclick=()=>{S.done=true;save();go("home");sync()};
// ---- home ----
const PLAN=[["Speaking Practice","কথা বলার অনুশীলন","coach",10],["Photo / PDF Analysis","ছবি ও PDF বিশ্লেষণ","studio",5],["Learn New Words","নতুন শব্দ শিখো","vocab",8],["Grammar Fix","গ্রামার","grammar",7],["Listening (Maya reads aloud)","শোনার অনুশীলন","coach",5]];
const QUICK=[["🎙","Speaking","coach"],["📚","Vocabulary","vocab"],["✍️","Grammar","grammar"],["🎧","Listening","listen"],["📝","Writing","write"],["🔊","Pronunciation","pitch"],["📖","Reading","listen"],["🎛️","Studio","studio"],["🗣","Shadowing","tools"],["📒","Notebook","tools"],["🖼","Picture","studio"],["📄","PDF","studio"],["🧪","Test","place"]];
function today(){return new Date().toISOString().slice(0,10)}
function renderHome(){const m=S.hist.filter(h=>h.d===today()).reduce((a,h)=>a+h.m,0),p=Math.min(100,Math.round(m/S.mins*100));
 $("#hCefr").textContent=S.cefr;$("#hRing").style.setProperty("--p",p+"%");$("#hPct").textContent=p+"%";$("#hGoalTx").textContent=(S.lang==="bn"?"আজকের লক্ষ্য ":"Daily Goal ")+m+" / "+S.mins+" min";
 dailyWord();$("#hStreak").textContent=U.streak||0;$("#hXp").textContent=U.xp||0;$("#hMin").textContent=U.minutes||0;$("#hHi").textContent=`Hi ${S.name}! Let's continue. ${S.lang==="bn"?"আজ আমরা নতুন কিছু শিখবো!":""}`;
 $("#plan").innerHTML=PLAN.map((x,i)=>`<div class="card row" data-g="${x[2]}"><div><b>${x[0]}</b><br><span class="mu">${x[1]}</span></div><span>${x[3]} min ›</span></div>`).join("");$$("#plan [data-g]").forEach(c=>c.onclick=()=>go(c.dataset.g));
 $("#quick").innerHTML=QUICK.map(q=>`<span class="chip" data-g="${q[2]}" data-t="${q[1]}"><b>${q[0]}</b>${q[1]}</span>`).join("");$$("#quick [data-g]").forEach(c=>c.onclick=()=>c.dataset.g==="place"?(go("place"),loadQuiz()):(stTab=c.dataset.t==="Picture"?"pic":c.dataset.t==="PDF"?"pdf":stTab,tlTab=c.dataset.t==="Shadowing"?"shadow":c.dataset.t==="Notebook"?"book":tlTab,go(c.dataset.g)))}
$("#talkMaya").onclick=()=>go("coach");
function logMin(m){S.hist.push({d:today(),m});if(S.hist.length>200)S.hist.shift();save()}
// ---- Voice / chat ----
const V={stream:null,rec:null,chunks:[],busy:false,call:false,hands:false,muted:false,barge:false,stopFlag:false,speed:1,audio:null,ctx:null,raf:0,t0:Date.now()};
let msgs=[],lines=[];
const wv=el=>{$(el).innerHTML="<i></i>".repeat(28)};wv("#wave");wv("#pWave");
function setStatus(k){$("#status").textContent="● "+t(k)}
function note(r){[["✏️",r.fix],["💡",r.bn]].forEach(([i,x])=>{if(x){const d=document.createElement("div");d.className="bub ai";d.style.cssText="font-size:13px;opacity:.9;border-style:dashed";d.textContent=i+" "+x;$("#chatbox").appendChild(d)}});if(r.fix){S.mistakes.push({o:r.fix,c:"",bn:r.bn||""});save()}$("#chatbox").scrollTop=1e9}
function bubble(role,text){const d=document.createElement("div");d.className="bub "+(role==="user"?"me":"ai");d.textContent=text;$("#chatbox").appendChild(d);$("#chatbox").scrollTop=1e9}
function mime(){return["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||""}
async function getMic(){if(V.stream&&V.stream.active)return V.stream;V.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});return V.stream}
function stopMicTracks(){if(V.stream){V.stream.getTracks().forEach(x=>x.stop());V.stream=null}cancelAnimationFrame(V.raf)}
function animate(an,el){const d=new Uint8Array(an.frequency_bin||an.frequencyBinCount);const bars=$$(el+" i");(function f(){an.getByteFrequencyData(d);bars.forEach((b,i)=>b.style.height=6+d[i*2]/5+"px");V.raf=requestAnimationFrame(f)})()}
async function record(o){ // o:{auto,wave,onStop}
 if(V.busy||V.muted)return null;let st;try{st=await getMic()}catch(e){toast(t("micErr"));return null}
 const m=mime();let rec;try{rec=new MediaRecorder(st,m?{mimeType:m}:{})}catch(e){toast(t("micErr"));return null}
 V.rec=rec;V.chunks=[];rec.ondataavailable=e=>e.data.size&&V.chunks.push(e.data);
 const ctx=V.ctx||(V.ctx=new(window.AudioContext||window.webkitAudioContext)());if(ctx.state==="suspended")ctx.resume();
 const an=ctx.createAnalyser();an.fftSize=256;const src=ctx.createMediaStreamSource(st);src.connect(an);animate(an,o.wave||"#wave");
 let spoke=false,last=Date.now(),start=Date.now();const buf=new Uint8Array(an.fftSize);
 const vad=setInterval(()=>{if(!o.auto)return;an.getByteTimeDomainData(buf);let s=0;for(const v of buf)s+=(v-128)**2;const rms=Math.sqrt(s/buf.length);
  if(rms>6){spoke=true;last=Date.now()}if(spoke&&Date.now()-last>1900)rec.state==="recording"&&rec.stop();if(!spoke&&Date.now()-start>12000)rec.state==="recording"&&rec.stop()},150);
 const done=new Promise(res=>{rec.onstop=()=>{clearInterval(vad);src.disconnect();cancelAnimationFrame(V.raf);res({blob:new Blob(V.chunks,{type:rec.mimeType||m||"audio/webm"}),spoke:o.auto?spoke:true})}});
 rec.start();setStatus("listening");return{rec,done}}
async function transcribe(blob){const ext=blob.type.includes("mp4")?"m4a":blob.type.includes("ogg")?"ogg":"webm";const f=new FormData();f.append("file",blob,"a."+ext);return(await api("/api/ai/transcribe",f)).text}
async function turn(text){bubble("user",text);msgs.push({role:"user",content:text});lines.push(text);setStatus("thinking");
 try{const r=await api("/api/ai/chat",{messages:msgs,persona:S.persona,scenario:scen,level:S.cefr,memory:S.memOn?S.mem:[]});msgs.push({role:"assistant",content:r.reply});bubble("assistant",r.reply);note(r);logMin(1);await speak(r.reply)}catch(e){setStatus("idle");setTimeout(after,1500)}}
function watchBarge(){let stop=false,iv;getMic().then(st=>{if(stop)return;const ctx=V.ctx||(V.ctx=new(window.AudioContext||window.webkitAudioContext)());const an=ctx.createAnalyser();an.fftSize=256;ctx.createMediaStreamSource(st).connect(an);const b=new Uint8Array(256);let n=0;
 iv=setInterval(()=>{an.getByteTimeDomainData(b);let s=0;for(const v of b)s+=(v-128)**2;n=Math.sqrt(s/256)>22?n+1:0;if(n>=3){V.stopFlag=true;if(V.audio){V.audio.pause();V.audio.dispatchEvent(new Event("ended"))}clearInterval(iv)}},100)}).catch(()=>{});return()=>{stop=true;clearInterval(iv)}}
async function speak(text){if(V.muted){setStatus("idle");return after()}V.busy=true;V.stopFlag=false;const bg=V.barge&&V.call?watchBarge():null;if(!bg)stopMicTracks();setStatus("speaking");
 const parts=(text.match(/[^.!?।]+[.!?।]*/g)||[text]).map(s=>s.trim()).filter(Boolean).slice(0,6);
 const urls=parts.map(p=>api("/api/tts",{text:p,rate:1},true).then(r=>r.blob()).then(b=>URL.createObjectURL(b)).catch(()=>null));
 for(const u of urls){const url=await u;if(!url||V.stopFlag)continue;const a=V.audio=new Audio(url);a.playbackRate=V.speed;await new Promise(res=>{a.onended=res;a.onerror=res;a.play().catch(res)});URL.revokeObjectURL(url)}
 if(bg)bg();V.busy=false;setStatus("idle");after()}
function after(){if(V.call&&cur==="coach")listenLoop()}
let fails=0;
async function listenLoop(){if(!V.call||V.busy)return;const r=await record({auto:true,wave:"#wave"});if(!r){endCall();return}const x=await r.done;if(!V.call)return;if(!x.spoke||x.blob.size<1500)return listenLoop();
 setStatus("thinking");try{const tx=await transcribe(x.blob);fails=0;if(!tx)return listenLoop();await turn(tx)}catch(e){if(++fails>=3){endCall();return}setTimeout(listenLoop,1500)}}
function endCall(){V.call=false;V.rec&&V.rec.state==="recording"&&V.rec.stop();V.audio&&V.audio.pause();V.busy=false;stopMicTracks();setStatus("idle");$("#callBtn").textContent=t("callOn")}
$("#callBtn").onclick=async()=>{if(V.call)return endCall();V.call=true;$("#callBtn").textContent=t("callOff");const g=msgs.length?"":"Hello! I'm Maya, your English coach. How was your day today?";
 if(g){msgs.push({role:"assistant",content:g});bubble("assistant",g);await speak(g)}else listenLoop()};
$("#handsBtn").onclick=e=>{V.hands=!V.hands;e.target.style.borderColor=V.hands?"#22D3EE":""};
$("#muteBtn").onclick=e=>{V.muted=!V.muted;e.target.style.borderColor=V.muted?"#f87171":"";if(V.muted&&V.audio)V.audio.pause()};
$("#stopBtn").onclick=()=>{endCall();V.rec&&V.rec.state==="recording"&&V.rec.stop()};
$$("[data-sp]").forEach(b=>b.onclick=()=>{V.speed=+b.dataset.sp;$$("[data-sp]").forEach(x=>x.classList.toggle("sel",x===b));if(V.audio)V.audio.playbackRate=V.speed});
// push-to-talk
let ptt=null;
async function pttStart(e){e.preventDefault();if(V.busy||V.call)return;$("#mic").classList.add("rec");ptt=await record({auto:V.hands,wave:"#wave"})}
async function pttEnd(e){e.preventDefault();$("#mic").classList.remove("rec");if(!ptt)return;const p=ptt;ptt=null;if(p.rec.state==="recording")p.rec.stop();const x=await p.done;
 try{const tx=await transcribe(x.blob);if(!tx)return toast("…");await turn(tx)}catch(er){}}
const mic=$("#mic");["touchstart","mousedown"].forEach(ev=>mic.addEventListener(ev,pttStart));["touchend","mouseup","touchcancel"].forEach(ev=>mic.addEventListener(ev,pttEnd));
const sendTxt=async()=>{const v=$("#msgIn").value.trim();if(!v||V.busy)return;$("#msgIn").value="";await turn(v)};
$("#sendBtn").onclick=sendTxt;$("#msgIn").onkeydown=e=>e.key==="Enter"&&sendTxt();
$("#hintBtn").onclick=()=>{$("#msgIn").value="";toast(S.lang==="bn"?"চেষ্টা করুন: I went to ... and ... because ...":"Try: I went to ... and ... because ...")};
$("#clearBtn").onclick=()=>{msgs=[];lines=[];$("#chatbox").innerHTML="";$("#repBox").classList.add("hide")};
$("#repBtn").onclick=async()=>{if(!lines.length)return toast("…");try{const r=await api("/api/ai/report",{lines,minutes:1});$("#repBox").classList.remove("hide");
 $("#repBox").innerHTML=`<b>Speaking Report</b> <span class="mu">(transcript-based estimate)</span><br>Fluency ${r.fluency} • Grammar ${r.grammar} • Vocabulary ${r.vocabulary} • Pronunciation ${r.pronunciation}<p>${r.bn}</p><p class="mu">Next: ${r.next}</p><button class="btn sm" id="tryAg">Try Again</button>`;$("#tryAg").onclick=()=>$("#clearBtn").click()}catch(e){}};
// ---- grammar ----
let lastG=null;
$("#gBtn").onclick=async()=>{const s=$("#gIn").value.trim();if(!s)return;$("#gSt").textContent="✨ AI is checking your grammar...";$("#gOut").innerHTML="";
 try{const r=await api("/api/ai/grammar",{text:s});lastG={orig:s,...r};$("#gSt").textContent="✓";const row=(c,l,tx)=>`<div class="card ${c}"><b>${l}</b><p>${tx}</p><button class="btn ghost sm" data-say="${tx.replace(/"/g,"&quot;")}">🔊</button> <button class="btn ghost sm" data-cp="${tx.replace(/"/g,"&quot;")}">⧉</button></div>`;
  $("#gOut").innerHTML=row("ok","Correct Version",r.correct)+row("nat","Natural Version",r.natural)+row("pro","Professional Version",r.professional)+`<div class="card"><b>বাংলা ব্যাখ্যা</b> <span class="mu">${t("why")}</span><p>${r.bn}</p></div><button class="btn" id="saveM">${t("saveM")}</button>`;
  $$("#gOut [data-say]").forEach(b=>b.onclick=()=>speakOnly(b.dataset.say));$$("#gOut [data-cp]").forEach(b=>b.onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(b.dataset.cp).then(()=>toast("Copied")));
  $("#saveM").onclick=()=>{S.mistakes.push({o:lastG.orig,c:lastG.correct,bn:lastG.bn});save();toast(t("saved"));sync()}}catch(e){$("#gSt").textContent=""}};
async function speakOnly(x){try{const r=await api("/api/tts",{text:x,rate:V.speed},true);const u=URL.createObjectURL(await r.blob());const a=new Audio(u);a.onended=()=>URL.revokeObjectURL(u);a.play()}catch(e){}}
// ---- vocab (SRS) ----
const SEED=[["Resilient","/rɪˈzɪl.jənt/","সহনশীল • স্থিতিস্থাপক","Resilient people learn from every failure and keep moving forward."],["Improve","/ɪmˈpruːv/","উন্নতি করা","I want to improve my English every day."],["Confident","/ˈkɒn.fɪ.dənt/","আত্মবিশ্বাসী","She feels confident when she speaks."],["Habit","/ˈhæb.ɪt/","অভ্যাস","Reading daily is a good habit."],["Achieve","/əˈtʃiːv/","অর্জন করা","You can achieve your goal with practice."],["Fluent","/ˈfluː.ənt/","সাবলীল","He is fluent in three languages."]];
function deck(){if(!S.vocab.length){S.vocab=SEED.map(s=>({w:s[0],ph:s[1],bn:s[2],ex:s[3],due:0,iv:0}));save()}return S.vocab}
let vi=null,flipped=false;
function showCard(){const d=deck(),now=Date.now(),due=d.filter(c=>c.due<=now);const mast=Math.round(d.filter(c=>c.iv>=1440).length/d.length*100);$("#vMast").textContent=mast+"%";$("#vCount").textContent=`${due.length} due / ${d.length}`;
 vi=due[0]||null;if(!vi){const n=Math.min(...d.map(c=>c.due));$("#flash").innerHTML=`<h2>🎉 Done</h2><p class="mu">Next review: ${new Date(n).toLocaleString()}</p>`;$("#vNext").textContent="";return}flipped=false;drawCard()}
function drawCard(){$("#flash").innerHTML=flipped?`<h2>${vi.w}</h2><h2 style="color:#22D3EE">${vi.bn}</h2><p>${vi.ex}</p>`:`<h1>${vi.w}</h1><p class="mu">${vi.ph}</p>`}
$("#flash").onclick=()=>{if(!vi)return;flipped=!flipped;drawCard()};$("#vFlip").onclick=()=>$("#flash").click();$("#vListen").onclick=()=>vi&&speakOnly(vi.w+". "+vi.ex);
$$("[data-g]").forEach(b=>{if(b.closest("#s-vocab"))b.onclick=()=>{if(!vi)return;const g=+b.dataset.g,M=[1,10,1440,4320][g];vi.iv=g===0?0:Math.max(M,Math.round(vi.iv*(g===1?1.2:g===2?2:3)));if(g===0)vi.iv=0;vi.due=Date.now()+(g===0?60000:vi.iv*60000);save();
 $("#vNext").textContent="Next review: "+new Date(vi.due).toLocaleString();showCard();sync()}});
$("#wAdd").onclick=()=>{const w=$("#wW").value.trim(),b=$("#wB").value.trim();if(!w)return;deck().push({w,ph:"",bn:b,ex:"",due:0,iv:0});save();$("#wW").value=$("#wB").value="";showCard();toast(t("saved"))};
// ---- roleplay ----
const ROLES=[["interview","Job Interview","চাকরির ইন্টারভিউ","A2","Popular"],["restaurant","Restaurant","রেস্টুরেন্ট অর্ডার","A1",""],["ielts","IELTS Speaking","আইইএলটিএস স্পিকিং","B1","NEW"],["business","Business Meeting","বিজনেস মিটিং","B2",""],["pitch","Startup Pitch","স্টার্টআপ পিচ","B2",""]];
const LV=["A1","A2","B1","B2","C1","C2"];
function renderRole(){$("#rHi").textContent=`Hello, ${S.name}! Let's practice`;$("#rXp").textContent=U.xp||0;$("#rLv").textContent=S.cefr;$("#rMin").textContent=(U.minutes||0)+" min";
 $("#roles").innerHTML=ROLES.map(r=>{const lock=LV.indexOf(S.cefr)<LV.indexOf(r[3]);return`<div class="card row" data-r="${r[0]}" style="${lock?"opacity:.6":""}"><div><b>${r[1]}</b> ${r[4]?`<small>${r[4]}</small>`:""}<br><span class="mu">${r[2]} • ${r[3]}</span></div><span>${lock?"🔒":"▶"}</span></div>`}).join("");
 $$("#roles [data-r]").forEach(c=>c.onclick=()=>{const r=ROLES.find(x=>x[0]===c.dataset.r);if(LV.indexOf(S.cefr)<LV.indexOf(r[3]))return toast(`Needs ${r[3]} • ${S.lang==="bn"?"এই লেভেল দরকার":"level required"}`);
  if(r[0]==="pitch")return go("pitch");scen=r[0];S.persona=r[0]==="interview"||r[0]==="ielts"?"interviewer":S.persona;msgs=[];lines=[];$("#chatbox").innerHTML="";go("coach");renderStatic()})}
// ---- pitch ----
const pit={on:false,paused:false,sec:0,iv:0,rec:null,p:null};
function fmt(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
async function pitchStart(){if(pit.on){return pitchStop()}const p=await record({auto:false,wave:"#pWave"});if(!p)return;pit.p=p;pit.on=true;pit.sec=0;pit.paused=false;$("#pOut").innerHTML="";i18n();
 pit.iv=setInterval(()=>{if(pit.paused)return;pit.sec++;$("#pTime").textContent=fmt(pit.sec);if(pit.sec>=60)pitchStop()},1000)}
async function pitchStop(){if(!pit.on)return;pit.on=false;clearInterval(pit.iv);const p=pit.p;if(p.rec.state!=="inactive")p.rec.stop();const x=await p.done;stopMicTracks();i18n();$("#pSt").textContent="…";
 try{const tx=await transcribe(x.blob);const r=await api("/api/ai/pitch",{transcript:tx,seconds:Math.max(1,pit.sec)});logMin(1);
  $("#pOut").innerHTML=`<h2>Live Feedback</h2><div class="grid" style="grid-template-columns:repeat(3,1fr)"><div class="card">Clarity<h2>${r.clarity}/100</h2></div><div class="card">Pace<h2>${r.wpm} wpm</h2><small>${r.pace}</small></div><div class="card">Vocab<h2>${r.vocabulary}/100</h2></div></div><div class="card"><b>Try this instead:</b><p>"${r.better}"</p><p>${r.bn}</p></div><p class="mu">${r.words} words • transcript-based</p>`}catch(e){}$("#pSt").textContent="/ 01:00"}
$("#pMic").onclick=pitchStart;$("#pPause").onclick=()=>{if(!pit.on)return;pit.paused=!pit.paused;if(pit.paused)pit.p.rec.pause();else pit.p.rec.resume()};
$("#pRestart").onclick=async()=>{if(pit.on){clearInterval(pit.iv);pit.on=false;pit.p.rec.onstop=null;pit.p.rec.stop();stopMicTracks()}pit.sec=0;$("#pTime").textContent="00:00";$("#pOut").innerHTML="";i18n()};
$("#pFinish").onclick=()=>pit.on?pitchStop():go("prog");
// ---- progress ----
async function renderProg(){await sync();$("#pName").textContent=S.name;$("#pLvl").textContent="Level "+S.cefr;$("#pXp").textContent=U.xp||0;$("#pMin").textContent=(U.minutes||0)+" min";$("#pCefr").textContent=S.cefr;$("#pRank").textContent="#"+U.rank;
 const days=[...Array(7)].map((_,i)=>{const d=new Date(Date.now()-(6-i)*864e5).toISOString().slice(0,10);return S.hist.filter(h=>h.d===d).reduce((a,h)=>a+h.m,0)}),mx=Math.max(1,...days);$("#wk").innerHTML=days.map(v=>`<i style="height:${Math.max(4,v/mx*100)}%" title="${v}m"></i>`).join("");
 const B=[["🔥 7-Day Streak",(U.streak||0)>=7],["🎙 First Pitch",S.hist.length>0],["💬 100 Chats",S.hist.length>=100],["🔒 IELTS Pro",false]];$("#badges").innerHTML=B.map(b=>`<span class="chip" style="opacity:${b[1]?1:.5}">${b[0]}</span>`).join("");
 try{const l=await api("/api/leaderboard");$("#lb").innerHTML=l.length?l.map((x,i)=>`<div class="card row"><b>${i+1}</b><span>${x.name}</span><span>${x.xp} XP</span></div>`).join("")+`<p class="mu">Only real users</p>`:`<p class="mu">No XP recorded yet</p>`}catch(e){}}
Object.assign(T,{listen:["Listen","শোনা"],write:["Write","লেখা"]});
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function runQuiz(kind,topic,box){const el=$(box),q=s=>el.querySelector(s);el.innerHTML="<p class='mu'>⏳ AI...</p>";let g;
 try{g=await api("/api/ai/gen",{kind,level:S.cefr,topic})}catch(e){el.innerHTML="";return}
 const qs=g.qs||[],A=[];let head="";
 if(g.passage)head=kind==="reading"?`<div class="card">${esc(g.passage)}</div>`:`<div class="card"><button class="btn sm" id="qPlay">🔊 ${t("listen")}</button> <button class="btn ghost sm" id="qShow">Text</button><p class="hide" id="qTx">${esc(g.passage)}</p></div>`;
 el.innerHTML=head+'<div id="qArea"></div>';if(q("#qPlay")){q("#qPlay").onclick=()=>speakOnly(g.passage);q("#qShow").onclick=()=>q("#qTx").classList.toggle("hide")}
 const draw=async()=>{const i=A.length,a=q("#qArea");
  if(i>=qs.length){try{const r=await api("/api/quiz/score",{qid:g.qid,answers:A});logMin(2);if(box==="#exBox"){S.exams.push({k:kind,s:r.score+"/"+r.total,d:today()});save();renderExam()}a.innerHTML=`<div class="card"><b>${r.score}/${r.total}</b></div>`+qs.map((x,k)=>{const ok=A[k]===r.review[k].a;return`<div class="card ${ok?"ok":""}"><b>${esc(x.q)}</b><p>${ok?"✓":"✗"} ${esc(x.o[r.review[k].a])}</p><p class="mu">${esc(r.review[k].why)}</p></div>`}).join("")}catch(e){}return}
  const x=qs[i];a.innerHTML=`<div class="card"><b>${i+1}/${qs.length} ${esc(x.q)}</b><br><br>`+x.o.map((o,k)=>`<div class="chip" data-k="${k}" style="display:block">${esc(o)}</div>`).join("")+"</div>";
  [...a.querySelectorAll(".chip")].forEach(c=>c.onclick=()=>{A.push(+c.dataset.k);draw()})};draw()}
$("#vGen").onclick=async()=>{const tp=$("#vTopic").value.trim()||"daily life";try{const r=await api("/api/ai/gen",{kind:"vocab",level:S.cefr,topic:tp});let n=0;(r.words||[]).forEach(w=>{if(w.w&&!deck().some(c=>c.w.toLowerCase()===String(w.w).toLowerCase())){S.vocab.push({w:String(w.w),ph:w.ph||"",bn:w.bn||"",ex:w.ex||"",due:0,iv:0});n++}});save();showCard();toast("+"+n+" words");sync()}catch(e){}};
$("#vQuizBtn").onclick=()=>runQuiz("quiz","vocabulary words: "+deck().slice(-10).map(c=>c.w).join(", "),"#vQuiz");
$("#lGo").onclick=()=>runQuiz("listening",$("#lTopic").value.trim()||"daily life","#lBox");$("#rGo").onclick=()=>runQuiz("reading",$("#lTopic").value.trim()||"daily life","#lBox");
$("#wTask").onclick=async()=>{try{const r=await api("/api/ai/gen",{kind:"task",level:S.cefr,topic:"daily life"});$("#wTaskTx").textContent=r.task;$("#wTaskTx").classList.remove("hide")}catch(e){}};
$("#wCheck").onclick=async()=>{const x=$("#wIn").value.trim();if(!x)return;$("#wOut").innerHTML="<p class='mu'>⏳ AI...</p>";try{const r=await api("/api/ai/gen",{kind:"writing",level:S.cefr,text:x});logMin(2);
 $("#wOut").innerHTML=`<div class="card"><b>Score ${esc(r.score)}/100</b> <span class="mu">(practice estimate)</span></div><div class="card ok"><b>Corrected</b><p>${esc(r.corrected)}</p></div><div class="card pro"><b>Improved</b><p>${esc(r.improved)}</p></div><div class="card"><p>${(r.issues||[]).map(esc).join("<br>")}</p><p>${esc(r.bn)}</p></div>`}catch(e){$("#wOut").innerHTML=""}};
$("#bargeBtn").onclick=e=>{V.barge=!V.barge;e.target.style.borderColor=V.barge?"#22D3EE":"";toast(V.barge?"🎧 Headphones recommended / হেডফোন ব্যবহার করুন":"Interrupt off")};
$("#fileBtn").onclick=()=>$("#fileIn").click();
$("#fileIn").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(f)await sendFile(f)};
function shrink(f){if(!f.type.startsWith("image/"))return Promise.resolve(f);return new Promise(res=>{const img=new Image(),u=URL.createObjectURL(f);img.onload=()=>{const s=Math.min(1,1280/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);res(b||f)},"image/jpeg",0.8)};img.onerror=()=>res(f);img.src=u})}
async function sendFile(f){if(V.busy)return;const q=$("#msgIn").value.trim();$("#msgIn").value="";bubble("user","📎 "+f.name+(q?"\n"+q:""));setStatus("thinking");
 try{const isImg=f.type.startsWith("image/"),blob=await shrink(f),fd=new FormData();fd.append("file",blob,isImg?f.name.replace(/\.\w+$/,"")+".jpg":f.name);fd.append("q",q);
  const r=await api("/api/ai/upload",fd);
  if(r.kind==="audio"){if(!r.text){bubble("assistant","…");setStatus("idle");return}await turn(r.text);return}
  msgs.push({role:"user",content:"(Shared file: "+f.name+") "+(q||"Explain it.")});msgs.push({role:"assistant",content:String(r.reply).slice(0,600)});bubble("assistant",r.reply);logMin(1);setStatus("idle")}catch(e){setStatus("idle")}}
S.lessons=S.lessons||{};S.exams=S.exams||[];S.mem=S.mem||[];S.memOn=!!S.memOn;S.mode=S.mode||"balanced";S.roadmap=S.roadmap||null;
Object.assign(T,{tools:["Tools","টুলস"],studio:["Studio","স্টুডিও"],exam:["Exams","পরীক্ষা"],lab:["Lab","ল্যাব"]});
function writeHTML(r){return`<div class="card"><b>Score ${esc(r.score)}/100</b> <span class="mu">(practice estimate)</span></div><div class="card ok"><b>Corrected</b><p>${esc(r.corrected)}</p></div><div class="card pro"><b>Improved</b><p>${esc(r.improved)}</p></div><div class="card"><p>${(r.issues||[]).map(esc).join("<br>")}</p><p>${esc(r.bn)}</p></div>`}
// ---- Academy ----
const COURSES={A1:["Greetings & Introductions","Present Simple","Numbers & Time","Family & Friends","Food & Drink","Daily Routine"],A2:["Past Simple","Future Plans","Comparatives","Shopping","Asking Directions","Health & Body"],B1:["Present Perfect","First & Second Conditionals","Passive Voice","Giving Opinions","Travel Problems","Work & Study"],B2:["Reported Speech","Mixed Conditionals","Debating & Agreeing","Phrasal Verbs","Formal Emails","Collocations"],C1:["Inversion","Hedging & Nuance","Academic Style","Idioms","Cohesion & Linking","Presentations"],C2:["Register Shifts","Rhetorical Devices","Subtle Word Differences","Literary Language","Précis & Summary","Negotiation Language"]};
let acLv=null;
function renderAcademy(){acLv=acLv||(COURSES[S.cefr]?S.cefr:"A1");
 $("#acLevels").innerHTML=Object.keys(COURSES).map(l=>{const n=COURSES[l].filter((_,i)=>S.lessons[l+i]).length;return`<span class="chip ${l===acLv?"sel":""}" data-l="${l}">${l} <small>${n}/6</small></span>`}).join("");
 $$("#acLevels .chip").forEach(c=>c.onclick=()=>{acLv=c.dataset.l;$("#acLesson").innerHTML="";renderAcademy()});
 $("#acList").innerHTML=COURSES[acLv].map((tp,i)=>`<div class="card row" data-n="${i}"><div><b>${i+1}. ${esc(tp)}</b></div><span>${S.lessons[acLv+i]?"✅":"▶"}</span></div>`).join("");
 $$("#acList [data-n]").forEach(c=>c.onclick=()=>openLesson(acLv,+c.dataset.n))}
async function openLesson(l,i){const el=$("#acLesson"),k=l+i,tp=COURSES[l][i];el.innerHTML="<p class='mu'>⏳ AI...</p>";el.scrollIntoView();
 try{const r=await api("/api/ai/gen",{kind:"lesson",level:l,topic:tp});const ex=r.examples||[];
  el.innerHTML=`<div class="card"><h2>${esc(r.title||tp)}</h2><p>${esc(r.en)}</p><p class="mu">${esc(r.bn)}</p><button class="btn ghost sm" id="lsPlay">🔊 ${t("listen")}</button></div>`+ex.map(x=>`<div class="card"><b>${esc(x.en)}</b><br><span class="mu">${esc(x.bn)}</span></div>`).join("")+`<p class="mu">${esc(r.tip)}</p><div class="row"><button class="btn sm" id="lsQ">🧠 Quiz</button><button class="btn ghost sm" id="lsR">📖 Reading</button><button class="btn ghost sm" id="lsL">🎧 Listening</button></div><br><button class="btn" id="lsDone">${S.lessons[k]?"✅ Done":"Mark done • সম্পন্ন"}</button><div id="lsBox"></div>`;
  $("#lsPlay").onclick=()=>speakOnly(String(r.en||"")+" "+ex.map(x=>x.en).join(". "));
  $("#lsQ").onclick=()=>runQuiz("quiz",tp,"#lsBox");$("#lsR").onclick=()=>runQuiz("reading",tp,"#lsBox");$("#lsL").onclick=()=>runQuiz("listening",tp,"#lsBox");
  $("#lsDone").onclick=()=>{S.lessons[k]=true;save();logMin(3);toast(t("saved"));$("#lsDone").textContent="✅ Done";renderAcademy();sync()}}catch(e){el.innerHTML=""}}
// ---- Exams ----
const SPQ=["Tell me about yourself and your studies or work.","Describe a place you like to visit and why.","Talk about a person who has influenced you.","Describe a problem in your city and how to solve it.","Do you prefer studying alone or with others? Explain.","Describe a memorable day in your life."];
function renderExam(){$("#exHist").innerHTML=S.exams.slice(-6).reverse().map(x=>`<div class="card row"><span>${esc(x.k)}</span><b>${esc(x.s)}</b><span class="mu">${esc(x.d)}</span></div>`).join("")||"<p class='mu'>—</p>"}
const exT=()=>$("#exTopic").value.trim()||"daily life";
$("#exQuiz").onclick=()=>runQuiz("quiz",exT(),"#exBox");$("#exRead").onclick=()=>runQuiz("reading",exT(),"#exBox");$("#exListen").onclick=()=>runQuiz("listening",exT(),"#exBox");
$("#exWrite").onclick=async()=>{const el=$("#exBox");el.innerHTML="<p class='mu'>⏳ AI...</p>";
 try{const r=await api("/api/ai/gen",{kind:"task",level:S.cefr,topic:exT()});el.innerHTML=`<div class="card">${esc(r.task)}</div><textarea id="exWIn" rows="6"></textarea><br><br><button class="btn" id="exWGo">Submit • জমা দিন</button><div id="exWOut"></div>`;
  $("#exWGo").onclick=async()=>{const x=$("#exWIn").value.trim();if(!x)return;$("#exWOut").innerHTML="<p class='mu'>⏳ AI...</p>";try{const q=await api("/api/ai/gen",{kind:"writing",level:S.cefr,text:x});S.exams.push({k:"writing",s:q.score+"/100",d:today()});save();renderExam();logMin(2);$("#exWOut").innerHTML=writeHTML(q)}catch(e){$("#exWOut").innerHTML=""}}}catch(e){el.innerHTML=""}};
$("#exSpeak").onclick=()=>{const q=SPQ[Math.floor(Math.random()*SPQ.length)];$("#exBox").innerHTML=`<div class="card"><b>${esc(q)}</b></div><div class="wave" id="exWave"></div><button class="btn" id="exRec">🎙 ${t("tapStart")}</button><div id="exSOut"></div>`;wv("#exWave");let p=null,t0=0;
 $("#exRec").onclick=async()=>{if(!p){p=await record({auto:false,wave:"#exWave"});if(!p)return;t0=Date.now();$("#exRec").textContent="⏹ "+t("tapStop");return}
  const pp=p;p=null;if(pp.rec.state==="recording")pp.rec.stop();const x=await pp.done;stopMicTracks();$("#exRec").textContent="🎙 "+t("tapStart");$("#exSOut").innerHTML="<p class='mu'>⏳ AI...</p>";
  try{const tx=await transcribe(x.blob);if(!tx){$("#exSOut").innerHTML="…";return}const r=await api("/api/ai/gen",{kind:"speaking",level:S.cefr,transcript:tx,seconds:Math.max(1,(Date.now()-t0)/1000)});S.exams.push({k:"speaking",s:r.band||"-",d:today()});save();renderExam();logMin(2);
   $("#exSOut").innerHTML=`<div class="card"><b>${esc(r.band)}</b> <span class="mu">(estimate, transcript-based)</span><p>Fluency ${esc(r.fluency)} • Grammar ${esc(r.grammar)} • Vocabulary ${esc(r.vocabulary)} • Coherence ${esc(r.coherence)}</p><p>${esc(r.wpm)} wpm • ${esc(r.words)} words</p></div><div class="card"><p>${esc(r.feedback)}</p><p class="mu">${esc(r.bn)}</p></div>`}catch(e){$("#exSOut").innerHTML=""}}};
// ---- Learning Lab ----
const MODES=[["balanced","Balanced • সুষম"],["speaking","Speaking • স্পিকিং"],["grammar","Grammar • গ্রামার"],["vocab","Vocabulary • শব্দ"],["exam","Exam • পরীক্ষা"]];
const SPLIT={balanced:[["Speaking","coach",.3],["Vocabulary","vocab",.2],["Grammar","grammar",.2],["Listening","listen",.15],["Writing","write",.15]],speaking:[["Speaking","coach",.5],["Vocabulary","vocab",.15],["Listening","listen",.15],["Grammar","grammar",.1],["Writing","write",.1]],grammar:[["Grammar","grammar",.4],["Writing","write",.2],["Speaking","coach",.2],["Vocabulary","vocab",.1],["Listening","listen",.1]],vocab:[["Vocabulary","vocab",.4],["Reading","listen",.2],["Speaking","coach",.2],["Listening","listen",.1],["Writing","write",.1]],exam:[["Exam practice","exam",.4],["Writing","write",.2],["Listening","listen",.15],["Speaking","coach",.15],["Vocabulary","vocab",.1]]};
function renderLab(){
 $("#labModes").innerHTML=MODES.map(m=>`<span class="chip ${S.mode===m[0]?"sel":""}" data-m="${m[0]}">${m[1]}</span>`).join("");$$("#labModes .chip").forEach(c=>c.onclick=()=>{S.mode=c.dataset.m;save();renderLab()});
 $("#labPlan").innerHTML=SPLIT[S.mode].map(x=>`<div class="card row" data-go="${x[1]}"><b>${x[0]}</b><span>${Math.max(1,Math.round(S.mins*x[2]))} min ›</span></div>`).join("");$$("#labPlan [data-go]").forEach(c=>c.onclick=()=>go(c.dataset.go));
 const rm=S.roadmap;$("#rmBox").innerHTML=rm&&rm.weeks?rm.weeks.map((w,i)=>`<div class="card" data-w="${i}" style="${rm.done&&rm.done[i]?"opacity:.6":""}"><b>${rm.done&&rm.done[i]?"✅":"⬜"} Week ${esc(w.w||i+1)} — ${esc(w.focus)}</b><br>${(w.tasks||[]).map(x=>"• "+esc(x)).join("<br>")}</div>`).join(""):"<p class='mu'>—</p>";
 $$("#rmBox [data-w]").forEach(c=>c.onclick=()=>{rm.done=rm.done||{};rm.done[c.dataset.w]=!rm.done[c.dataset.w];save();renderLab()});
 $("#memToggle").textContent=S.memOn?"🧠 Memory: ON":"🧠 Memory: OFF";
 $("#memList").innerHTML=S.mem.map((x,i)=>`<div class="card row"><span>${esc(x)}</span><button class="btn danger sm" data-d="${i}" style="flex:0">✕</button></div>`).join("");$$("#memList [data-d]").forEach(b=>b.onclick=()=>{S.mem.splice(+b.dataset.d,1);save();renderLab();sync()})}
$("#rmGen").onclick=async()=>{$("#rmBox").innerHTML="<p class='mu'>⏳ AI...</p>";try{const r=await api("/api/ai/gen",{kind:"roadmap",level:S.cefr,goal:S.goal,mins:S.mins,mode:S.mode});if(!r.weeks||!r.weeks.length)throw 0;S.roadmap={weeks:r.weeks.slice(0,8),done:{}};save();renderLab();sync()}catch(e){renderLab()}};
$("#memToggle").onclick=()=>{S.memOn=!S.memOn;save();renderLab();sync()};
$("#memAdd").onclick=()=>{const v=$("#memIn").value.trim();if(!v)return;if(S.mem.length>=10)return toast("Max 10 notes");S.mem.push(v.slice(0,150));$("#memIn").value="";save();renderLab();sync()};
$("#memClear").onclick=()=>{S.mem=[];save();renderLab();sync()};
// ---- init ----
$("#langBtn").onclick=()=>{S.lang=S.lang==="bn"?"en":"bn";save();i18n()};$("#syncBtn").onclick=()=>sync().then(()=>toast("Synced"));
$("#inName").value=S.name||(TG&&TG.initDataUnsafe&&TG.initDataUnsafe.user?TG.initDataUnsafe.user.first_name:"");

// ================= v2: Studio (Voice • Picture • PDF) =================
let stTab="voice",stFile=null,stPic=null;
const PIC_Q={read:"Read all the text visible in this image exactly. Then give a simple English explanation and a short Bengali explanation.",describe:"Describe this image in simple English for a CEFR %L learner (5-6 sentences). Then give the same description in Bengali.",words:"List 8 useful English words for things you see in this image. For each: the word, IPA, Bengali meaning, and a short example sentence.",translate:"Translate any text in this image into Bengali, and explain difficult English words. If there is no text, describe the image in Bengali.",homework:"This may be an English homework or exercise. Solve it step by step, explain each answer in simple English and Bengali, and point out the grammar rule used.",speak:"Create a 60-second English speaking task based on this image: 3 guiding questions and a model answer at CEFR %L. Add Bengali tips."};
const FILE_Q={summary:"Summarize this text in simple English (6-8 lines) and give a short Bengali summary.",words:"Pick the 10 most useful or difficult English words from this text. Give meaning in simple English, Bengali meaning, and the sentence from the text.",quiz:"Make 5 multiple-choice questions (A-D) from this text with the answer key and a short Bengali explanation after each answer.",simplify:"Rewrite this text in much simpler English for a CEFR %L learner. Keep key facts.",bn:"Translate the main content of this text into clear Bengali.",grammar:"Find 5 useful grammar patterns in this text. Explain each in simple English and Bengali with the original sentence."};
function stBusy(el){$(el).innerHTML='<div class="card"><span class="spin">⏳</span> Maya is analyzing... • বিশ্লেষণ চলছে</div>'}
function stCard(title,txt){return `<div class="card"><b>${esc(title)}</b><div class="res">${esc(txt)}</div><div class="row" style="margin-top:10px"><button class="btn ghost sm" data-cp>⧉ Copy</button><button class="btn ghost sm" data-sy>🔊 Listen</button><button class="btn ghost sm" data-sv>💾 Save note</button></div></div>`}
function stBind(el,title,txt){$$(el+" [data-cp]").forEach(b=>b.onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(txt).then(()=>toast("Copied")));
 $$(el+" [data-sy]").forEach(b=>b.onclick=()=>speakOnly(txt.slice(0,800)));
 $$(el+" [data-sv]").forEach(b=>b.onclick=()=>{S.notes=S.notes||[];S.notes.unshift({t:title,x:txt.slice(0,1500),d:today()});S.notes=S.notes.slice(0,30);save();toast(t("saved"));sync()})}
function renderStudio(){$$("#stTabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===stTab));["voice","pic","pdf"].forEach(k=>$("#st-"+k).classList.toggle("hide",k!==stTab))}
$$("#stTabs button").forEach(b=>b.onclick=()=>{stTab=b.dataset.t;renderStudio()});
async function upload(file,q,extra){const fd=new FormData();fd.append("file",file,file.name||"file");fd.append("q",q||"");if(extra)for(const k in extra)fd.append(k,extra[k]);return api("/api/ai/upload",fd)}
// --- Voice ---
async function analyzeVoice(blob,name){stBusy("#stVoiceOut");
 try{const r=await upload(blob,"",{analyze:"1"});if(!r.text){$("#stVoiceOut").innerHTML='<div class="card">কোনো কথা পাওয়া যায়নি। আবার চেষ্টা করুন। • No speech detected.</div>';return}
  const sec=r.duration||Math.max(5,r.text.split(/\s+/).length/2.2);
  const g=await api("/api/ai/gen",{kind:"speaking",level:S.cefr,transcript:r.text,seconds:sec});
  const fx=await api("/api/ai/grammar",{text:r.text.slice(0,500)});logMin(2);
  const m=(l,v)=>`<div>${l} <b>${esc(v)}</b></div><div class="meter"><i style="width:${Math.min(100,+v||0)}%"></i></div>`;
  $("#stVoiceOut").innerHTML=`<div class="card"><b>📝 Transcript</b><p class="res">${esc(r.text)}</p><button class="btn ghost sm" data-sy>🔊 Hear corrected</button></div>`+
  `<div class="card"><b>📊 ${esc(g.band||"-")} <span class="mu">(estimate)</span></b><br>${m("Fluency",g.fluency)}${m("Grammar",g.grammar)}${m("Vocabulary",g.vocabulary)}${m("Coherence",g.coherence)}<span class="pill">${esc(g.wpm)} wpm</span><span class="pill">${esc(g.words)} words</span></div>`+
  `<div class="card ok"><b>✅ Correct</b><p>${esc(fx.correct)}</p></div><div class="card nat"><b>💬 Natural</b><p>${esc(fx.natural)}</p></div><div class="card"><p>${esc(g.feedback)}</p><p class="mu">${esc(g.bn)}</p><p class="mu">${esc(fx.bn)}</p><p class="mu">Transcript-based estimate — মাইক্রো-উচ্চারণ নয়।</p></div>`;
  $$("#stVoiceOut [data-sy]").forEach(b=>b.onclick=()=>speakOnly(fx.correct))}catch(e){$("#stVoiceOut").innerHTML=""}}
let stP=null;
$("#stRec").onclick=async()=>{if(!stP){stP=await record({auto:false,wave:"#stWave"});if(!stP)return;$("#stRec").textContent="⏹ Stop & Analyze • থামান";$("#stRec").classList.add("gold");return}
 const p=stP;stP=null;if(p.rec.state==="recording")p.rec.stop();const x=await p.done;stopMicTracks();$("#stRec").textContent="🎙 Tap to Record • রেকর্ড শুরু";$("#stRec").classList.remove("gold");
 const ext=x.blob.type.includes("mp4")?"m4a":x.blob.type.includes("ogg")?"ogg":"webm";analyzeVoice(new File([x.blob],"rec."+ext,{type:x.blob.type}))};
$("#stAudioDrop").onclick=()=>$("#stAudioIn").click();$("#stAudioIn").onchange=e=>{const f=e.target.files[0];e.target.value="";if(f)analyzeVoice(f)};
// --- Picture ---
const pickPic=async f=>{if(!f)return;stPic=await shrink(f);stPic=new File([stPic],"photo.jpg",{type:"image/jpeg"});const u=URL.createObjectURL(stPic);$("#stPrev").src=u;$("#stPrev").classList.remove("hide");$("#stPicActs").classList.remove("hide");$("#stPicOut").innerHTML=""};
$("#stCam").onclick=()=>$("#stCamIn").click();$("#stGal").onclick=()=>$("#stGalIn").click();
$("#stCamIn").onchange=e=>{pickPic(e.target.files[0]);e.target.value=""};$("#stGalIn").onchange=e=>{pickPic(e.target.files[0]);e.target.value=""};
$$("[data-pa]").forEach(b=>b.onclick=async()=>{if(!stPic)return;stBusy("#stPicOut");try{const r=await upload(stPic,PIC_Q[b.dataset.pa].replace("%L",S.cefr));logMin(1);$("#stPicOut").innerHTML=stCard(b.textContent.trim(),r.reply);stBind("#stPicOut",b.textContent.trim(),r.reply)}catch(e){$("#stPicOut").innerHTML=""}});
// --- PDF / Text ---
$("#stPdfDrop").onclick=()=>$("#stPdfIn").click();
$("#stPdfIn").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;stFile=f;$("#stPdfName").textContent="📎 "+f.name+" ("+Math.round(f.size/1024)+" KB)";$("#stPdfActs").classList.remove("hide");$("#stAsk").classList.remove("hide");$("#stPdfOut").innerHTML=""};
async function askFile(q,title){if(!stFile)return;stBusy("#stPdfOut");try{const r=await upload(stFile,q);logMin(2);$("#stPdfOut").innerHTML=stCard(title,r.reply);stBind("#stPdfOut",title,r.reply)}catch(e){$("#stPdfOut").innerHTML=""}}
$$("[data-fa]").forEach(b=>b.onclick=()=>askFile(FILE_Q[b.dataset.fa].replace("%L",S.cefr),b.textContent.trim()));
$("#stQBtn").onclick=()=>{const q=$("#stQ").value.trim();if(q){$("#stQ").value="";askFile(q,"❓ "+q)}};$("#stQ").onkeydown=e=>e.key==="Enter"&&$("#stQBtn").click();
// ================= v2: Daily word, Saved notes =================
const DW=[["Persevere","/ˌpɜːsɪˈvɪər/","অধ্যবসায়ের সাথে চালিয়ে যাওয়া","Persevere even when English feels hard."],["Eloquent","/ˈeləkwənt/","বাকপটু","She gave an eloquent speech."],["Curious","/ˈkjʊəriəs/","কৌতূহলী","Stay curious and keep asking questions."],["Genuine","/ˈdʒenjuɪn/","আন্তরিক • খাঁটি","He gave me a genuine smile."],["Reliable","/rɪˈlaɪəbl/","নির্ভরযোগ্য","A reliable friend never leaves you."],["Ambition","/æmˈbɪʃn/","উচ্চাকাঙ্ক্ষা","Her ambition is to become a doctor."],["Grateful","/ˈɡreɪtfl/","কৃতজ্ঞ","I am grateful for your help."]];
function dailyWord(){const w=DW[Math.floor(Date.now()/864e5)%DW.length];$("#dailyWord").innerHTML=`<small class="mu">🌟 Word of the Day • আজকের শব্দ</small><h2 style="margin:4px 0">${w[0]} <small class="mu">${w[1]}</small></h2><div>${w[2]}</div><p class="mu">${w[3]}</p><div class="row" style="margin-top:8px"><button class="btn ghost sm" id="dwSay">🔊</button><button class="btn ghost sm" id="dwAdd">＋ Vocab</button></div>`;
 $("#dwSay").onclick=()=>speakOnly(w[0]+". "+w[3]);$("#dwAdd").onclick=()=>{if(!deck().some(c=>c.w===w[0])){S.vocab.push({w:w[0],ph:w[1],bn:w[2],ex:w[3],due:0,iv:0});save();sync()}toast(t("saved"))}}

// ================= v3: Tools (Shadowing • Translate • Dictionary • Notebook • Backup) =================
let tlTab="shadow";S.notes=S.notes||[];
function renderTools(){$$("#tlTabs button").forEach(b=>b.classList.toggle("on",b.dataset.t===tlTab));["shadow","trans","dict","book","backup"].forEach(k=>$("#tl-"+k).classList.toggle("hide",k!==tlTab));if(tlTab==="book")renderBook();if(tlTab==="shadow"&&!shS.length)shLoad()}
$$("#tlTabs button").forEach(b=>b.onclick=()=>{tlTab=b.dataset.t;renderTools()});
// --- Shadowing ---
let shS=[],shI=0,shP=null;wv("#shWave");
const SH_FALL=["I would like to improve my English every day.","Could you please speak a little more slowly?","She usually goes to work by bus.","We are planning to travel next month.","Practice makes you more confident."];
async function shLoad(){try{const r=await api("/api/ai/gen",{kind:"sentences",level:S.cefr,topic:$("#shTopic").value.trim()||"daily life"});shS=(r.s||[]).filter(x=>typeof x==="string"&&x.length>5)}catch(e){}if(!shS.length)shS=SH_FALL.slice();shI=0;shShow()}
function shShow(){$("#shSent").textContent=shS[shI];$("#shOut").innerHTML=`<p class="mu" style="text-align:center">${shI+1} / ${shS.length}</p>`}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9' ]/g," ").split(/\s+/).filter(Boolean);
function shScore(target,said){const a=norm(target),b=norm(said),n=a.length,m=b.length,L=Array.from({length:n+1},()=>Array(m+1).fill(0));
 for(let i=1;i<=n;i++)for(let k=1;k<=m;k++)L[i][k]=a[i-1]===b[k-1]?L[i-1][k-1]+1:Math.max(L[i-1][k],L[i][k-1]);
 const hit=new Set();let i=n,k=m;while(i>0&&k>0){if(a[i-1]===b[k-1]){hit.add(i-1);i--;k--}else if(L[i-1][k]>=L[i][k-1])i--;else k--}
 return{pct:n?Math.round(L[n][m]/n*100):0,html:a.map((w,x)=>hit.has(x)?`<span style="color:#34D399">${esc(w)}</span>`:`<span class="bad">${esc(w)}</span>`).join(" ")}}
$("#shNew").onclick=shLoad;$("#shListen").onclick=()=>speakOnly(shS[shI]);
$("#shSlow").onclick=async()=>{const o=V.speed;V.speed=.7;try{await speakOnly(shS[shI])}finally{V.speed=o}};
$("#shRec").onclick=async()=>{if(!shP){shP=await record({auto:false,wave:"#shWave"});if(!shP)return;$("#shRec").textContent="⏹ Stop";return}
 const p=shP;shP=null;if(p.rec.state==="recording")p.rec.stop();const x=await p.done;stopMicTracks();$("#shRec").textContent="🎙 Speak";$("#shOut").innerHTML="<p class='mu'>⏳ …</p>";
 try{const tx=await transcribe(x.blob);if(!tx){$("#shOut").innerHTML="<p class='mu'>কিছু শোনা যায়নি। আবার চেষ্টা করুন।</p>";return}
  const r=shScore(shS[shI],tx);logMin(1);const last=shI>=shS.length-1;
  $("#shOut").innerHTML=`<div class="card"><b>Match ${r.pct}%</b> <span class="mu">(transcript-based)</span><div class="meter"><i style="width:${r.pct}%"></i></div><p>${r.html}</p><p class="mu">You said: ${esc(tx)}</p><p class="mu">লাল শব্দগুলো আবার অনুশীলন করুন।</p></div><div class="row"><button class="btn ghost" id="shAgain">↺ Again</button><button class="btn" id="shNext">${last?"✨ New set":"Next ›"}</button></div>`;
  $("#shAgain").onclick=shShow;$("#shNext").onclick=()=>last?shLoad():(shI++,shShow())}catch(e){$("#shOut").innerHTML=""}};
// --- Translator ---
let trD="en2bn";$("#trDir").onclick=()=>{trD=trD==="en2bn"?"bn2en":"en2bn";$("#trDir").textContent=trD==="en2bn"?"EN → বাংলা":"বাংলা → EN"};
$("#trGo").onclick=async()=>{const x=$("#trIn").value.trim();if(!x)return;$("#trOut").innerHTML="<p class='mu'>⏳ AI...</p>";
 try{const r=await api("/api/ai/gen",{kind:"translate",dir:trD,text:x});$("#trOut").innerHTML=`<div class="card ok"><p class="res">${esc(r.out)}</p><button class="btn ghost sm" id="trSay">🔊</button> <button class="btn ghost sm" id="trCp">⧉</button></div><div class="card nat"><b>Alternative</b><p>${esc(r.alt)}</p></div><p class="mu">${esc(r.note)}</p>`;
  $("#trSay").onclick=()=>speakOnly(trD==="en2bn"?x:r.out);$("#trCp").onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(r.out).then(()=>toast("Copied"))}catch(e){$("#trOut").innerHTML=""}};
// --- Dictionary ---
async function lookup(){const w=$("#dcIn").value.trim();if(!w)return;$("#dcOut").innerHTML="<p class='mu'>⏳ AI...</p>";
 try{const r=await api("/api/ai/gen",{kind:"define",level:S.cefr,word:w});$("#dcOut").innerHTML=`<div class="card"><h2>${esc(r.w||w)} <small class="mu">${esc(r.ph)} • ${esc(r.pos)}</small></h2><h2 style="color:#22D3EE">${esc(r.bn)}</h2><p>${esc(r.def)}</p>${(r.ex||[]).map(e=>`<p class="mu">• ${esc(e)}</p>`).join("")}<p>${(r.syn||[]).map(s=>`<span class="pill">${esc(s)}</span>`).join("")}</p><div class="row"><button class="btn ghost sm" id="dcSay">🔊</button><button class="btn sm" id="dcAdd">＋ Vocab</button></div></div>`;
  $("#dcSay").onclick=()=>speakOnly((r.w||w)+". "+((r.ex||[])[0]||""));
  $("#dcAdd").onclick=()=>{const k=String(r.w||w);if(!deck().some(c=>c.w.toLowerCase()===k.toLowerCase())){S.vocab.push({w:k,ph:r.ph||"",bn:r.bn||"",ex:(r.ex||[])[0]||"",due:0,iv:0});save();sync()}toast(t("saved"))}}catch(e){$("#dcOut").innerHTML=""}}
$("#dcGo").onclick=lookup;$("#dcIn").onkeydown=e=>e.key==="Enter"&&lookup();
// --- Notebook ---
function renderBook(){const M=S.mistakes.slice(-30).reverse();
 $("#bkMist").innerHTML=M.length?M.map((m,i)=>`<div class="card"><p class="bad">${esc(m.o)}</p>${m.c?`<p style="color:#34D399">✓ ${esc(m.c)}</p>`:""}<p class="mu">${esc(m.bn)}</p><div class="row">${m.c?`<button class="btn ghost sm" data-ms="${i}">🔊</button>`:""}<button class="btn danger sm" data-md="${i}">✕</button></div></div>`).join("")+`<button class="btn ghost sm" id="mClr">Clear all • সব মুছুন</button>`:"<p class='mu'>এখনো কোনো ভুল সেভ হয়নি। Grammar বা Coach থেকে হবে।</p>";
 $$("#bkMist [data-ms]").forEach(b=>b.onclick=()=>speakOnly(M[+b.dataset.ms].c));
 $$("#bkMist [data-md]").forEach(b=>b.onclick=()=>{const m=M[+b.dataset.md];S.mistakes.splice(S.mistakes.indexOf(m),1);save();renderBook();sync()});
 if($("#mClr"))$("#mClr").onclick=()=>{S.mistakes=[];save();renderBook();sync()};
 $("#bkNotes").innerHTML=S.notes.length?S.notes.map((n,i)=>`<div class="card"><b>${esc(n.t)}</b> <small class="mu">${esc(n.d)}</small><div class="res">${esc(n.x)}</div><div class="row" style="margin-top:8px"><button class="btn ghost sm" data-ns="${i}">🔊</button><button class="btn danger sm" data-nd="${i}">✕</button></div></div>`).join(""):"<p class='mu'>Studio-র Save note দিয়ে নোট রাখুন।</p>";
 $$("#bkNotes [data-ns]").forEach(b=>b.onclick=()=>speakOnly(S.notes[+b.dataset.ns].x.slice(0,800)));
 $$("#bkNotes [data-nd]").forEach(b=>b.onclick=()=>{S.notes.splice(+b.dataset.nd,1);save();renderBook();sync()})}
// --- Backup ---
$("#bkCopy").onclick=()=>{const s=JSON.stringify({v:3,S});$("#bkText").value=s;navigator.clipboard?navigator.clipboard.writeText(s).then(()=>toast("Copied"),()=>toast("Select & copy manually")):toast("Select & copy manually")};
$("#bkRestore").onclick=()=>{try{const o=JSON.parse($("#bkText").value.trim());if(!o||!o.S||typeof o.S!=="object")throw 0;Object.assign(S,o.S);save();i18n();toast("Restored ✓");go("home");sync()}catch(e){toast("Invalid backup • ব্যাকআপ সঠিক নয়")}};
// ---- start (kept last so every module is initialised) ----
i18n();go(S.done?"home":"onb");if(S.done)sync();
