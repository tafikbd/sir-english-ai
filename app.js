/* Sir English AI — Complete Final Frontend */
(() => {
'use strict';

const DEF_API = 'https://sir-english-ai.onrender.com';
const LS = {
  get(k,d=null){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,v)}catch(e){}},
  del(k){try{localStorage.removeItem(k)}catch(e){}},
  json(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
};
const API = (LS.get('sir.apiBase') || DEF_API).replace(/\/+$/, '');
const tg = (window.Telegram && window.Telegram.WebApp) || null;
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const LEVELS = ['A1','A2','B1','B2','C1','C2'];
const ORDER = {A1:1,A2:2,B1:3,B2:4,C1:5,C2:6};
const utcDay = d => (d||new Date()).toISOString().slice(0,10);
const tgUser = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || null;

const S = {
  lang: LS.get('sir.lang') || ((tgUser && tgUser.language_code === 'bn') ? 'bn' : 'en'),
  auth: null, token: LS.get('sir.session'), uid: '', route: 'home', last: {}, health: null, online: 'wait',
  user: { profile:{}, data:{}, mistakes:[], events:[] },
  plan: null, report: null, quizState: null, placementState: null, pitchState: null, lastGrammar: null,
  pitchStream: null, pitchTimer: null, vocabDeck: 'Everyday English',
  aiChat: [], aiChatBusy: false, aiRec: null, aiStream: null
};
const L = (en,bn) => S.lang === 'bn' ? bn : en;
const D = () => S.user.data || {};
const P = () => S.user.profile || {};
const level = () => LEVELS.includes(P().level) ? P().level : 'A1';
const views = {};
let C = null;

const extraCss = document.createElement('style');
extraCss.textContent = `
.opt{display:flex;justify-content:space-between;align-items:center;gap:8px}
.opt .mk{font-weight:700;font-size:.85rem;white-space:nowrap}
.rev-box{border-left:3px solid var(--v);padding:8px 12px;margin:8px 0;background:rgba(255,255,255,.04);border-radius:10px;font-size:.88rem;line-height:1.55}
.rev-box .bn{color:#c9d0f5;margin-top:4px}
.del-line{color:#ffb4c0;text-decoration:line-through}
.ins-line{color:#a7f3d0;font-weight:700}
.live-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:99px;background:rgba(52,211,153,.18);border:1px solid rgba(52,211,153,.5);color:#a7f3d0;font-size:.75rem;font-weight:700}
.chat-box{display:flex;flex-direction:column;gap:8px;min-height:180px;max-height:42vh;overflow-y:auto;padding:10px;border:1px solid var(--line);border-radius:15px;background:rgba(0,0,0,.18);margin:10px 0}
.bub{max-width:88%;padding:9px 12px;border-radius:15px;font-size:.92rem;line-height:1.45}
.bub.u{align-self:flex-end;background:linear-gradient(135deg,#6a5af0,#5b7cff);color:#fff}
.bub.a{align-self:flex-start;background:rgba(255,255,255,.1);border:1px solid var(--line)}
.bub .bn{display:block;margin-top:4px;font-size:.82rem;color:#c9d0f5}
.file-row{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
`;
document.head.appendChild(extraCss);

const ICON = {
  mic:'<svg class="i" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>',
  micoff:'<svg class="i" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8M3 3l18 18"/></svg>',
  send:'<svg class="i" viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
  vol:'<svg class="i" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>',
  stop:'<svg class="i" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  phone:'<svg class="i" viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  pen:'<svg class="i" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  card:'<svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
  quiz:'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/></svg>',
  flag:'<svg class="i" viewBox="0 0 24 24"><path d="M4 22V4M4 4h13l-2 4 2 4H4"/></svg>',
  file:'<svg class="i" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"/></svg>'
};

function toast(msg,type,ms){
  const box = $('#toasts'); if(!box) return;
  const el = document.createElement('div'); el.className = 'toast '+(type||'info'); el.textContent = msg; box.appendChild(el);
  while(box.children.length>3) box.firstChild.remove();
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),260)}, ms||3800);
}
const spin = () => `<div class="spin-box"><span class="spin"></span><span>${L('Loading…','লোড হচ্ছে…')}</span></div>`;
const errBox = (e,act) => `<div class="err"><span>${esc(e&&e.message||e||L('Something went wrong','কিছু ভুল হয়েছে'))}</span><button class="btn sm" data-act="${act||'retry'}">${L('Retry','আবার')}</button></div>`;
const empty = (title,msg,btn) => `<div class="empty"><b>${esc(title)}</b>${esc(msg||'')}${btn||''}</div>`;

function closeModal(){const m=$('#modal');m.classList.remove('open');m.innerHTML=''}
function modal(o){
  const m=$('#modal');
  m.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-h"><b>${esc(o.title||'')}</b><button class="x" type="button">✕</button></div><div class="sheet-b">${o.html||''}</div><div class="sheet-f"></div></div>`;
  const f=$('.sheet-f',m);
  (o.actions||[]).forEach(a=>{
    const b=document.createElement('button');b.type='button';b.className='btn '+(a.cls||'');b.textContent=a.label;
    b.onclick=async()=>{if(b.classList.contains('loading'))return;b.classList.add('loading');try{const keep=await a.run?.(m);if(!keep)closeModal()}catch(e){toast(e.message||String(e),'err')}finally{b.classList.remove('loading')}};
    f.appendChild(b);
  });
  if(!(o.actions||[]).length)f.remove();
  $('.x',m).onclick=()=>{closeModal();o.onClose&&o.onClose()};
  m.onclick=e=>{if(e.target===m){closeModal();o.onClose&&o.onClose()}};
  m.classList.add('open');return m;
}
async function busy(el,fn){
  if(el&&el.classList.contains('loading'))return;
  if(el){el.classList.add('loading');el.disabled=true}
  try{return await fn()}catch(e){toast(e.message||String(e),'err',5200)}
  finally{if(el){el.classList.remove('loading');el.disabled=false}}
}
function md(src){
  const lines=String(src||'').replace(/\r/g,'').split('\n');let out='',list='';
  const close=()=>{if(list){out+=`</${list}>`;list=''}};
  const inl=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<b>$1</b>');
  for(const raw of lines){
    const l=raw.trim();if(!l){close();continue}
    let m;
    if((m=l.match(/^#{1,6}\s+(.*)$/))){close();out+=`<h4>${inl(m[1])}</h4>`}
    else if((m=l.match(/^[-*•]\s+(.*)$/))){if(list!=='ul'){close();out+='<ul>';list='ul'}out+=`<li>${inl(m[1])}</li>`}
    else if((m=l.match(/^\d+[.)]\s+(.*)$/))){if(list!=='ol'){close();out+='<ol>';list='ol'}out+=`<li>${inl(m[1])}</li>`}
    else{close();out+=`<p>${inl(l)}</p>`}
  }
  close();return out||'<p>—</p>';
}
function fmt(v){
  if(v==null||v==='')return '';
  if(Array.isArray(v))return '<ul>'+v.map(x=>`<li>${fmt(x)}</li>`).join('')+'</ul>';
  if(typeof v==='object')return '<ul>'+Object.entries(v).map(([k,x])=>`<li><b>${esc(k)}</b>: ${fmt(x)}</li>`).join('')+'</ul>';
  return esc(v).replace(/\n/g,'<br>');
}
const cleanSpeech = t => String(t||'').replace(/[*_`#>]/g,'').replace(/\s+/g,' ').trim();

class ApiError extends Error{constructor(m,s,c){super(m);this.status=s;this.code=c}}
let reauthing=null;
async function newSession(){
  const j=await api('/api/session',{method:'POST',body:{},timeout:60000,retry:false,noauth:true});
  S.token=j.session_token;S.uid=j.user_id;LS.set('sir.session',S.token);
}
function reauth(){
  if(reauthing)return reauthing;
  reauthing=(async()=>{try{if(S.auth==='tg')S.auth='web';S.token=null;LS.del('sir.session');await newSession();return true}catch(e){return false}finally{setTimeout(()=>{reauthing=null},50)}})();
  return reauthing;
}
async function api(path,o){
  o=o||{};
  const method=o.method||((o.body!==undefined||o.form)?'POST':'GET');
  const headers={};
  if(!o.noauth){if(S.auth==='tg'&&tg&&tg.initData)headers['X-Telegram-Init-Data']=tg.initData;else if(S.token)headers['X-Session-Token']=S.token}
  if(o.headers)Object.assign(headers,o.headers);
  let body;
  if(o.form)body=o.form;
  else if(o.body!==undefined){body=JSON.stringify(o.body);headers['Content-Type']='application/json'}
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),o.timeout||30000);
  let res;
  try{res=await fetch(API+path,{method,headers,body,signal:ctl.signal,cache:'no-store'})}
  catch(e){clearTimeout(tm);throw new ApiError(e&&e.name==='AbortError'?L('Server taking too long (waking up). Try again in a few seconds.','সার্ভার জাগতে দেরি হচ্ছে। কয়েক সেকেন্ড পর চেষ্টা করুন।'):L('Cannot reach server. Check internet.','সার্ভারে পৌঁছানো যাচ্ছে না।'),0)}
  clearTimeout(tm);
  if(!res.ok){
    let j={};try{j=await res.json()}catch(e){}
    const msg=j.error||j.detail||('HTTP '+res.status);
    const authFail=j.code==='session_expired'||j.code==='bad_init_data'||j.code==='no_session'||res.status===401||(res.status===403&&/initData/i.test(msg));
    if(authFail&&o.retry!==false&&!o.noauth&&path!=='/api/session'){if(await reauth())return api(path,Object.assign({},o,{retry:false}))}
    throw new ApiError(String(msg)+(j.detail&&j.error?' — '+j.detail:''),res.status,j.code);
  }
  if(o.raw)return res;
  try{return await res.json()}catch(e){return {}}
}

function cacheUser(){LS.set('sir.cache',JSON.stringify({uid:S.uid,user:S.user,t:Date.now()}))}
async function loadUser(){
  const j=await api('/api/user/load',{timeout:60000});
  S.uid=j.user_id||S.uid;
  S.user={profile:j.profile||{},data:j.data||{},mistakes:j.mistakes||[],events:j.events||[]};
  cacheUser();return j;
}
async function refreshStats(){
  try{await loadUser()}catch(e){return}
  if(!C&&['home','progress','profile'].includes(S.route))render();
}
async function saveProfile(p){
  S.user.profile=Object.assign({},P(),p);cacheUser();
  const pr=P();
  await api('/api/user/profile',{body:{name:pr.name||'',level:pr.level||'A1',goal:pr.goal||'',daily_goal:+pr.daily_goal||10,language:pr.language||S.lang,voice_speed:pr.voice_speed||'normal'}});
}
async function saveMistake(m){
  const rec={id:uid(),original:m.original||'',corrected:m.corrected||'',natural:m.natural||'',professional:m.professional||'',bangla:m.bangla||'',rule:m.rule||''};
  await api('/api/mistakes',{body:rec});
  S.user.mistakes.unshift(Object.assign({created_at:new Date().toISOString()},rec));cacheUser();return rec;
}

const Aud = {
  ctx:null,src:null,el:null,cache:new Map(),_done:null,_un:false,
  unlock(){
    try{
      if(!this.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)this.ctx=new AC()}
      if(this.ctx&&this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
      if(this.ctx&&!this._un){const b=this.ctx.createBuffer(1,1,22050),s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.ctx.destination);s.start(0);this._un=true}
    }catch(e){}
  },
  stop(){
    try{if(this.src){this.src.onended=null;this.src.stop()}}catch(e){}
    this.src=null;
    if(this.el){try{this.el.pause()}catch(e){}this.el=null}
    try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}
    const d=this._done;this._done=null;if(d)d();
  },
  rate(){const v=P().voice_speed;return v==='slow'?'-15%':v==='fast'?'+15%':'+0%'},
  async fetchAudio(text){
    const key=this.rate()+'|'+text;
    if(this.cache.has(key))return this.cache.get(key).slice(0);
    const res=await api('/api/tts',{body:{text,rate:this.rate()},raw:true,timeout:60000});
    const ab=await res.arrayBuffer();
    if(!ab.byteLength)throw new Error('Empty audio');
    if(this.cache.size>24)this.cache.delete(this.cache.keys().next().value);
    this.cache.set(key,ab.slice(0));return ab;
  },
  decode(ab){return new Promise((res,rej)=>{try{const p=this.ctx.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)}catch(e){rej(e)}})},
  playBuf(buf){
    return new Promise((resolve,reject)=>{
      try{
        if(this.ctx.state!=='running'){reject(new Error('suspended'));return}
        const s=this.ctx.createBufferSource();s.buffer=buf;s.connect(this.ctx.destination);this.src=s;this._done=resolve;
        s.onended=()=>{if(this.src===s)this.src=null;const d=this._done;this._done=null;if(d)d()};
        s.start(0);
      }catch(e){reject(e)}
    });
  },
  playEl(ab){
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(new Blob([ab],{type:'audio/mpeg'}));
      const el=new Audio(url);this.el=el;this._done=resolve;
      const end=()=>{URL.revokeObjectURL(url);if(this.el===el)this.el=null;const d=this._done;this._done=null;if(d)d()};
      el.onended=end;el.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('audio error'))};
      el.play().catch(e=>{URL.revokeObjectURL(url);reject(e)});
    });
  },
  synth(text){
    return new Promise((resolve,reject)=>{
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){reject(new Error('no synth'));return}
      const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=P().voice_speed==='slow'?.85:P().voice_speed==='fast'?1.15:1;
      this._done=resolve;u.onend=()=>{const d=this._done;this._done=null;if(d)d()};u.onerror=()=>reject(new Error('synth error'));
      speechSynthesis.speak(u);
    });
  },
  async speak(text){
    text=cleanSpeech(text).slice(0,1100);if(!text)return;
    this.unlock();this.stop();
    let ab=null;try{ab=await this.fetchAudio(text)}catch(e){ab=null}
    if(ab){
      try{if(!this.ctx)this.unlock();if(this.ctx)await this.ctx.resume();const buf=await this.decode(ab.slice(0));await this.playBuf(buf);return}catch(e){}
      try{await this.playEl(ab);return}catch(e){}
    }
    try{await this.synth(text);return}catch(e){}
    toast(L('Audio blocked. Tap screen and try speaker again.','অডিও ব্লক হয়েছে। স্ক্রিনে ট্যাপ করে আবার চাপুন।'),'err',5000);
  }
};
['pointerdown','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,()=>Aud.unlock(),{passive:true,capture:true}));

function pickMime(){
  if(typeof MediaRecorder==='undefined'||!MediaRecorder.isTypeSupported)return '';
  return ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t))||'';
}
const extOf=t=>/mp4|aac|m4a/.test(t||'')?'mp4':/ogg/.test(t||'')?'ogg':'webm';
const micSupported=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&typeof MediaRecorder!=='undefined');
const getMic=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
function micError(e){
  const n=e&&e.name;
  if(n==='NotAllowedError'||n==='SecurityError')return L('Microphone permission denied. Allow mic in Telegram settings.','মাইক্রোফোনের অনুমতি দিন।');
  if(n==='NotFoundError')return L('No microphone found. Type instead.','মাইক নেই। টাইপ করুন।');
  return L('Could not start microphone. Type instead.','মাইক চালু হয়নি। টাইপ করুন।');
}
function makeRec(stream){
  const mime=pickMime();
  const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
  const ch=[];mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  const t0=Date.now();
  return {start(){mr.start(250)},
    stop(){return new Promise(res=>{
      const fin=()=>res({blob:new Blob(ch,{type:mr.mimeType||mime||'audio/webm'}),ms:Date.now()-t0});
      mr.onstop=fin;try{if(mr.state!=='inactive')mr.stop();else fin()}catch(e){fin()}
    })}};
}
async function transcribe(blob){
  const f=new FormData();f.append('file',blob,'audio.'+extOf(blob.type));
  const j=await api('/api/ai/transcribe',{form:f,timeout:60000});
  return String(j.text||'').trim();
}

/* Navigation — 5 tabs: Home, Maya(Speaking), Learn(Courses/AI Chat/Listening), Practice(Grammar/Vocab/Quiz/Pitch/Mistakes), Me */
const GROUPS = {
  home:['home'],
  maya:['maya'],
  learn:['academy','ai_chat','listening','lab'],
  practice:['grammar','vocab','quiz','pitch','mistakes'],
  me:['progress','leaders','profile']
};
const DEFAULT_ROUTE = {home:'home',maya:'maya',learn:'academy',practice:'grammar',me:'progress'};
const TITLES = {
  academy:['Courses A1–C2','কোর্স A1–C2'],
  ai_chat:['AI Chat (Voice/PDF/Image)','AI চ্যাট (ভয়েস/PDF/ছবি)'],
  listening:['Listening','লিসেনিং'],
  lab:['Learning Lab','ল্যাব'],
  grammar:['Grammar','গ্রামার'],
  vocab:['Vocabulary','ভোকাবুলারি'],
  quiz:['Quiz','কুইজ'],
  pitch:['60-sec Pitch','পিচ'],
  mistakes:['Mistakes','ভুল']
};
const groupOf = r => Object.keys(GROUPS).find(g => GROUPS[g].includes(r)) || 'home';

function go(route){
  if(C&&C.active){toast(L('End the call first.','আগে কল শেষ করুন।'));return}
  if(!views[route])return;
  S.route=route;render();
}
function render(){
  const r=S.route,v=views[r];if(!v)return;
  const app=$('#app');
  app.classList.toggle('onboarding',r==='onboarding');
  app.classList.toggle('in-call',!!(C&&C.active)&&r==='maya');
  const g=groupOf(r);S.last[g]=r;
  $$('#nav [data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===g));
  const grp=GROUPS[g]||[];
  const tabs=grp.length>1
    ? `<div class="tabs" role="tablist">${grp.map(k=>`<button type="button" class="tab ${k===r?'on':''}" role="tab" data-act="go" data-to="${k}">${esc(L(TITLES[k][0],TITLES[k][1]))}</button>`).join('')}</div>`
    : '';
  const view=$('#view');
  view.innerHTML=(r==='onboarding'?'':tabs)+`<div class="screen" id="screen">${v.html()}</div>`;
  view.scrollTop=0;
  try{v.mount&&v.mount()}catch(e){console.error(e)}
  const on=$('.tab.on',view);if(on&&on.scrollIntoView)on.scrollIntoView({inline:'center',block:'nearest'});
}
function applyStatic(){
  $$('[data-bn]').forEach(e=>{e.textContent=S.lang==='bn'?e.dataset.bn:e.dataset.en});
  const lb=$('#langbtn');if(lb)lb.textContent=S.lang==='bn'?'EN':'বাংলা';
  document.documentElement.lang=S.lang;
  setOnline(S.online||'wait');
}
function setOnline(st){
  S.online=st;const b=$('#status');if(!b)return;
  b.className='status '+st;
  const sp=$('span',b);
  if(sp)sp.textContent=st==='ok'?L('Online','অনলাইন'):st==='bad'?L('Offline · tap','অফলাইন · ট্যাপ'):L('Connecting…','সংযোগ হচ্ছে…');
}
async function checkHealth(){
  setOnline('wait');
  try{S.health=await api('/api/health',{noauth:true,timeout:60000,retry:false});setOnline('ok');return true}
  catch(e){setOnline('bad');return false}
}
function setViewport(){
  const h=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;
  document.documentElement.style.setProperty('--app-h',Math.round(h)+'px');
}

/* ================= ONBOARDING ================= */
views.onboarding = {
  html(){
    return `<div class="ob">
      <h1>${L('Welcome to Sir English AI','স্যার ইংরেজি এআই-তে স্বাগতম')}</h1>
      <p class="mu">${L('Set your goal and daily practice time.','আপনার লক্ষ্য ও দৈনিক সময় ঠিক করুন।')}</p>
      <label class="lb">${L('Your learning goal','শেখার লক্ষ্য')}</label>
      <select id="ob-goal">
        <option value="General English">${L('General English','সাধারণ ইংরেজি')}</option>
        <option value="IELTS">IELTS</option>
        <option value="Study abroad">${L('Study abroad','বিদেশে পড়া')}</option>
        <option value="Career communication">${L('Career communication','ক্যারিয়ার যোগাযোগ')}</option>
        <option value="Everyday conversation">${L('Everyday conversation','দৈনন্দিন কথোপকথন')}</option>
      </select>
      <label class="lb">${L('Daily goal','দৈনিক লক্ষ্য')}</label>
      <select id="ob-daily"><option value="5">5 ${L('min','মিনিট')}</option><option value="10" selected>10 ${L('min','মিনিট')}</option><option value="20">20 ${L('min','মিনিট')}</option></select>
      <label class="lb">${L('Current English level','বর্তমান লেভেল')}</label>
      <select id="ob-level">${LEVELS.map(l=>`<option value="${l}" ${l==='A1'?'selected':''}>${l}</option>`).join('')}</select>
      <label class="lb">${L('Your name (optional)','আপনার নাম (ঐচ্ছিক)')}</label>
      <input id="ob-name" type="text" maxlength="60" value="${esc(P().name||'')}">
      <button class="btn primary block" style="margin-top:16px" data-act="finishOnboard">${L('Start learning','শেখা শুরু করুন')}</button>
    </div>`;
  }
};

/* ================= HOME ================= */
const QA=[['grammar',ICON.pen,'Grammar','গ্রামার'],['vocab',ICON.card,'Vocabulary','ভোকাবুলারি'],['listening',ICON.vol,'Listening','লিসেনিং'],['quiz',ICON.quiz,'Quiz','কুইজ'],['ai_chat',ICON.file,'AI Chat & Docs','AI চ্যাট ও ডকুমেন্ট'],['pitch',ICON.mic,'Pitch','পিচ']];
const PLAN_BN={vocab:'ভোকাবুলারি রিভিউ',grammar:'গ্রামার মিনি-লেসন',speaking:'কোচ মায়ার সাথে কথা বলুন',reading:'পড়ুন ও সারাংশ লিখুন'};
const PLAN_EN={vocab:'Vocabulary review',grammar:'Grammar mini-lesson',speaking:'Speak with Coach Maya',reading:'Read and summarise'};
const PLAN_GO={vocab:'vocab',grammar:'grammar',speaking:'maya',reading:'listening'};
function dailyGoal(){return +P().daily_goal||+D().daily_goal||10}
function planHTML(j){
  const done=j.completed||[],tasks=j.tasks||[];
  return tasks.map(t=>{
    const ok=done.includes(t.id);
    return `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)">
      <button class="ck ${ok?'on':''}" data-act="planDone" data-id="${esc(t.id)}">${ok?'✓':''}</button>
      <div class="grow"><div style="${ok?'text-decoration:line-through;opacity:.6':''}">${esc(S.lang==='bn'?(PLAN_BN[t.id]||t.title):(PLAN_EN[t.id]||t.title))}</div><small class="mu">${t.minutes} ${L('min','মিনিট')}</small></div>
      <button class="btn sm" data-act="go" data-to="${PLAN_GO[t.id]||'home'}">${L('Go','যান')}</button>
    </div>`;
  }).join('');
}
views.home={
  html(){
    const d=D(),p=P(),goal=dailyGoal();
    const tm=d.today_date===utcDay()?(+d.today_minutes||0):0;
    const pct=Math.min(100,Math.round(tm/goal*100));
    const yd=utcDay(new Date(Date.now()-864e5));
    const streak=(d.last_practice_date===utcDay()||d.last_practice_date===yd)?(+d.streak||0):0;
    return `<section class="card glow">
      <div class="hero-t"><div class="orb sm" data-s="ready">M</div><div><h1>${p.name?esc(L('Hi, ','হাই, ')+p.name):L('Welcome back','স্বাগতম')}</h1><p class="mu">${L('Practise speaking every day with Coach Maya.','কোচ মায়ার সাথে প্রতিদিন কথা বলুন।')}</p></div></div>
      <button class="btn primary block" data-act="go" data-to="maya">${ICON.phone}<span>${L('Start Live Talk with Coach Maya','কোচ মায়ার সাথে লাইভ কথা বলুন')}</span></button>
    </section>
    <div class="grid2">
      <div class="stat"><span class="k">${L('CEFR level','CEFR লেভেল')}</span><b class="v">${level()}</b></div>
      <div class="stat"><span class="k">XP</span><b class="v">${+d.xp||0}</b></div>
      <div class="stat"><span class="k">${L('Streak','স্ট্রিক')}</span><b class="v">${streak}<small> ${L('days','দিন')}</small></b></div>
      <div class="stat"><span class="k">${L('Minutes today','আজকের মিনিট')}</span><b class="v">${tm}<small>/${goal}</small></b><div class="bar"><i style="width:${pct}%"></i></div></div>
    </div>
    <div class="sec-h"><h2>${L("Today's plan",'আজকের পরিকল্পনা')}</h2></div>
    <div class="card" id="plan">${S.plan?planHTML(S.plan):spin()}</div>
    <div class="sec-h"><h2>${L('All Skills','সব স্কিল')}</h2></div>
    <div class="grid3 qa">${QA.map(q=>`<button type="button" data-act="go" data-to="${q[0]}">${q[1]}<span>${L(q[2],q[3])}</span></button>`).join('')}</div>`;
  },
  async mount(){
    try{
      const j=await api('/api/study-plan',{body:{daily_goal:dailyGoal()},timeout:45000});
      S.plan=j;const e2=$('#plan');if(e2&&S.route==='home')e2.innerHTML=planHTML(j);
    }catch(e){}
  }
};

/* ================= COACH MAYA (LIVE SPEAKING) ================= */
const SCEN=[['General conversation','সাধারণ কথোপকথন','A1'],['Daily Conversation','দৈনন্দিন কথোপকথন','A1'],['Restaurant','রেস্টুরেন্ট','A1'],['Job Interview','জব ইন্টারভিউ','A2'],['IELTS Speaking','IELTS স্পিকিং','B1'],['Negotiation','নেগোশিয়েশন','B2'],['Startup Pitch','স্টার্টআপ পিচ','B2']];
const PERSONAS=[['friendly','Friendly teacher','বন্ধুসুলভ শিক্ষক'],['strict','Strict teacher','কড়া শিক্ষক'],['partner','Conversation partner','কথোপকথনের সঙ্গী'],['interviewer','Interviewer','ইন্টারভিউয়ার']];
const callPrefs=()=>Object.assign({level:level(),scenario:'General conversation',lang:S.lang,persona:'friendly'},LS.json('sir.call',{}));
const scenOpts=(lv,sel)=>SCEN.map(s=>{const lock=ORDER[lv]<ORDER[s[2]];return `<option value="${s[0]}" ${s[0]===sel?'selected':''}>${lock?'🔒 ':''}${esc(L(s[0],s[1]))}${lock?' ('+s[2]+'+)':''}</option>`}).join('');
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};

function setupHTML(){
  const p=callPrefs();
  return `<div class="card glow">
    <div class="hero-t"><div class="orb" data-s="ready">M</div><div><h1>Coach Maya — Speaking</h1><p class="mu">${L('Direct Live Call: just speak naturally; Maya listens, replies by voice, and listens again automatically.','সরাসরি লাইভ কল: স্বাভাবিকভাবে বলুন; মায়া শুনবে, ভয়েসে উত্তর দেবে, আবার নিজে থেকেই শুনবে।')}</p></div></div>
    <label class="lb" for="cs-level">${L('Your level','লেভেল')}</label>
    <select id="cs-level" data-chg="setupLevel">${LEVELS.map(l=>`<option ${l===p.level?'selected':''}>${l}</option>`).join('')}</select>
    <label class="lb" for="cs-scen">${L('Topic / scenario','বিষয় / পরিস্থিতি')}</label>
    <select id="cs-scen">${scenOpts(p.level,p.scenario)}</select>
    <label class="lb" for="cs-lang">${L('Explanations in','ব্যাখ্যার ভাষা')}</label>
    <select id="cs-lang"><option value="bn" ${p.lang==='bn'?'selected':''}>বাংলা</option><option value="en" ${p.lang==='en'?'selected':''}>English</option></select>
    <label class="lb" for="cs-persona">${L('Teacher style','শিক্ষকের ধরন')}</label>
    <select id="cs-persona">${PERSONAS.map(x=>`<option value="${x[0]}" ${x[0]===p.persona?'selected':''}>${esc(L(x[1],x[2]))}</option>`).join('')}</select>
    <button class="btn primary block" data-act="startCall" style="margin-top:10px">${ICON.phone}<span>${L('Start Live Call','লাইভ কল শুরু করুন')}</span></button>
    <p class="note">${L('Allow microphone once. Speak naturally—Maya will reply aloud automatically.','একবার মাইক অনুমতি দিন। স্বাভাবিকভাবে বলুন—মায়া নিজেই জোরে উত্তর দেবে।')}</p>
  </div>`;
}
function callHTML(){
  return `<div class="call">
    <div class="call-top"><div class="orb" id="orb" data-s="ready">M</div><div class="tx"><div class="call-st" id="cst">${L('Connecting…','সংযোগ হচ্ছে…')}</div><div class="mu sm">${esc(L(C.scenario,(SCEN.find(s=>s[0]===C.scenario)||[])[1]||C.scenario))} · ${C.level} · <span class="live-pill">● LIVE</span></div></div><div class="timer" id="ctm">00:00</div></div>
    <div class="tr" id="tr"></div>
    <div class="call-in"><input id="ctext" type="text" enterkeyhint="send" autocomplete="off" placeholder="${L('Or type here…','অথবা এখানে লিখুন…')}"><button class="btn primary icon" data-act="sendText">${ICON.send}</button></div>
    <div class="call-sub"><span class="sm mu">${L('Live Auto-Listen ON','লাইভ অটো-লিসেন চালু')}</span><div class="vm"><i id="vm"></i></div></div>
    <div class="call-ctl">
      <button class="ctl" id="cmute" data-act="mute">${ICON.mic}</button>
      <div class="micwrap"><button class="mic" id="cmic" data-act="mic">${ICON.mic}</button><small id="cmcap">${L('Live listening — just speak','লাইভ শুনছি — বলুন')}</small></div>
      <button class="ctl end" data-act="endCall">${ICON.phone}</button>
    </div>
  </div>`;
}
function reportHTML(){
  const r=S.report;if(!r)return setupHTML();
  const sc=(l,v)=>`<div class="stat"><span class="k">${esc(l)}</span><b class="v">${v??'—'}</b></div>`;
  return `<div class="card glow"><h1>${L('Session report','রিপোর্ট')}</h1><p class="mu">${esc(r.topic||'')} · ${r.minutes||1} ${L('min','মিনিট')} · +${r.xp||0} XP</p></div>
  <div class="grid2">${sc(L('Overall','সামগ্রিক'),r.overall)}${sc(L('Fluency','সাবলীলতা'),r.fluency)}${sc(L('Grammar','গ্রামার'),r.grammar)}${sc(L('Vocabulary','ভোকাবুলারি'),r.vocab)}</div>
  ${r.mistake_original?`<div class="card"><h3>${L('Mistake correction','ভুল সংশোধন')}</h3>
    <div class="res-sec warn"><div class="k">${L('Original','আসল')}</div><del class="del-line">${esc(r.mistake_original)}</del></div>
    <div class="res-sec good"><div class="k">${L('Corrected','সংশোধিত')}</div><ins class="ins-line">${esc(r.mistake_corrected||'')}</ins></div>
    ${r.mistake_bangla?`<div class="rev-box"><div class="bn">🇧🇩 ${esc(r.mistake_bangla)}</div></div>`:''}
    <button class="btn sm" data-act="saveReportMistake">${L('Save mistake','ভুল সেভ')}</button></div>`:''}
  ${r.best_line?`<div class="card"><div class="res-sec good"><div class="k">${L('Best line','সেরা বাক্য')}</div><b>${esc(r.best_line)}</b></div></div>`:''}
  ${r.next_step?`<div class="card"><div class="k mu">${L('Next step','পরবর্তী ধাপ')}</div><p>${esc(r.next_step)}</p></div>`:''}
  <div class="row"><button class="btn primary grow" data-act="backToSetup">${L('Practice again','আবার')}</button><button class="btn grow" data-act="go" data-to="home">${L('Home','হোম')}</button></div>`;
}
views.maya={html(){return C&&C.active?callHTML():(S.report?reportHTML():setupHTML())}};

const STATUS={connecting:['Connecting…','সংযোগ হচ্ছে…'],ready:['Ready — Live listening','প্রস্তুত — লাইভ শুনছি'],listening:['Live listening… speak now','লাইভ শুনছি… বলুন'],hearing:['Hearing you…','শুনতে পাচ্ছি…'],recording:['Recording — tap to send','রেকর্ড হচ্ছে — ট্যাপ করুন'],transcribing:['Transcribing…','লেখায় রূপান্তর…'],thinking:['Thinking…','ভাবছি…'],speaking:['Maya speaking…','মায়া বলছে…'],muted:['Muted','মিউট']};
const idleStatus=()=>C.muted?'muted':'listening';
function setStatus(k){
  if(!C||!C.active)return;C.status=k;
  const st=$('#cst');if(st)st.textContent=L(STATUS[k][0],STATUS[k][1]);
  const orb=$('#orb');if(orb)orb.dataset.s=k;
  const mic=$('#cmic'),cap=$('#cmcap');
  if(mic){const rec=!!C.rec;mic.classList.toggle('rec',rec);mic.innerHTML=rec?ICON.stop:ICON.mic;mic.disabled=false}
  if(cap){
    if(C.rec)cap.textContent=L('Tap to send now','এখনই পাঠাতে ট্যাপ');
    else if(k==='speaking')cap.textContent=L('Maya speaking… talk to interrupt','মায়া বলছে… কথা বলে থামাতে পারেন');
    else cap.textContent=L('Live listening — just speak','লাইভ শুনছি — বলুন');
  }
}
function addBubble(role,d){
  const tr=$('#tr');if(!tr)return document.createElement('div');
  const el=document.createElement('div');
  if(role==='user'){el.className='b user';el.textContent=d.text}
  else if(role==='pending'){el.className='b ai pending';el.textContent=d.text}
  else if(role==='sys'){el.className='b sys';el.innerHTML=esc(d.text)+(d.retry?`<div style="margin-top:8px"><button class="btn sm" data-act="retryStart">${L('Retry','আবার')}</button></div>`:'')}
  else{
    el.className='b ai';
    el.innerHTML=`<div>${esc(d.reply)}</div>${d.reply_bn&&C.lang==='bn'?`<div class="bn">${esc(d.reply_bn)}</div>`:''}${d.fix?`<div class="fix">✏ ${esc(d.fix)}</div>`:''}<button class="rp" type="button" data-act="say" data-text="${esc(d.reply)}">${ICON.vol}</button>`;
  }
  tr.appendChild(el);tr.scrollTop=tr.scrollHeight;return el;
}

/* Live engine */
let SR=null,srActive=false,srInterim='',srFinalTimer=null,vadRaf=0,vadAnalyser=null;
function stopLive(){
  cancelAnimationFrame(vadRaf);vadRaf=0;
  try{vadAnalyser&&vadAnalyser.disconnect()}catch(e){}vadAnalyser=null;
  if(SR&&srActive){try{SR.stop()}catch(e){}}
  srActive=false;srInterim='';
  if(srFinalTimer){clearTimeout(srFinalTimer);srFinalTimer=null}
  if(C&&C.rec){try{C.rec.stop()}catch(e){}C.rec=null}
}
function canListenNow(){return C&&C.active&&!C.muted&&!C.busy&&!C.aiSpeaking&&!C.rec}
function startNativeSR(){
  const AC=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!AC)return false;
  try{
    if(SR&&srActive)return true;
    SR=new AC();SR.lang='en-US';SR.continuous=true;SR.interimResults=true;SR.maxAlternatives=1;
    SR.onstart=()=>{srActive=true;setStatus('listening')};
    SR.onresult=e=>{
      if(!canListenNow()){srInterim='';return}
      let interim='',finalTxt='';
      for(let i=e.resultIndex;i<e.results.length;i++){
        const tr=e.results[i][0].transcript;
        if(e.results[i].isFinal)finalTxt+=tr+' ';else interim+=tr;
      }
      if(interim.trim()){
        srInterim=interim.trim();setStatus('hearing');
        const cap=$('#cmcap');if(cap)cap.textContent='🎙 '+srInterim.slice(-40);
        if(srFinalTimer)clearTimeout(srFinalTimer);
        srFinalTimer=setTimeout(()=>{
          const txt=srInterim.trim();srInterim='';
          if(txt&&canListenNow())sendLiveText(txt);
        },1100);
      }
      if(finalTxt.trim()){
        if(srFinalTimer){clearTimeout(srFinalTimer);srFinalTimer=null}
        const txt=finalTxt.trim();srInterim='';
        if(canListenNow()&&txt.length>1)sendLiveText(txt);
      }
    };
    SR.onerror=e=>{
      srActive=false;
      if(e.error==='not-allowed'||e.error==='service-not-allowed'){toast(L('Microphone blocked. Allow mic or type below.','মাইক ব্লক। অনুমতি দিন বা টাইপ করুন।'),'err');return}
      if(C&&C.active&&!C.muted&&!C.aiSpeaking)setTimeout(()=>{if(C&&C.active&&canListenNow())startNativeSR()},700);
    };
    SR.onend=()=>{
      srActive=false;
      if(C&&C.active&&!C.muted&&!C.aiSpeaking&&!C.busy)setTimeout(()=>{if(C&&C.active&&canListenNow())startNativeSR()},350);
    };
    SR.start();return true;
  }catch(e){return false}
}
async function startVADFallback(){
  stopLive();if(!C||!C.active||C.muted||!C.stream)return;
  try{
    if(!Aud.ctx)Aud.unlock();
    if(Aud.ctx.state!=='running')await Aud.ctx.resume();
    const src=Aud.ctx.createMediaStreamSource(C.stream);
    vadAnalyser=Aud.ctx.createAnalyser();vadAnalyser.fftSize=1024;src.connect(vadAnalyser);
    const arr=new Uint8Array(vadAnalyser.fftSize);
    let active=false,silenceAt=0;
    const vm=$('#vm');
    const loop=()=>{
      if(!C||!C.active||C.muted||!vadAnalyser)return;
      vadAnalyser.getByteTimeDomainData(arr);
      let sum=0;for(let i=0;i<arr.length;i++){const v=(arr[i]-128)/128;sum+=v*v}
      const rms=Math.sqrt(sum/arr.length);
      if(vm)$('i',vm).style.width=Math.min(100,Math.round(rms*450))+'%';
      const canListen=!C.aiSpeaking&&!C.busy&&!C.rec;
      if(canListen&&rms>0.025){
        silenceAt=0;
        if(!active){active=true;try{C.rec=makeRec(C.stream);C.rec.start();setStatus('hearing')}catch(e){}}
      }else if(active){
        if(!silenceAt)silenceAt=Date.now();
        if(Date.now()-silenceAt>900&&C.rec){
          active=false;silenceAt=0;
          const rec=C.rec;C.rec=null;
          rec.stop().then(async({blob})=>{
            if(!C||!C.active)return;
            if(blob.size<800){setStatus(idleStatus());return}
            setStatus('transcribing');
            try{const txt=await transcribe(blob);if(txt)await sendLiveText(txt);else setStatus(idleStatus())}
            catch(err){toast(err.message||L('Transcription failed','ট্রান্সক্রিপশন ব্যর্থ'),'err');setStatus(idleStatus())}
          });
        }
      }
      vadRaf=requestAnimationFrame(loop);
    };
    loop();
  }catch(e){console.warn('VAD',e)}
}
function startLiveListening(){
  if(!C||!C.active||C.muted||C.aiSpeaking||C.busy)return;
  setStatus('listening');
  if(startNativeSR())return;
  if(C.stream)startVADFallback();
}
let liveDebounce=false;
async function sendLiveText(text){
  text=String(text||'').trim();
  if(!text||!C||!C.active||C.busy||liveDebounce)return;
  liveDebounce=true;stopLive();
  try{await callChat(text)}finally{liveDebounce=false}
}
async function callChat(text,isStart=false){
  if(!C||!C.active)return;
  if(C.busy&&!isStart)return;
  C.busy=true;Aud.stop();C.aiSpeaking=false;stopLive();
  if(!isStart){addBubble('user',{text});C.hist.push({role:'user',text});C.log.push({role:'user',text})}
  setStatus('thinking');
  const pend=addBubble('pending',{text:L('Maya is thinking…','মায়া ভাবছে…')});
  try{
    const res=await api('/api/ai/chat',{
      body:{message:text,level:C.level,track:P().goal||'General',scenario:C.scenario,persona:C.persona,lang:C.lang,history:C.hist.slice(-10)},
      timeout:60000
    });
    pend.remove();
    const reply=String(res.reply||''),reply_bn=String(res.reply_bn||''),fix=String(res.fix||'');
    addBubble('ai',{reply,reply_bn,fix});
    C.hist.push({role:'assistant',text:reply});
    C.log.push({role:'ai',text:reply,reply_bn,fix});
    C.busy=false;
    if(reply){C.aiSpeaking=true;setStatus('speaking');Aud.unlock();await Aud.speak(reply);C.aiSpeaking=false}
    if(C.active){setStatus(idleStatus());if(!C.muted)startLiveListening()}
  }catch(e){
    pend.remove();C.busy=false;
    addBubble('sys',{text:e.message||L('Request failed','রিকোয়েস্ট ব্যর্থ'),retry:true});
    setStatus(C.active?idleStatus():'ready');
  }
}
async function ensureMic(){
  if(!C)return false;
  if(C.micOk&&C.stream)return true;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast(L('Microphone API unavailable. Type instead.','মাইক API নেই। টাইপ করুন।'),'info');return false}
  try{
    C.stream=await getMic();C.micOk=true;
    C.stream.getAudioTracks().forEach(t=>{t.enabled=!C.muted});
    Aud.unlock();if(Aud.ctx&&Aud.ctx.state!=='running'){try{await Aud.ctx.resume()}catch(e){}}
    return true;
  }catch(e){C.micOk=false;toast(micError(e),'err',5500);return false}
}
async function startCall(){
  const g=id=>$('#'+id);
  const pr={level:g('cs-level').value,scenario:g('cs-scen').value,lang:g('cs-lang').value,persona:g('cs-persona').value};
  const sc=SCEN.find(s=>s[0]===pr.scenario);
  if(sc&&ORDER[pr.level]<ORDER[sc[2]]){toast(L(`${sc[0]} unlocks at ${sc[2]}.`,`${sc[1]} ${sc[2]} থেকে খোলে।`),'err');return}
  LS.set('sir.call',JSON.stringify(pr));
  Aud.unlock();if(Aud.ctx&&Aud.ctx.state!=='running'){try{await Aud.ctx.resume()}catch(e){}}
  C={active:true,level:pr.level,scenario:pr.scenario,lang:pr.lang,persona:pr.persona,t0:Date.now(),log:[],hist:[],busy:false,aiSpeaking:false,muted:false,micOk:false,rec:null,stream:null,status:'connecting',timer:null};
  S.report=null;S.route='maya';
  try{tg&&tg.enableClosingConfirmation&&tg.enableClosingConfirmation()}catch(e){}
  render();
  C.timer=setInterval(()=>{const t=$('#ctm');if(t&&C)t.textContent=mmss((Date.now()-C.t0)/1000)},1000);
  setStatus('connecting');
  addBubble('sys',{text:L('Connecting to Coach Maya… Starting live microphone.','কোচ মায়ার সাথে সংযোগ হচ্ছে… লাইভ মাইক চালু হচ্ছে।')});
  await ensureMic();
  await callChat('__START__',true);
}
async function endCall(){
  if(!C)return;
  const c=C;C=null;c.active=false;
  clearInterval(c.timer);stopLive();Aud.stop();
  try{c.stream&&c.stream.getTracks().forEach(t=>t.stop())}catch(e){}
  try{tg&&tg.disableClosingConfirmation&&tg.disableClosingConfirmation()}catch(e){}
  const userLines=c.log.filter(x=>x.role==='user'&&x.text!=='__START__');
  const dur=Math.max(1,Math.round((Date.now()-c.t0)/60000));
  if(!userLines.length){S.report=null;render();toast(L('Call ended. No speech recorded.','কল শেষ। কথা রেকর্ড হয়নি।'),'info');return}
  S.route='maya';render();
  toast(L('Generating session report…','রিপোর্ট তৈরি হচ্ছে…'),'info',4000);
  let rep={overall:75,fluency:74,grammar:72,vocab:76,confidence:80,xp:10,mistake_original:'',mistake_corrected:'',mistake_bangla:'',best_line:'',next_step:L('Practice speaking 5 minutes daily.','প্রতিদিন ৫ মিনিট বলুন।')};
  try{rep=Object.assign(rep,await api('/api/ai/report',{body:{transcript:c.log.map(x=>({role:x.role==='user'?'user':'assistant',text:x.text}))},timeout:60000}))}catch(e){}
  rep.topic=c.scenario;rep.minutes=dur;
  try{
    const ev=await api('/api/events',{body:{event:'speaking_session',minutes:dur},timeout:30000});
    rep.xp=ev.xp_earned??rep.xp;const d=D();d.xp=(+d.xp||0)+(+ev.xp_earned||0);d.minutes=(+d.minutes||0)+dur;d.today_minutes=(+d.today_minutes||0)+dur;
  }catch(e){}
  S.report=rep;refreshStats();render();
}

/* ================= LEARN: COURSES A1-C2 ================= */
views.academy={
  html(){return `<div class="card"><p class="mu">${L('Select a CEFR level course below. Lessons are AI-generated with Bengali explanations.','নিচের লেভেল অনুযায়ী কোর্স বাছুন। লেসন AI দিয়ে বাংলা ব্যাখ্যাসহ তৈরি হবে।')}</p><div id="courses">${spin()}</div></div>`},
  async mount(){
    const box=$('#courses');
    try{
      const j=await api('/api/courses',{timeout:45000});
      const byLv={};LEVELS.forEach(l=>byLv[l]=[]);
      (j.courses||[]).forEach(c=>{(byLv[c.level]||(byLv[c.level]=[])).push(c)});
      box.innerHTML=LEVELS.map(lv=>{
        const list=byLv[lv]||[];
        return `<div style="margin-bottom:12px"><div class="row" style="margin:6px 0"><span class="chip">${lv}</span><small class="mu">${list.length} ${L('courses','কোর্স')}</small></div>
        ${list.map(c=>`<div class="li" data-act="openCourse" data-id="${esc(c.id)}" data-title="${esc(c.title)}" data-level="${esc(c.level)}"><div class="ic">${esc(c.level)}</div><div class="t"><b>${esc(c.title)}</b><small>${esc(c.description)}</small></div><span>›</span></div>`).join('')}</div>`;
      }).join('');
    }catch(e){box.innerHTML=errBox(e,'retryAcademy')}
  }
};

/* ================= LEARN: SEPARATE AI CHAT (VOICE / PDF / IMAGE / TEXT) ================= */
views.ai_chat={
  html(){
    const msgs=S.aiChat||[];
    return `<div class="card">
      <h1>${L('AI Chat & Media Assistant','AI চ্যাট ও মিডিয়া অ্যাসিস্ট্যান্ট')}</h1>
      <p class="mu">${L('Send voice, PDF, image or text. Coach Maya reads, explains in Bengali/English, and replies with voice.','ভয়েস, PDF, ছবি বা লেখা পাঠান। কোচ মায়া পড়ে বাংলা/ইংরেজিতে বুঝিয়ে ভয়েসে উত্তর দেবে।')}</p>
      <div class="chat-box" id="aiChatBox">
        ${msgs.length?msgs.map(m=>`<div class="bub ${m.role==='user'?'u':'a'}">${esc(m.text)}${m.bn?`<span class="bn">🇧🇩 ${esc(m.bn)}</span>`:''}</div>`).join(''):`<div class="mu sm" style="text-align:center;padding:16px">${L('No messages yet. Upload a PDF/image or record voice below.','এখনো বার্তা নেই। নিচে PDF/ছবি দিন বা ভয়েস রেকর্ড করুন।')}</div>`}
      </div>
      <div class="row">
        <input id="aiChatInput" type="text" placeholder="${L('Type your question…','প্রশ্ন লিখুন…')}" style="flex:1">
        <button class="btn primary icon" data-act="aiSendText">${ICON.send}</button>
      </div>
      <div class="file-row">
        <button class="btn sm ${S.aiRec?'danger':''}" data-act="aiMic">${S.aiRec?ICON.stop:ICON.mic} ${S.aiRec?L('Stop','থামুন'):L('Voice','ভয়েস')}</button>
        <label class="btn sm" style="cursor:pointer">${ICON.file} ${L('PDF / Image','PDF / ছবি')}
          <input id="aiFileInput" type="file" accept=".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp" hidden>
        </label>
        <button class="btn sm" data-act="aiClear">${L('Clear','মুছুন')}</button>
      </div>
      <p class="note">${L('Images require VISION_MODEL on Render; PDF text extraction works for selectable-text PDFs.','ছবির জন্য Render-এ VISION_MODEL লাগে; লেখাযুক্ত PDF সরাসরি পড়া যায়।')}</p>
    </div>`;
  },
  mount(){
    const box=$('#aiChatBox');if(box)box.scrollTop=box.scrollHeight;
    const inp=$('#aiChatInput');if(inp)inp.onkeydown=e=>{if(e.key==='Enter')$('[data-act="aiSendText"]')?.click()};
    const fi=$('#aiFileInput');
    if(fi)fi.onchange=async()=>{
      const f=fi.files[0];if(!f)return;
      await aiHandleFile(f);fi.value='';
    };
  }
};

async function aiAsk(text, extraNote=''){
  text=String(text||'').trim();if(!text||S.aiChatBusy)return;
  S.aiChatBusy=true;
  S.aiChat.push({role:'user',text});
  views.ai_chat.mount();render();
  const box=$('#aiChatBox');if(box)box.scrollTop=box.scrollHeight;
  try{
    const res=await api('/api/ai/chat',{
      body:{message:text,level:level(),track:P().goal||'General',scenario:'General conversation',lang:S.lang,history:S.aiChat.slice(-8).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}))},
      timeout:60000
    });
    const reply=String(res.reply||''),bn=String(res.reply_bn||'');
    S.aiChat.push({role:'ai',text:reply+(extraNote?('\n'+extraNote):''),bn});
    S.aiChatBusy=false;
    render();
    if(reply)Aud.speak(reply);
  }catch(e){
    S.aiChatBusy=false;
    S.aiChat.push({role:'ai',text:L('Server error: ','সার্ভার সমস্যা: ')+(e.message||'')});
    render();
  }
}
async function aiHandleFile(file){
  if(S.aiChatBusy)return;
  S.aiChatBusy=true;
  S.aiChat.push({role:'user',text:`📎 ${file.name}`});
  render();
  try{
    const fd=new FormData();fd.append('file',file);
    const j=await api('/api/documents/analyze?task=explain',{form:fd,timeout:60000});
    const reply=String(j.result||j.text||'');
    S.aiChat.push({role:'ai',text:reply.slice(0,1800),bn:L(`Extracted ${j.extracted_characters} characters (OCR: ${j.ocr_performed?'yes':'no'})`,`${j.extracted_characters} অক্ষর পাওয়া গেছে (OCR: ${j.ocr_performed?'হ্যাঁ':'না'})`)});
    S.aiChatBusy=false;render();
    if(reply)Aud.speak(reply.slice(0,600));
  }catch(e){
    S.aiChatBusy=false;
    S.aiChat.push({role:'ai',text:L('Could not read file: ','ফাইল পড়া যায়নি: ')+(e.message||'')});
    render();
  }
}
async function aiVoiceStart(){
  if(S.aiRec)return;
  if(!micSupported()){toast(L('Mic not supported.','মাইক নেই।'),'err');return}
  try{
    S.aiStream=await getMic();
    const rec=makeRec(S.aiStream);
    S.aiRec=rec;rec.start();render();
  }catch(e){toast(micError(e),'err')}
}
async function aiVoiceStop(){
  if(!S.aiRec)return;
  const rec=S.aiRec;S.aiRec=null;render();
  try{
    const {blob}=await rec.stop();
    S.aiStream&&S.aiStream.getTracks().forEach(t=>t.stop());S.aiStream=null;
    if(blob.size<800){toast(L('Too short audio','অডিও খুব ছোট'),'info');return}
    toast(L('Transcribing…','লেখায় রূপান্তর হচ্ছে…'),'info');
    const txt=await transcribe(blob);
    if(txt)await aiAsk(txt);else toast(L('No speech detected','কথা শোনা যায়নি'),'info');
  }catch(e){toast(e.message||'Voice failed','err')}
}

/* ================= LEARN: LISTENING ================= */
views.listening={
  html(){
    const st=S.listeningState||{script:'',questions:null,answers:[],result:null};
    return `<div class="card">
      <h1>${L('Listening Practice','লিসেনিং প্র্যাকটিস')}</h1>
      <p class="mu">${L('AI generates a short English listening passage. Listen via voice, then answer questions.','AI একটি ছোট ইংরেজি অডিও প্যাসেজ বানাবে। শুনে প্রশ্নের উত্তর দিন।')}</p>
      <div class="row"><select id="listLevel" style="flex:1">${LEVELS.map(l=>`<option ${l===level()?'selected':''}>${l}</option>`).join('')}</select>
      <button class="btn primary" data-act="genListening">${L('Generate Listening','তৈরি করুন')}</button></div>
      ${st.script?`<div class="card flat" style="margin-top:10px"><b>${L('Passage script','প্যাসেজ')}:</b> <span class="mu sm">(${L('hidden after listening if you want; play audio below','নিচে অডিও চালান')})</span>
      <div style="margin-top:8px"><button class="btn sm primary" data-act="say" data-text="${esc(st.script)}">${ICON.vol} ${L('Play Audio','অডিও চালান')}</button></div></div>`:''}
      ${st.questions?st.questions.map((q,i)=>`<div class="card" style="margin-top:10px"><b>${i+1}. ${esc(q.question)}</b>${q.options.map((o,j)=>{
        const ans=st.answers[i]===j;
        let cls='opt'+(ans?' on':'');
        if(st.result&&st.result.review&&st.result.review[i]){
          const r=st.result.review[i];
          if(j===r.answer_index)cls='opt right';
          else if(ans)cls='opt wrong';
        }
        return `<button class="${cls}" ${st.result?'disabled':''} data-act="listenPick" data-q="${i}" data-v="${j}">${esc(o)}</button>`;
      }).join('')}
      ${st.result&&st.result.review&&st.result.review[i]?`<div class="rev-box"><b>${L('Correct','সঠিক')}:</b> ${esc(q.options[st.result.review[i].answer_index]||'')}<div style="margin-top:4px">${esc(st.result.review[i].explanation||'')}</div>${st.result.review[i].bangla?`<div class="bn">🇧🇩 ${esc(st.result.review[i].bangla)}</div>`:''}</div>`:''}
      </div>`).join('')+(st.result?`<div class="card glow"><b>${L('Score','স্কোর')}: ${st.result.score}% · ${st.result.correct}/${st.result.total}</b></div>`:`<button class="btn primary block" data-act="submitListening">${L('Submit Answers','জমা দিন')}</button>`):''}
    </div>`;
  }
};

/* ================= PRACTICE: GRAMMAR ================= */
views.grammar={
  html(){
    const g=S.lastGrammar;
    return `<div class="card"><h1>${L('Grammar Fix','গ্রামার ফিক্স')}</h1>
      <p class="mu">${L('Write an English sentence. Coach Maya corrects it and explains in Bengali.','ইংরেজি বাক্য লিখুন। কোচ মায়া ঠিক করে বাংলায় বুঝিয়ে দেবে।')}</p>
      <textarea id="gtext" rows="3" placeholder="${L('Example: She do not like tea.','উদাহরণ: She do not like tea.')}"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary grow" data-act="checkGrammar">${L('Check Grammar','গ্রামার চেক')}</button><button class="btn sm" data-act="tryGrammarExample">${L('Try Example','উদাহরণ')}</button></div>
    </div>
    ${g?`<div class="card glow">
      <div class="res-sec warn"><div class="k">${L('Original','আসল বাক্য')}</div><del class="del-line">${esc(g.original||'')}</del></div>
      <div class="res-sec good"><div class="k">${L('Correct','সঠিক বাক্য')}</div><ins class="ins-line">${esc(g.correct||'')}</ins></div>
      ${g.natural?`<div class="res-sec"><div class="k">${L('Natural','স্বাভাবিক')}</div>${esc(g.natural)}</div>`:''}
      ${g.professional?`<div class="res-sec"><div class="k">${L('Professional','প্রফেশনাল')}</div>${esc(g.professional)}</div>`:''}
      ${g.rule?`<div class="res-sec warn"><div class="k">${L('Rule','নিয়ম')}</div>${esc(g.rule)}</div>`:''}
      ${g.bangla?`<div class="rev-box"><div class="bn">🇧🇩 ${esc(g.bangla)}</div></div>`:''}
      ${g.map?`<p class="mu sm"><b>${L('Changes','পরিবর্তন')}:</b> ${esc(g.map)}</p>`:''}
      <div class="row" style="margin-top:10px;flex-wrap:wrap">
        <button class="btn sm" data-act="say" data-text="${esc(g.correct||'')}">${ICON.vol} ${L('Hear','শুনুন')}</button>
        <button class="btn sm primary" data-act="saveGrammarMistake">${L('Save Mistake','ভুল সেভ')}</button>
      </div>
    </div>`:''}`;
  }
};

/* ================= PRACTICE: VOCABULARY ================= */
views.vocab={
  html(){return `<div class="card" id="vocabBox">${spin()}</div>`},
  async mount(){
    const box=$('#vocabBox');
    try{
      const deck=S.vocabDeck||'Everyday English';
      const j=await api('/api/reviews?deck='+encodeURIComponent(deck),{timeout:60000});
      const cards=j.cards||[];const cur=cards[0];
      box.innerHTML=`
        <div class="row" style="justify-content:space-between"><h1>${L('Vocabulary','ভোকাবুলারি')}</h1><span class="chip">${cards.length} ${L('due','বাকি')}</span></div>
        <div class="row" style="margin:8px 0;gap:6px">
          <select id="deckSel" style="flex:1">${['Everyday English','Daily Routine','Job Interview','IELTS','Phrasal Verbs','Idioms'].map(d=>`<option value="${esc(d)}" ${d===deck?'selected':''}>${esc(d)}</option>`).join('')}</select>
          <button class="btn sm primary" data-act="genVocab">✨ ${L('AI Cards','AI কার্ড')}</button>
        </div>
        ${cur?`<div class="card fc" data-act="flipCard"><div id="fcFront">${esc(cur.front)}</div><div id="fcBack" class="ans" hidden>${esc(cur.back)}</div></div>
        <div class="row" style="margin:8px 0"><button class="btn sm" data-act="listenCard" data-text="${esc(cur.front)}">${ICON.vol} ${L('Listen','শুনুন')}</button><button class="btn sm" data-act="flipCard">${L('Flip','উল্টান')}</button></div>
        <div class="rate"><button class="btn danger" data-act="rateCard" data-id="${esc(cur.id)}" data-r="again">${L('Again','আবার')}</button><button class="btn" data-act="rateCard" data-id="${esc(cur.id)}" data-r="hard">${L('Hard','কঠিন')}</button><button class="btn" data-act="rateCard" data-id="${esc(cur.id)}" data-r="good">${L('Good','ভালো')}</button><button class="btn primary" data-act="rateCard" data-id="${esc(cur.id)}" data-r="easy">${L('Easy','সহজ')}</button></div>`
        :`<p class="mu">${L('No cards due. Tap AI Cards.','কার্ড নেই। AI Cards চাপুন।')}</p>`}
        <div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">
          <label class="lb">${L('Add Personal Card','নতুন কার্ড')}</label>
          <input id="newFront" placeholder="${L('Word or question','শব্দ বা প্রশ্ন')}">
          <input id="newBack" placeholder="${L('Meaning or answer','অর্থ বা উত্তর')}" style="margin-top:6px">
          <button class="btn primary block" style="margin-top:8px" data-act="addCard">${L('Add Card','কার্ড যোগ করুন')}</button>
        </div>`;
    }catch(e){box.innerHTML=errBox(e,'retryVocab')}
  }
};

/* ================= PRACTICE: MISTAKES ================= */
views.mistakes={
  html(){return `<div class="card" id="mistBox">${spin()}</div>`},
  async mount(){
    const box=$('#mistBox');
    try{
      const j=await api('/api/mistakes',{timeout:45000});
      const ms=j.mistakes||[];
      box.innerHTML=ms.length?ms.map(m=>`<div class="card">
        <div class="res-sec good"><div class="k">${L('Correct','সঠিক')}</div><b>${esc(m.corrected)}</b></div>
        <div class="res-sec warn"><div class="k">${L('Original','আসল')}</div><del class="del-line">${esc(m.original)}</del></div>
        ${m.bangla?`<div class="rev-box"><div class="bn">🇧🇩 ${esc(m.bangla)}</div></div>`:''}
        <div class="row" style="margin-top:8px"><button class="btn sm" data-act="say" data-text="${esc(m.corrected||'')}">${ICON.vol}</button><button class="btn sm danger" data-act="delMistake" data-id="${esc(m.id)}">${L('Delete','মুছুন')}</button></div>
      </div>`).join(''):empty(L('No saved mistakes','ভুল সেভ নেই'));
    }catch(e){box.innerHTML=errBox(e,'retryMistakes')}
  }
};

/* ================= PRACTICE: QUIZ ================= */
views.quiz={
  html(){
    const qs=S.quizState;let body='';
    if(qs&&qs.questions){
      const res=qs.result;
      body+=`<div class="card"><div class="row" style="justify-content:space-between"><h3>${L('Quiz','কুইজ')} · ${esc(qs.kind)}</h3>${res?`<span class="chip ok">${res.correct}/${res.total} · ${res.score}%</span>`:''}</div>`;
      if(qs.passage)body+=`<div class="card flat" style="margin:8px 0">${esc(qs.passage)}</div>`;
      if(qs.listening_script)body+=`<button class="btn sm" data-act="say" data-text="${esc(qs.listening_script)}">${ICON.vol} ${L('Play Listening','অডিও চালান')}</button>`;
      qs.questions.forEach((q,i)=>{
        const userAns=qs.answers?qs.answers[i]:undefined;
        const rev=res&&res.review?res.review[i]:null;
        const correctAns=rev?rev.answer_index:null;
        body+=`<div class="card" style="margin-top:10px"><b>${i+1}. ${esc(q.question)}</b>`;
        q.options.forEach((o,j)=>{
          let cls='opt';let mark='';
          if(res){if(j===correctAns){cls+=' right';mark='✓ '+L('Correct','সঠিক')}else if(j===userAns){cls+=' wrong';mark='✗ '+L('Your answer','আপনার উত্তর')}}
          else if(userAns===j)cls+=' on';
          body+=`<button class="${cls}" ${res?'disabled':''} data-act="quizPick" data-q="${i}" data-v="${j}"><span>${esc(o)}</span><span class="mk">${mark}</span></button>`;
        });
        if(res&&rev){
          const correctText=q.options[correctAns]||'';
          const userText=(userAns!=null&&q.options[userAns])?q.options[userAns]:L('Not answered','উত্তর দেননি');
          const isWrong=userAns!==correctAns;
          body+=`<div class="rev-box" style="${isWrong?'border-left-color:var(--bad)':'border-left-color:var(--ok)'}">
            <div><b>${L('Correct answer','সঠিক উত্তর')}:</b> <span class="ins-line">${esc(correctText)}</span></div>
            ${isWrong?`<div style="margin-top:4px"><b>${L('Your answer','আপনার উত্তর')}:</b> <span class="del-line">${esc(userText)}</span></div>`:`<div style="margin-top:4px">✅ ${L('You got this right','আপনি সঠিক করেছেন')}</div>`}
            ${rev.explanation?`<div style="margin-top:4px">${esc(rev.explanation)}</div>`:''}
            ${rev.bangla?`<div class="bn">🇧🇩 ${esc(rev.bangla)}</div>`:''}
          </div>`;
        }
        body+=`</div>`;
      });
      body+=res?`<div class="card glow" id="quizResultCard"><h3>${L('Result','ফলাফল')}</h3><p><b>${res.score}%</b> · ${res.correct}/${res.total} · +${res.xp_earned} XP</p><button class="btn primary block" data-act="newQuiz">${L('Try Another Quiz','আরেকটি কুইজ')}</button></div>`:`<button class="btn primary block" data-act="submitQuiz">${L('Submit Quiz','কুইজ জমা দিন')}</button>`;
      body+=`</div>`;
    }
    return `<div class="card"><h1>${L('Quizzes & Exams','কুইজ ও পরীক্ষা')}</h1>
      <label class="lb">${L('Level','লেভেল')}</label><select id="qlv">${LEVELS.map(l=>`<option ${l===level()?'selected':''}>${l}</option>`).join('')}</select>
      <label class="lb">${L('Format','ফরম্যাট')}</label><select id="qkind"><option value="mcq">MCQ (Grammar/Vocab)</option><option value="reading">${L('Reading','রিডিং')}</option><option value="listening">${L('Listening','লিসেনিং')}</option></select>
      <label class="lb">${L('Topic','বিষয়')}</label><input id="qtopic" value="Grammar and vocabulary">
      <button class="btn primary block" style="margin-top:8px" data-act="genQuiz">${L('Generate AI Quiz','AI কুইজ তৈরি করুন')}</button></div>`+body;
  }
};

/* ================= PRACTICE: PITCH ================= */
views.pitch={
  html(){
    const p=S.pitchState||{rec:false,sec:60,text:'',res:null};
    return `<div class="card"><h1>${L('60-second Pitch','৬০ সেকেন্ড পিচ')}</h1>
      <div class="timer" style="text-align:center;font-size:2rem;font-weight:700" id="pTimer">${p.sec}s</div>
      <div class="row" style="justify-content:center"><button class="btn primary" data-act="pitchRec">${p.rec?L('Stop','থামুন'):L('Start Recording','রেকর্ডিং')}</button></div>
      <textarea id="pText" rows="5" style="margin-top:10px" placeholder="${L('Your pitch text…','পিচের লেখা…')}">${esc(p.text||'')}</textarea>
      <button class="btn block" style="margin-top:8px" data-act="analysePitch">${L('Analyse Pitch','বিশ্লেষণ')}</button></div>
    ${p.res?`<div class="card glow"><div class="score-row"><div class="stat"><span class="k">${L('Clarity','স্পষ্টতা')}</span><b class="v">${p.res.clarity}</b></div><div class="stat"><span class="k">${L('Confidence','আত্মবিশ্বাস')}</span><b class="v">${p.res.confidence}</b></div></div><p class="mu">${esc(p.res.pace||'')}</p><p>${esc(p.res.tip||'')}</p></div>`:''}`;
  }
};

/* ================= LEARNING LAB ================= */
views.lab={
  html(){
    const ps=S.placementState;
    let plHTML='';
    if(ps&&ps.questions){
      plHTML=`<div class="stack">${ps.questions.map((q,i)=>`<div class="card"><b>${i+1}. ${esc(q.question)}</b>${q.options.map((o,j)=>`<button class="opt ${ps.answers&&ps.answers[i]===j?'on':''}" data-act="placePick" data-q="${i}" data-v="${j}">${esc(o)}</button>`).join('')}</div>`).join('')}<button class="btn primary block" data-act="placeSubmit">${L('Submit Placement','জমা দিন')}</button></div>`;
    }
    return `<div class="card"><h3>${L('CEFR Placement Test','CEFR প্লেসমেন্ট টেস্ট')}</h3><p class="mu">${L('AI 12 questions to estimate your level.','AI ১২টি প্রশ্নে লেভেল নির্ণয়।')}</p>${!ps?`<button class="btn primary" data-act="startPlacement">${L('Start Placement Test','টেস্ট শুরু')}</button>`:plHTML}</div>
    <div class="card"><h3>${L('AI Teaching Modes','AI মোড')}</h3>
      <select id="aimode"><option value="conversation">${L('English Partner','ইংরেজি সঙ্গী')}</option><option value="writing">${L('Writing Coach','রাইটিং কোচ')}</option><option value="translation">${L('Translation Coach','অনুবাদ কোচ')}</option><option value="grammar">${L('Grammar Tutor','গ্রামার টিউটর')}</option><option value="interview">${L('Interview Simulator','ইন্টারভিউ')}</option><option value="ielts">IELTS</option><option value="business">${L('Business English','ব্যবসায়িক')}</option><option value="explain">${L('Explain Topic','বিষয় বুঝিয়ে দিন')}</option></select>
      <textarea id="aimodeText" placeholder="${L('Write your question…','প্রশ্ন লিখুন…')}"></textarea>
      <button class="btn primary block" data-act="runAiMode">${L('Ask Coach Maya','জিজ্ঞেস করুন')}</button>
      <div id="aimodeRes" class="md" style="margin-top:10px"></div></div>
    <div class="card"><h3>${L('8-Week Roadmap','৮ সপ্তাহের রোডম্যাপ')}</h3><button class="btn" data-act="makeRoadmap">${L('Build Roadmap','রোডম্যাপ')}</button><div id="roadmapRes" class="md" style="margin-top:10px"></div></div>
    <div class="card"><h3>${L('Memory Teacher','মেমরি টিচার')}</h3><input id="memInput" placeholder="${L('e.g. Explain grammar in Bengali','যেমন: গ্রামার বাংলায় বুঝিয়ে দিন')}"><button class="btn" style="margin-top:8px" data-act="saveMemory">${L('Save Preference','সেভ')}</button><div id="memList" class="stack" style="margin-top:10px">${spin()}</div></div>
    <div class="card"><h3>${L('Writing / Speaking Assessment','রাইটিং / স্পিকিং মূল্যায়ন')}</h3><select id="assessKind"><option value="writing">Writing</option><option value="speaking transcript">Speaking</option><option value="reading summary">Reading</option></select><textarea id="assessText" placeholder="${L('Write response here…','এখানে লিখুন…')}"></textarea><button class="btn primary block" data-act="assessResponse">${L('Assess','মূল্যায়ন')}</button><div id="assessRes" class="md" style="margin-top:10px"></div></div>`;
  },
  async mount(){
    try{
      const j=await api('/api/memory',{timeout:45000});
      const box=$('#memList');if(!box)return;
      const ms=j.memories||[];
      box.innerHTML=ms.length?ms.map(m=>`<div class="li static"><div class="t">${esc(m.content)}</div><button class="btn sm danger" data-act="delMemory" data-id="${esc(m.id)}">✕</button></div>`).join(''):`<p class="mu sm">${L('No saved memories.','মেমরি নেই।')}</p>`;
    }catch(e){}
  }
};

/* ================= ME: PROGRESS / LEADERS / PROFILE ================= */
views.progress={
  html(){return `<div class="card" id="progBox">${spin()}</div>`},
  async mount(){
    const box=$('#progBox');
    try{
      const [pr,bd]=await Promise.all([api('/api/progress',{timeout:45000}),api('/api/badges',{timeout:45000})]);
      const weekly=pr.weekly||[],max=Math.max(1,...weekly.map(x=>x.minutes||0));
      const days=[];for(let i=6;i>=0;i--){const d=new Date(Date.now()-i*864e5),key=utcDay(d),row=weekly.find(x=>x.day===key);days.push({label:d.toLocaleDateString(undefined,{weekday:'short'}),m:row?Math.round(row.minutes):0})}
      const badges=bd.badges||[],attempts=pr.attempts||[];
      box.innerHTML=`<div class="grid2"><div class="stat"><span class="k">${L('Total XP','মোট XP')}</span><b class="v">${pr.earned_xp||0}</b></div><div class="stat"><span class="k">${L('Minutes','মিনিট')}</span><b class="v">${Math.round(pr.total_minutes||0)}</b></div></div>
      <div class="card"><h3>${L('Weekly Minutes','সাপ্তাহিক মিনিট')}</h3><div class="chart">${days.map(x=>`<div><i style="height:${Math.max(4,Math.round(x.m/max*100))}%"></i><span>${x.label}</span></div>`).join('')}</div></div>
      <div class="card"><h3>${L('Badges','ব্যাজ')}</h3><div class="grid3">${badges.length?badges.map(b=>`<div class="badge"><span class="e">🏅</span>${esc(b.badge_key.replace(/_/g,' '))}</div>`).join(''):`<p class="mu">${L('Keep practising!','অনুশীলন চালিয়ে যান!')}</p>`}</div></div>
      <div class="card"><h3>${L('Recent Assessments','সাম্প্রতিক মূল্যায়ন')}</h3>${attempts.length?attempts.map(a=>`<div class="meter"><span>${esc(a.kind)}</span><div class="bar"><i style="width:${Math.min(100,a.score)}%"></i></div><b>${Math.round(a.score)}%</b></div>`).join(''):`<p class="mu">${L('None yet.','এখনো নেই।')}</p>`}</div>`;
    }catch(e){box.innerHTML=errBox(e,'retryProgress')}
  }
};
views.leaders={
  html(){return `<div class="card" id="lbBox">${spin()}</div>`},
  async mount(){
    const box=$('#lbBox');
    try{
      const j=await api('/api/leaderboard',{timeout:45000});const rows=j.leaderboard||[];
      box.innerHTML=rows.length?rows.map((r,i)=>`<div class="rank"><div class="n">${i+1}</div><div class="grow"><b>${esc(r.display)}</b><div class="mu sm">${esc(r.user_id)}</div></div><b>${esc(r.xp)} XP</b></div>`).join(''):empty(L('No rankings','র‍্যাংকিং নেই'));
    }catch(e){box.innerHTML=errBox(e,'retryLeaders')}
  }
};
views.profile={
  html(){
    const p=P();
    return `<div class="card"><h1>${L('Profile & Settings','প্রোফাইল ও সেটিংস')}</h1>
      <label class="lb">${L('Name','নাম')}</label><input id="pfName" value="${esc(p.name||'')}" maxlength="60">
      <label class="lb">${L('CEFR Level','লেভেল')}</label><select id="pfLevel">${LEVELS.map(l=>`<option ${l===level()?'selected':''}>${l}</option>`).join('')}</select>
      <label class="lb">${L('Daily Goal','দৈনিক লক্ষ্য')}</label><select id="pfDaily">${[5,10,20].map(m=>`<option value="${m}" ${dailyGoal()===m?'selected':''}>${m} ${L('min','মিনিট')}</option>`).join('')}</select>
      <label class="lb">${L('Learning Goal','শেখার লক্ষ্য')}</label><select id="pfGoal">${['General English','IELTS','Study abroad','Career communication','Everyday conversation'].map(g=>`<option ${p.goal===g?'selected':''}>${g}</option>`).join('')}</select>
      <label class="lb">${L('Voice Speed','ভয়েসের গতি')}</label><select id="pfVoice"><option value="slow" ${p.voice_speed==='slow'?'selected':''}>${L('Slow','ধীর')}</option><option value="normal" ${p.voice_speed!=='slow'&&p.voice_speed!=='fast'?'selected':''}>${L('Normal','স্বাভাবিক')}</option><option value="fast" ${p.voice_speed==='fast'?'selected':''}>${L('Fast','দ্রুত')}</option></select>
      <button class="btn primary block" style="margin-top:12px" data-act="saveProfile">${L('Save Profile','সেভ')}</button></div>`;
  }
};

/* ================= CLICK HANDLERS ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) {
    const act = el.dataset.act;
    if (act === 'go') { go(el.dataset.to); return; }
    if (act === 'say') { Aud.speak(el.dataset.text || ''); return; }
    if (act === 'flipCard') { const b = $('#fcBack'); if (b) b.hidden = !b.hidden; return; }
    if (act === 'retry') { boot(); return; }
    if (act === 'backToSetup') { S.report = null; render(); return; }
    if (act === 'finishOnboard') { busy(el, async () => { await saveProfile({ name: $('#ob-name').value.trim(), goal: $('#ob-goal').value, daily_goal: +$('#ob-daily').value, level: $('#ob-level').value, onboarded: true }); await refreshStats(); go('home'); }); return; }
    if (act === 'planDone') { busy(el, async () => { const res = await api('/api/study-plan/complete', { body: { date: S.plan.date, task_id: el.dataset.id } }); S.plan.completed = res.completed || []; const d = D(); d.xp = (+d.xp || 0) + (+res.xp_earned || 0); render(); }); return; }
    if (act === 'startCall') { startCall(); return; }
    if (act === 'endCall') { endCall(); return; }
    if (act === 'sendText') { const inp = $('#ctext'); const v = inp ? inp.value.trim() : ''; if (!v || !C) return; if (inp) inp.value = ''; sendLiveText(v); return; }
    if (act === 'mic') {
      if (!C || !C.active) return;
      if (C.rec) { const rec = C.rec; C.rec = null; rec.stop().then(async ({ blob }) => { if (!C || !C.active) return; if (blob.size < 800) { setStatus(idleStatus()); return; } setStatus('transcribing'); try { const txt = await transcribe(blob); if (txt) await sendLiveText(txt); else setStatus(idleStatus()); } catch(err) { toast(err.message, 'err'); setStatus(idleStatus()); } }); }
      else { busy(el, async () => { if (C.aiSpeaking) { Aud.stop(); C.aiSpeaking = false; } if (!(await ensureMic())) return; stopLive(); C.rec = makeRec(C.stream); C.rec.start(); setStatus('recording'); }); }
      return;
    }
    if (act === 'mute') { if (!C || !C.active) return; C.muted = !C.muted; if (C.stream) C.stream.getAudioTracks().forEach(t => { t.enabled = !C.muted; }); const btn = $('#cmute'); if (btn) { btn.classList.toggle('on', C.muted); btn.innerHTML = C.muted ? ICON.micoff : ICON.mic; } if (C.muted) { stopLive(); setStatus('muted'); } else { setStatus(idleStatus()); startLiveListening(); } return; }
    if (act === 'retryStart') { if (C && C.active) callChat('__START__', true); return; }
    if (act === 'saveReportMistake') { if (!S.report) return; busy(el, async () => { await saveMistake({ original: S.report.mistake_original, corrected: S.report.mistake_corrected, bangla: S.report.mistake_bangla, rule: S.report.mistake_rule }); toast(L('Saved','সেভ হয়েছে'), 'ok'); }); return; }
    if (act === 'openCourse') { openCourse(el.dataset.id, el.dataset.title, el.dataset.level); return; }
    if (act === 'aiSendText') { const inp = $('#aiChatInput'); const v = inp ? inp.value.trim() : ''; if (inp) inp.value = ''; aiAsk(v); return; }
    if (act === 'aiMic') { if (S.aiRec) aiVoiceStop(); else aiVoiceStart(); return; }
    if (act === 'aiClear') { S.aiChat = []; render(); return; }
    if (act === 'genListening') { busy(el, async () => { const lv = $('#listLevel').value; const j = await api('/api/quiz/generate', { body: { level: lv, topic: 'Everyday listening', kind: 'listening' }, timeout: 60000 }); S.listeningState = { test_id: j.test_id, script: j.listening_script, questions: j.questions, answers: [], result: null }; render(); }); return; }
    if (act === 'listenPick') { if (!S.listeningState || S.listeningState.result) return; S.listeningState.answers[+el.dataset.q] = +el.dataset.v; render(); return; }
    if (act === 'submitListening') { busy(el, async () => { const st = S.listeningState; if (!st || !st.test_id) return; const ans = st.questions.map((_, i) => st.answers[i] ?? -1); st.result = await api('/api/quiz/submit', { body: { test_id: st.test_id, answers: ans }, timeout: 45000 }); render(); refreshStats(); }); return; }
    if (act === 'checkGrammar') { busy(el, async () => { const text = $('#gtext').value.trim(); if (!text) throw new Error(L('Write a sentence first','আগে বাক্য লিখুন')); S.lastGrammar = Object.assign({ original: text }, await api('/api/ai/grammar', { body: { text }, timeout: 60000 })); render(); }); return; }
    if (act === 'tryGrammarExample') { busy(el, async () => { const text = 'Yesterday I go to market and buy some vegetable.'; $('#gtext').value = text; S.lastGrammar = Object.assign({ original: text }, await api('/api/ai/grammar', { body: { text }, timeout: 60000 })); render(); }); return; }
    if (act === 'saveGrammarMistake') { if (!S.lastGrammar) return; busy(el, async () => { await saveMistake({ original: S.lastGrammar.original, corrected: S.lastGrammar.correct, natural: S.lastGrammar.natural, professional: S.lastGrammar.professional, bangla: S.lastGrammar.bangla, rule: S.lastGrammar.rule }); toast(L('Saved','সেভ হয়েছে'), 'ok'); }); return; }
    if (act === 'listenCard') { Aud.speak(el.dataset.text || ''); return; }
    if (act === 'rateCard') { busy(el, async () => { await api('/api/reviews/rate', { body: { id: el.dataset.id, rating: el.dataset.r } }); views.vocab.mount(); }); return; }
    if (act === 'genVocab') { busy(el, async () => { const deck = $('#deckSel') ? $('#deckSel').value : 'Everyday English'; S.vocabDeck = deck; await api('/api/reviews/generate', { body: { level: level(), topic: deck }, timeout: 60000 }); views.vocab.mount(); }); return; }
    if (act === 'addCard') { busy(el, async () => { const front = $('#newFront').value.trim(), back = $('#newBack').value.trim(); if (!front || !back) throw new Error(L('Enter both sides','দুটো ঘর পূরণ করুন')); await api('/api/reviews', { body: { front, back } }); views.vocab.mount(); }); return; }
    if (act === 'delMistake') { busy(el, async () => { await api('/api/mistakes/delete', { body: { id: el.dataset.id } }); views.mistakes.mount(); }); return; }
    if (act === 'genQuiz') { busy(el, async () => { const j = await api('/api/quiz/generate', { body: { level: $('#qlv').value, topic: $('#qtopic').value, kind: $('#qkind').value }, timeout: 60000 }); S.quizState = { test_id: j.test_id, kind: j.kind, passage: j.passage, listening_script: j.listening_script, questions: j.questions, answers: [] }; render(); }); return; }
    if (act === 'quizPick') { if (!S.quizState || S.quizState.result) return; S.quizState.answers[+el.dataset.q] = +el.dataset.v; render(); return; }
    if (act === 'submitQuiz') { busy(el, async () => { const st = S.quizState; if (!st || st.result) return; const answers = st.questions.map((_, i) => st.answers[i] ?? -1); st.result = await api('/api/quiz/submit', { body: { test_id: st.test_id, answers }, timeout: 45000 }); render(); refreshStats(); $('#quizResultCard')?.scrollIntoView({behavior:'smooth',block:'center'}); }); return; }
    if (act === 'newQuiz') { S.quizState = null; render(); return; }
    if (act === 'pitchRec') { if (S.pitchState && S.pitchState.rec) { stopPitch(); return; } busy(el, async () => { if (!(await ensurePitchMic())) return; S.pitchState = { rec: true, sec: 60, text: '', res: null, recObj: makeRec(S.pitchStream) }; S.pitchState.recObj.start(); render(); S.pitchTimer = setInterval(() => { if (!S.pitchState || !S.pitchState.rec) return clearInterval(S.pitchTimer); S.pitchState.sec--; const t = $('#pTimer'); if (t) t.textContent = Math.max(0, S.pitchState.sec) + 's'; if (S.pitchState.sec <= 0) stopPitch(); }, 1000); }); return; }
    if (act === 'analysePitch') { busy(el, async () => { const text = $('#pText').value.trim(); if (!text) throw new Error(L('Write or record a pitch','পিচ দিন')); const res = await api('/api/ai/pitch', { body: { text }, timeout: 45000 }); S.pitchState = Object.assign({rec:false,sec:60,text}, S.pitchState||{}, {res}); render(); }); return; }
    if (act === 'startPlacement') { busy(el, async () => { const j = await api('/api/placement/generate', { body: { level: level() }, timeout: 60000 }); S.placementState = { test_id: j.test_id, questions: j.questions, answers: [] }; render(); }); return; }
    if (act === 'placePick') { if (!S.placementState) return; S.placementState.answers[+el.dataset.q] = +el.dataset.v; render(); return; }
    if (act === 'placeSubmit') { busy(el, async () => { const st = S.placementState; if (!st) return; const answers = st.questions.map((_, i) => st.answers[i] ?? -1); const j = await api('/api/placement/submit', { body: { test_id: st.test_id, answers }, timeout: 45000 }); await saveProfile({ level: j.level }); S.placementState = null; toast(`${L('Level','লেভেল')}: ${j.level}`, 'ok'); await refreshStats(); render(); }); return; }
    if (act === 'runAiMode') { busy(el, async () => { const text = $('#aimodeText').value.trim(); if (!text) throw new Error(L('Write first','আগে লিখুন')); const j = await api('/api/ai/mode', { body: { mode: $('#aimode').value, text, level: level(), lang: S.lang }, timeout: 60000 }); $('#aimodeRes').innerHTML = md(j.result || ''); }); return; }
    if (act === 'makeRoadmap') { busy(el, async () => { const j = await api('/api/roadmap', { body: { level: level(), goal: P().goal || 'General English' }, timeout: 60000 }); $('#roadmapRes').innerHTML = (j.roadmap || []).map(w => `<div class="card"><b>${L('Week','সপ্তাহ')} ${esc(w.week)} · ${esc(w.focus)}</b><p class="mu">${esc((w.outcomes || []).join(' · '))}</p><p>${esc((w.activities || []).join(' · '))}</p></div>`).join(''); }); return; }
    if (act === 'saveMemory') { busy(el, async () => { const c = $('#memInput').value.trim(); if (!c) return; await api('/api/memory', { body: { content: c } }); $('#memInput').value = ''; views.lab.mount(); }); return; }
    if (act === 'delMemory') { busy(el, async () => { await api('/api/memory/delete', { body: { id: el.dataset.id } }); views.lab.mount(); }); return; }
    if (act === 'assessResponse') { busy(el, async () => { const text = $('#assessText').value.trim(); if (!text) return; const j = await api('/api/exams/assess', { body: { kind: $('#assessKind').value, text, level: level() }, timeout: 60000 }); const a = j.assessment || {}; $('#assessRes').innerHTML = `<b>${L('Score','স্কোর')}: ${a.overall ?? '—'}/100</b><p>${fmt(a.strengths)}</p><p>${fmt(a.improvements)}</p><p>${esc(a.corrected_sample || '')}</p>`; }); return; }
    if (act === 'saveProfile') { busy(el, async () => { await saveProfile({ name: $('#pfName').value.trim(), level: $('#pfLevel').value, daily_goal: +$('#pfDaily').value, goal: $('#pfGoal').value, voice_speed: $('#pfVoice').value }); toast(L('Saved','সেভ'), 'ok'); await refreshStats(); }); return; }
    if (act === 'retryAcademy') { views.academy.mount(); return; }
    if (act === 'retryVocab') { views.vocab.mount(); return; }
    if (act === 'retryMistakes') { views.mistakes.mount(); return; }
    if (act === 'retryProgress') { views.progress.mount(); return; }
    if (act === 'retryLeaders') { views.leaders.mount(); return; }
    if (act === 'lessonStart') { startLesson(el.dataset.cid, +el.dataset.idx, el.dataset.title); return; }
    if (act === 'lessonDone') { busy(el, async () => { await api('/api/events', { body: { event: 'lesson_completed' } }); toast(L('Lesson completed +5 XP','লেসন সম্পন্ন +৫ XP'), 'ok'); refreshStats(); }); return; }
    return;
  }
  const nav = e.target.closest('#nav [data-nav]');
  if (nav) { const g = nav.dataset.nav; go(S.last[g] || DEFAULT_ROUTE[g]); return; }
  const tab = e.target.closest('.tab[data-to]');
  if (tab) { go(tab.dataset.to); return; }
  if (e.target.closest('#status')) { checkHealth(); return; }
  if (e.target.closest('#langbtn')) { S.lang = S.lang === 'bn' ? 'en' : 'bn'; LS.set('sir.lang', S.lang); applyStatic(); render(); return; }
  const m = $('#modal'); if (m && m.classList.contains('open') && e.target === m) closeModal();
});

document.addEventListener('change', e => {
  const el = e.target.closest('[data-chg]');
  if (el && el.dataset.chg === 'setupLevel') { const sc = $('#cs-scen'); if (sc) sc.innerHTML = scenOpts(el.value, sc.value); }
  if (e.target.id === 'deckSel') { S.vocabDeck = e.target.value; views.vocab.mount(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'ctext') $('[data-act="sendText"]')?.click();
  if (e.key === 'Enter' && e.target.id === 'aiChatInput') $('[data-act="aiSendText"]')?.click();
});

async function ensurePitchMic() {
  if (S.pitchStream) return true;
  if (!micSupported()) { toast(L('Mic not supported.','মাইক নেই।'), 'info'); return false; }
  try { S.pitchStream = await getMic(); return true; } catch(e) { toast(micError(e), 'err'); return false; }
}
async function stopPitch() {
  if (!S.pitchState || !S.pitchState.recObj) return;
  clearInterval(S.pitchTimer);
  const { blob } = await S.pitchState.recObj.stop();
  try { S.pitchStream && S.pitchStream.getTracks().forEach(t => t.stop()); } catch(e) {}
  S.pitchStream = null; S.pitchState.rec = false; S.pitchState.recObj = null;
  render();
  try { const txt = await transcribe(blob); S.pitchState.text = txt; const p = $('#pText'); if (p) p.value = txt; toast(L('Transcribed. Tap Analyse.','লেখায় রূপান্তর। Analyse চাপুন।'), 'ok'); } catch(e) { toast(e.message, 'err'); }
}
async function openCourse(id, title, lv) {
  modal({ title: `${title} · ${lv}`, html: '<div id="lesList">' + spin() + '</div>' });
  try {
    const j = await api('/api/courses', { timeout: 45000 });
    const course = (j.courses || []).find(c => c.id === id);
    const box = $('#lesList');
    if (!course) { box.innerHTML = empty(L('Not found','পাওয়া যায়নি')); return; }
    box.innerHTML = course.lessons.map((l, i) => `<button class="li" data-act="lessonStart" data-cid="${esc(id)}" data-idx="${i}" data-title="${esc(l[0])}"><div class="ic">${i + 1}</div><div class="t"><b>${esc(l[0])}</b><small>${esc(l[1])}</small></div></button>`).join('');
  } catch(e) { $('#lesList').innerHTML = esc(e.message); }
}
async function startLesson(cid, idx, title) {
  modal({ title: `${title} · ${idx + 1}`, html: `<div id="lesBody">${spin()}</div>`, actions: [{ label: L('Close','বন্ধ'), cls: 'ghost', run: () => false }] });
  try {
    const j = await api(`/api/courses/${encodeURIComponent(cid)}/lessons/${idx}`, { timeout: 60000 });
    $('#lesBody').innerHTML = `<div class="md">${md(j.content || '')}</div><div class="card flat" style="margin-top:10px"><b>${L('Practice','অনুশীলন')}:</b> ${esc(j.practice_prompt || '')}</div><button class="btn primary block" style="margin-top:10px" data-act="lessonDone">${L('Mark Complete +5 XP','সম্পন্ন +৫ XP')}</button>`;
  } catch(e) { $('#lesBody').innerHTML = esc(e.message); }
}

function showBootError(msg) {
  $('#view').innerHTML = `<div class="card glow" style="margin-top:24px"><h1>${L('Server not ready yet','সার্ভার প্রস্তুত নয়')}</h1><p class="mu">${esc(msg || L('Render free server takes 30–50s to wake up.','Render ফ্রি সার্ভার জাগতে ৩০–৫০ সেকেন্ড লাগে।'))}</p><button class="btn primary block" style="margin-top:12px" data-act="retry">${L('Retry','আবার চেষ্টা')}</button></div>`;
}
async function boot() {
  setViewport(); applyStatic();
  $('#view').innerHTML = `<div class="splash"><div class="logo">S</div><div class="spin-box"><span class="spin"></span><span>${L('Starting…','শুরু হচ্ছে…')}</span></div><p class="mu sm">${L('Waking up server… up to 50s.','সার্ভার জাগছে… ৫০ সেকেন্ড পর্যন্ত।')}</p></div>`;
  setOnline('wait');
  try {
    if (tg && tg.initData) S.auth = 'tg';
    else if (S.token) S.auth = 'web';
    if (S.auth) {
      try { await loadUser(); }
      catch(e) { if (e.status === 401 || e.status === 403) { if (!(await reauth())) throw e; await loadUser(); } else throw e; }
    } else { await newSession(); S.auth = 'web'; await loadUser(); }
    setOnline('ok'); checkHealth();
    if (!P().onboarded && !P().goal) go('onboarding'); else go('home');
  } catch(e) { setOnline('bad'); showBootError(e.message); }
}
window.addEventListener('resize', setViewport);
if (window.visualViewport) window.visualViewport.addEventListener('resize', setViewport);
boot();

})();
