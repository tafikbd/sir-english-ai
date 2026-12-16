/* Sir English AI — Telegram Mini App frontend (plain HTML + CSS + vanilla JS) */
(()=>{'use strict';
const DEF_API='https://sir-english-ai.onrender.com';
const LS={
  get(k,d=null){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,v)}catch(e){}},
  del(k){try{localStorage.removeItem(k)}catch(e){}},
  json(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
};
const API=(LS.get('sir.apiBase')||DEF_API).replace(/\/+$/,'');
const tg=(window.Telegram&&window.Telegram.WebApp)||null;
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>(window.crypto&&crypto.randomUUID?crypto.randomUUID():'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LEVELS=['A1','A2','B1','B2','C1','C2'];
const ORDER={A1:1,A2:2,B1:3,B2:4,C1:5,C2:6};
const utcDay=d=>(d||new Date()).toISOString().slice(0,10);
const tgUser=(tg&&tg.initDataUnsafe&&tg.initDataUnsafe.user)||null;

const S={
  lang:LS.get('sir.lang')||((tgUser&&tgUser.language_code==='bn')?'bn':'en'),
  auth:null,token:LS.get('sir.session'),uid:'',route:'home',last:{},health:null,
  user:{profile:{},data:{},mistakes:[],events:[]},plan:null
};
const L=(en,bn)=>S.lang==='bn'?bn:en;
const D=()=>S.user.data||{};
const P=()=>S.user.profile||{};
const level=()=>LEVELS.includes(P().level)?P().level:'A1';
const views={};
let C=null; // active call state (Coach Maya)

const ICON={
  mic:'<svg class="i" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/></svg>',
  micoff:'<svg class="i" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8M3 3l18 18"/></svg>',
  send:'<svg class="i" viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
  vol:'<svg class="i" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/></svg>',
  stop:'<svg class="i" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  phone:'<svg class="i" viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  back:'<svg class="i" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  pen:'<svg class="i" viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  card:'<svg class="i" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/></svg>',
  quiz:'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/></svg>',
  flag:'<svg class="i" viewBox="0 0 24 24"><path d="M4 22V4M4 4h13l-2 4 2 4H4"/></svg>',
  file:'<svg class="i" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6"/></svg>',
  trophy:'<svg class="i" viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/></svg>'
};

/* ---------- small UI helpers ---------- */
function toast(msg,type,ms){
  const box=$('#toasts');if(!box)return;
  const el=document.createElement('div');el.className='toast '+(type||'info');el.textContent=msg;box.appendChild(el);
  while(box.children.length>3)box.firstChild.remove();
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),260)},ms||3800);
}
const spin=()=>`<div class="spin-box"><span class="spin"></span><span>${L('Loading…','লোড হচ্ছে…')}</span></div>`;
const errBox=(e,act)=>`<div class="err"><span>${esc(e&&e.message||e||L('Something went wrong','কিছু ভুল হয়েছে'))}</span><button class="btn sm" data-act="${act||'retry'}">${L('Retry','আবার')}</button></div>`;
const empty=(title,msg,btn)=>`<div class="empty"><b>${esc(title)}</b>${esc(msg||'')}${btn||''}</div>`;
function closeModal(){const m=$('#modal');m.classList.remove('open');m.innerHTML=''}
function modal(o){
  const m=$('#modal');
  m.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-h"><b>${esc(o.title||'')}</b><button class="x" type="button" aria-label="Close">✕</button></div><div class="sheet-b">${o.html||''}</div><div class="sheet-f"></div></div>`;
  const f=$('.sheet-f',m);
  (o.actions||[]).forEach(a=>{
    const b=document.createElement('button');b.type='button';b.className='btn '+(a.cls||'');b.textContent=a.label;
    b.onclick=async()=>{
      if(b.classList.contains('loading'))return;
      b.classList.add('loading');
      try{const keep=await a.run?.(m);if(!keep)closeModal()}catch(e){toast(e.message||String(e),'err')}
      finally{b.classList.remove('loading')}
    };
    f.appendChild(b);
  });
  if(!(o.actions||[]).length)f.remove();
  $('.x',m).onclick=()=>{closeModal();o.onClose&&o.onClose()};
  m.onclick=e=>{if(e.target===m){closeModal();o.onClose&&o.onClose()}};
  m.classList.add('open');
  return m;
}
function confirmBox(title,msg,ok,danger){
  return new Promise(res=>{
    let done=false;const fin=v=>{if(!done){done=true;res(v)}};
    modal({title,html:`<p class="mu">${esc(msg)}</p>`,onClose:()=>fin(false),actions:[
      {label:L('Cancel','বাতিল'),cls:'ghost',run:()=>fin(false)},
      {label:ok,cls:danger?'danger':'primary',run:()=>fin(true)}]});
  });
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
  const inl=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,!?]|$)/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<b>$1</b>');
  for(const raw of lines){
    const l=raw.trim();
    if(!l){close();continue}
    let m;
    if((m=l.match(/^#{1,6}\s+(.*)$/))){close();out+=`<h4>${inl(m[1])}</h4>`}
    else if((m=l.match(/^[-*•]\s+(.*)$/))){if(list!=='ul'){close();out+='<ul>';list='ul'}out+=`<li>${inl(m[1])}</li>`}
    else if((m=l.match(/^\d+[.)]\s+(.*)$/))){if(list!=='ol'){close();out+='<ol>';list='ol'}out+=`<li>${inl(m[1])}</li>`}
    else if(/^[-_=]{3,}$/.test(l)){close()}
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
const cleanSpeech=t=>String(t||'').replace(/[*_`#>]/g,'').replace(/\s+/g,' ').trim();

/* ---------- API client ---------- */
class ApiError extends Error{constructor(m,status,code){super(m);this.status=status;this.code=code}}
let reauthing=null;
async function newSession(){
  const j=await api('/api/session',{method:'POST',body:{},timeout:60000,retry:false,noauth:true});
  S.token=j.session_token;S.uid=j.user_id;LS.set('sir.session',S.token);
}
function reauth(){
  if(reauthing)return reauthing;
  reauthing=(async()=>{
    try{
      if(S.auth==='tg'){S.auth='web';toast(L('Telegram login was rejected — using a browser session instead.','টেলিগ্রাম লগইন গ্রহণ হয়নি — ব্রাউজার সেশন ব্যবহার হচ্ছে।'),'info')}
      S.token=null;LS.del('sir.session');await newSession();return true;
    }catch(e){return false}finally{setTimeout(()=>{reauthing=null},50)}
  })();
  return reauthing;
}
async function api(path,o){
  o=o||{};
  const method=o.method||((o.body!==undefined||o.form)?'POST':'GET');
  const headers={};
  if(!o.noauth){
    if(S.auth==='tg'&&tg&&tg.initData)headers['X-Telegram-Init-Data']=tg.initData;
    else if(S.token)headers['X-Session-Token']=S.token;
  }
  if(o.headers)Object.assign(headers,o.headers);
  let body;
  if(o.form)body=o.form;
  else if(o.body!==undefined){body=JSON.stringify(o.body);headers['Content-Type']='application/json'}
  const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),o.timeout||30000);
  let res;
  try{res=await fetch(API+path,{method,headers,body,signal:ctl.signal,cache:'no-store'})}
  catch(e){
    clearTimeout(tm);
    throw new ApiError(e&&e.name==='AbortError'
      ?L('The server is taking too long (it may be waking up). Wait a few seconds and try again.','সার্ভার সাড়া দিতে দেরি করছে (ঘুম থেকে উঠছে হতে পারে)। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।')
      :L('Cannot reach the server. Check your internet connection.','সার্ভারে পৌঁছানো যাচ্ছে না। ইন্টারনেট সংযোগ দেখুন।'),0);
  }
  clearTimeout(tm);
  if(!res.ok){
    let j={};try{j=await res.json()}catch(e){}
    const msg=j.error||(j.detail)||('HTTP '+res.status);
    const authFail=j.code==='session_expired'||j.code==='bad_init_data'||j.code==='no_session'||(res.status===401)||(res.status===403&&/initData/i.test(msg));
    if(authFail&&o.retry!==false&&!o.noauth&&path!=='/api/session'){
      if(await reauth())return api(path,Object.assign({},o,{retry:false}));
    }
    throw new ApiError(String(msg)+(j.detail&&j.error?' — '+j.detail:''),res.status,j.code);
  }
  if(o.raw)return res;
  try{return await res.json()}catch(e){return {}}
}

/* ---------- user state ---------- */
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
let saveT=null,saveWarned=false;
function saveData(part){
  S.user.data=Object.assign({},S.user.data,part);cacheUser();
  const body=Object.assign({},(saveData.q||{}),part);saveData.q=body;
  clearTimeout(saveT);
  saveT=setTimeout(async()=>{
    const b=saveData.q;saveData.q=null;
    try{await api('/api/user/save',{body:b});saveWarned=false}
    catch(e){if(!saveWarned){saveWarned=true;toast(L('Could not sync settings to the server. They are saved on this device.','সেটিংস সার্ভারে সিঙ্ক হয়নি। এই ডিভাইসে সংরক্ষিত আছে।'),'err')}}
  },500);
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

/* ---------- audio: Web Audio first, then <audio>, then speechSynthesis ---------- */
const Aud={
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
    if(!ab.byteLength)throw new Error(L('Empty audio from server','সার্ভার থেকে অডিও আসেনি'));
    if(this.cache.size>24)this.cache.delete(this.cache.keys().next().value);
    this.cache.set(key,ab.slice(0));return ab;
  },
  decode(ab){return new Promise((res,rej)=>{try{const p=this.ctx.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)}catch(e){rej(e)}})},
  playBuf(buf){
    return new Promise((resolve,reject)=>{
      try{
        if(this.ctx.state!=='running'){reject(new Error('audio context suspended'));return}
        const s=this.ctx.createBufferSource();s.buffer=buf;s.connect(this.ctx.destination);this.src=s;
        this._done=resolve;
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
      el.onended=end;el.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('audio element error'))};
      el.play().catch(e=>{URL.revokeObjectURL(url);reject(e)});
    });
  },
  synth(text){
    return new Promise((resolve,reject)=>{
      if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){reject(new Error('no speech synthesis'));return}
      const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=P().voice_speed==='slow'?.85:P().voice_speed==='fast'?1.15:1;
      this._done=resolve;u.onend=()=>{const d=this._done;this._done=null;if(d)d()};u.onerror=()=>reject(new Error('speech synthesis error'));
      speechSynthesis.speak(u);
    });
  },
  async speak(text){
    text=cleanSpeech(text).slice(0,1100);if(!text)return;
    this.unlock();this.stop();
    let ab=null,netErr=null;
    try{ab=await this.fetchAudio(text)}catch(e){netErr=e}
    if(ab){
      if(this.ctx){
        try{await this.ctx.resume();const buf=await this.decode(ab.slice(0));await this.playBuf(buf);return}
        catch(e){console.warn('WebAudio playback failed',e)}
      }
      try{await this.playEl(ab);return}catch(e){console.warn('HTMLAudio playback failed',e)}
    }
    try{await this.synth(text);if(netErr)toast(L('Server voice unavailable — used the device voice.','সার্ভার ভয়েস পাওয়া যায়নি — ডিভাইসের ভয়েস ব্যবহার হয়েছে।'),'info');return}catch(e){}
    toast(netErr?(L('Voice failed: ','ভয়েস ব্যর্থ: ')+netErr.message):L('Audio is blocked on this device. Tap the speaker button again after touching the screen.','এই ডিভাইসে অডিও ব্লক হয়েছে। স্ক্রিনে ট্যাপ করে স্পিকার বাটন আবার চাপুন।'),'err',6000);
  }
};
['pointerdown','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,()=>Aud.unlock(),{passive:true,capture:true}));

/* ---------- recording helpers ---------- */
function pickMime(){
  if(typeof MediaRecorder==='undefined'||!MediaRecorder.isTypeSupported)return '';
  return ['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t))||'';
}
const extOf=t=>/mp4|aac|m4a/.test(t||'')?'mp4':/ogg/.test(t||'')?'ogg':'webm';
const micSupported=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&typeof MediaRecorder!=='undefined');
const getMic=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
function micError(e){
  const n=e&&e.name;
  if(n==='NotAllowedError'||n==='SecurityError')return L('Microphone permission denied. Allow microphone for Telegram in your phone settings, then try again. You can still type.','মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ফোনের সেটিংসে টেলিগ্রামকে মাইক্রোফোন অনুমতি দিন। আপাতত টাইপ করতে পারেন।');
  if(n==='NotFoundError')return L('No microphone found. You can type instead.','মাইক্রোফোন পাওয়া যায়নি। টাইপ করতে পারেন।');
  return L('Could not start the microphone. You can type instead.','মাইক্রোফোন চালু করা যায়নি। টাইপ করতে পারেন।');
}
function makeRec(stream){
  const mime=pickMime();const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);const ch=[];
  mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  const t0=Date.now();
  return {t0,start(){mr.start(250)},
    stop(){return new Promise(res=>{
      const fin=()=>res({blob:new Blob(ch,{type:mr.mimeType||mime||'audio/webm'}),ms:Date.now()-t0});
      mr.onstop=fin;
      try{if(mr.state!=='inactive')mr.stop();else fin()}catch(e){fin()}
    })}};
}
async function transcribe(blob){
  const f=new FormData();f.append('file',blob,'audio.'+extOf(blob.type));
  const j=await api('/api/ai/transcribe',{form:f,timeout:60000});
  return String(j.text||'').trim();
}

/* ---------- navigation / render ---------- */
const GROUPS={home:['home'],maya:['maya'],learn:['academy','docs','lab'],practice:['grammar','vocab','mistakes','quiz','pitch'],me:['progress','leaders','profile']};
const TITLES={academy:['Courses','কোর্স'],docs:['Documents','ডকুমেন্ট'],lab:['Lab','ল্যাব'],grammar:['Grammar fix','গ্রামার ফিক্স'],vocab:['Vocabulary','শব্দভান্ডার'],mistakes:['My mistakes','আমার ভুল'],quiz:['Quizzes','কুইজ'],pitch:['60-sec pitch','৬০ সেকেন্ড পিচ'],progress:['Progress','অগ্রগতি'],leaders:['Leaderboard','লিডারবোর্ড'],profile:['Profile','প্রোফাইল']};
const groupOf=r=>Object.keys(GROUPS).find(g=>GROUPS[g].includes(r))||'home';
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
  const tabs=grp.length>1?`<div class="tabs" role="tablist">${grp.map(k=>`<button type="button" class="tab ${k===r?'on':''}" role="tab" data-act="go" data-to="${k}">${esc(L(TITLES[k][0],TITLES[k][1]))}</button>`).join('')}</div>`:'';
  const view=$('#view');
  view.innerHTML=(r==='onboarding'?'':tabs)+`<div class="screen" id="screen">${v.html()}</div>`;
  view.scrollTop=0;
  try{v.mount&&v.mount()}catch(e){console.error(e)}
  const on=$('.tab.on',view);if(on&&on.scrollIntoView)on.scrollIntoView({inline:'center',block:'nearest'});
}
function applyStatic(){
  $$('[data-bn]').forEach(e=>{e.textContent=S.lang==='bn'?e.dataset.bn:e.dataset.en});
  $('#langbtn').textContent=S.lang==='bn'?'EN':'বাংলা';
  document.documentElement.lang=S.lang;
  setOnline(S.online||'wait');
}
function setOnline(st){
  S.online=st;const b=$('#status');if(!b)return;
  b.className='status '+st;
  $('span',b).textContent=st==='ok'?L('Online','অনলাইন'):st==='bad'?L('Offline · tap','অফলাইন · ট্যাপ'):L('Connecting…','সংযোগ হচ্ছে…');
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

/* ================= HOME ================= */
const QA=[['grammar',ICON.pen,'Grammar fix','গ্রামার ফিক্স'],['vocab',ICON.card,'Vocabulary','শব্দভান্ডার'],['quiz',ICON.quiz,'Quiz','কুইজ'],['pitch',ICON.mic,'60-sec pitch','৬০ সেকেন্ড পিচ'],['mistakes',ICON.flag,'My mistakes','আমার ভুল'],['docs',ICON.file,'Documents','ডকুমেন্ট']];
const PLAN_BN={vocab:'শব্দভান্ডার রিভিউ',grammar:'গ্রামার মিনি-লেসন',speaking:'কোচ মায়ার সাথে কথা বলুন',reading:'পড়ুন ও সারাংশ লিখুন'};
const PLAN_EN={vocab:'Vocabulary review',grammar:'Grammar mini-lesson',speaking:'Speak with Coach Maya',reading:'Read and summarise'};
const PLAN_GO={vocab:'vocab',grammar:'grammar',speaking:'maya',reading:'quiz'};
function dailyGoal(){return +P().daily_goal||+D().daily_goal||10}
function planHTML(j){
  const done=j.completed||[],tasks=j.tasks||[];
  return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="mu sm">${done.length}/${tasks.length} ${L('done','সম্পন্ন')} · ${j.goal||dailyGoal()} ${L('min goal','মিনিটের লক্ষ্য')}</span></div>`+
  tasks.map(t=>{
    const ok=done.includes(t.id);
    return `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><button class="ck ${ok?'on':''}" data-act="planDone" data-id="${esc(t.id)}" aria-label="${L('Mark done','সম্পন্ন করুন')}">${ok?'✓':''}</button>
    <div class="grow"><div style="${ok?'text-decoration:line-through;opacity:.6':''}">${esc(S.lang==='bn'?(PLAN_BN[t.id]||t.title):(PLAN_EN[t.id]||t.title))}</div><small class="mu">${t.minutes} ${L('min','মিনিট')}</small></div>
    <button class="btn sm" data-act="go" data-to="${PLAN_GO[t.id]||'home'}">${L('Go','যান')}</button></div>`;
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
      <div class="hero-t"><div class="orb sm" data-s="ready">M</div><div><h1>${p.name?esc(L('Hi, ','হাই, ')+p.name):L('Welcome back','স্বাগতম')}</h1><p class="mu">${L('Practise speaking every day with Coach Maya.','কোচ মায়ার সাথে প্রতিদিন কথা বলার অনুশীলন করুন।')}</p></div></div>
      <button class="btn primary block" data-act="go" data-to="maya">${ICON.phone}<span>${L('Start a call with Coach Maya','কোচ মায়ার সাথে কল শুরু করুন')}</span></button></section>
    <div class="grid2">
      <div class="stat"><span class="k">${L('CEFR level','CEFR লেভেল')}</span><b class="v">${level()}</b></div>
      <div class="stat"><span class="k">XP</span><b class="v">${+d.xp||0}</b></div>
      <div class="stat"><span class="k">${L('Streak','স্ট্রিক')}</span><b class="v">${streak}<small> ${L('days','দিন')}</small></b></div>
      <div class="stat"><span class="k">${L('Minutes today','আজকের মিনিট')}</span><b class="v">${tm}<small>/${goal}</small></b><div class="bar"><i style="width:${pct}%"></i></div></div>
    </div>
    <div class="sec-h"><h2>${L("Today's plan",'আজকের পরিকল্পনা')}</h2></div>
    <div class="card" id="plan">${S.plan?planHTML(S.plan):spin()}</div>
    <div class="sec-h"><h2>${L('Quick actions','দ্রুত অ্যাকশন')}</h2></div>
    <div class="grid3 qa">${QA.map(q=>`<button type="button" data-act="go" data-to="${q[0]}">${q[1]}<span>${L(q[2],q[3])}</span></button>`).join('')}</div>`;
  },
  async mount(){
    const el=$('#plan');
    try{
      const j=await api('/api/study-plan',{body:{daily_goal:dailyGoal()},timeout:45000});
      S.plan=j;const e2=$('#plan');if(e2&&S.route==='home')e2.innerHTML=planHTML(j);
    }catch(e){if(el&&!S.plan)el.innerHTML=errBox(e)}
  }
};

/* ================= COACH MAYA ================= */
const SCEN=[['General conversation','সাধারণ কথোপকথন','A1'],['Daily Conversation','দৈনন্দিন কথোপকথন','A1'],['Restaurant','রেস্টুরেন্ট','A1'],['Job Interview','জব ইন্টারভিউ','A2'],['IELTS Speaking','IELTS স্পিকিং','B1'],['Negotiation','নেগোশিয়েশন','B2'],['Startup Pitch','স্টার্টআপ পিচ','B2']];
const PERSONAS=[['friendly','Friendly teacher','বন্ধুসুলভ শিক্ষক'],['strict','Strict teacher','কড়া শিক্ষক'],['partner','Conversation partner','কথোপকথনের সঙ্গী'],['interviewer','Interviewer','ইন্টারভিউয়ার']];
const callPrefs=()=>Object.assign({level:level(),scenario:'General conversation',lang:S.lang,persona:'friendly',hf:false},LS.json('sir.call',{}));
const scenOpts=(lv,sel)=>SCEN.map(s=>{const lock=ORDER[lv]<ORDER[s[2]];return `<option value="${s[0]}" ${s[0]===sel?'selected':''}>${lock?'🔒 ':''}${esc(L(s[0],s[1]))}${lock?' ('+s[2]+'+)':''}</option>`}).join('');
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function setupHTML(){
  const p=callPrefs();
  return `<div class="card glow"><div class="hero-t"><div class="orb" data-s="ready">M</div><div><h1>Coach Maya</h1><p class="mu">${L('Live English speaking call','লাইভ ইংরেজি স্পিকিং কল')}</p></div></div>
  <label class="lb" for="cs-level">${L('Your level','আপনার লেভেল')}</label>
  <select id="cs-level" data-chg="setupLevel">${LEVELS.map(l=>`<option ${l===p.level?'selected':''}>${l}</option>`).join('')}</select>
  <label class="lb" for="cs-scen">${L('Topic / scenario','বিষয় / পরিস্থিতি')}</label>
  <select id="cs-scen">${scenOpts(p.level,p.scenario)}</select>
  <label class="lb" for="cs-lang">${L('Explanations in','ব্যাখ্যার ভাষা')}</label>
  <select id="cs-lang"><option value="bn" ${p.lang==='bn'?'selected':''}>বাংলা</option><option value="en" ${p.lang==='en'?'selected':''}>English</option></select>
  <label class="lb" for="cs-persona">${L('Teacher style','শিক্ষকের ধরন')}</label>
  <select id="cs-persona">${PERSONAS.map(x=>`<option value="${x[0]}" ${x[0]===p.persona?'selected':''}>${esc(L(x[1],x[2]))}</option>`).join('')}</select>
  <div class="setrow"><div><b>${L('Hands-free mode','হ্যান্ডস-ফ্রি মোড')}</b><div class="mu sm">${L('Maya listens automatically and replies when you pause.','আপনি থামলে মায়া নিজে থেকে শুনে উত্তর দেয়।')}</div></div>
  <label class="sw"><input type="checkbox" id="cs-hf" ${p.hf?'checked':''}><i></i></label></div>
  <button class="btn primary block" data-act="startCall" style="margin-top:6px">${ICON.phone}<span>${L('Start call','কল শুরু করুন')}</span></button>
  <p class="note">${L('Your browser will ask for microphone access. If it fails you can still type to Maya.','মাইক্রোফোনের অনুমতি চাইবে। না পেলেও মায়াকে টাইপ করে লিখতে পারবেন।')}</p></div>`;
}
function callHTML(){
  return `<div class="call">
  <div class="call-top"><div class="orb" id="orb" data-s="ready">M</div><div class="tx"><div class="call-st" id="cst">${L('Connecting…','সংযোগ হচ্ছে…')}</div><div class="mu sm">${esc(L(C.scenario,(SCEN.find(s=>s[0]===C.scenario)||[])[1]||C.scenario))} · ${C.level}</div></div><div class="timer" id="ctm">00:00</div></div>
  <div class="tr" id="tr"></div>
  <div class="call-in"><input id="ctext" type="text" enterkeyhint="send" autocomplete="off" placeholder="${L('Or type here…','অথবা এখানে লিখুন…')}"><button class="btn primary icon" data-act="sendText" aria-label="${L('Send','পাঠান')}">${ICON.send}</button></div>
  <div class="call-sub"><label class="sw"><input type="checkbox" id="chf" data-chg="toggleHF" ${C.handsfree?'checked':''}><i></i><span class="sm">${L('Hands-free','হ্যান্ডস-ফ্রি')}</span></label><div class="vm" aria-hidden="true"><i id="vm"></i></div></div>
  <div class="call-ctl">
    <button class="ctl" id="cmute" data-act="mute" aria-label="${L('Mute','মিউট')}">${ICON.mic}</button>
    <div class="micwrap"><button class="mic" id="cmic" data-act="mic" aria-label="${L('Talk','কথা বলুন')}">${ICON.mic}</button><small id="cmcap">${L('Tap to speak','কথা বলতে ট্যাপ করুন')}</small></div>
    <button class="ctl end" data-act="endCall" aria-label="${L('End call','কল শেষ')}">${ICON.phone}</button>
  </div></div>`;
}
views.maya={html(){return C&&C.active?callHTML():(S.report?reportHTML():setupHTML())}};

const STATUS={connecting:['Connecting…','সংযোগ হচ্ছে…'],ready:['Ready','প্রস্তুত'],listening:['Listening…','শুনছি…'],hearing:['Hearing you…','শুনতে পাচ্ছি…'],recording:['Recording — tap to send','রেকর্ড হচ্ছে — পাঠাতে ট্যাপ করুন'],transcribing:['Transcribing…','লেখায় রূপান্তর হচ্ছে…'],thinking:['Thinking…','ভাবছি…'],speaking:['Speaking…','বলছি…'],muted:['Muted','মিউট']};
const idleStatus=()=>C.muted?'muted':(C.handsfree&&C.micOk?'listening':'ready');
function setStatus(k){
  if(!C||!C.active)return;
  C.status=k;
  const st=$('#cst');if(st)st.textContent=L(STATUS[k][0],STATUS[k][1]);
  const orb=$('#orb');if(orb)orb.dataset.s=k;
  const mic=$('#cmic'),cap=$('#cmcap');
  if(mic){const rec=!!C.rec;mic.classList.toggle('rec',rec);mic.innerHTML=rec?ICON.stop:ICON.mic;mic.disabled=!!C.busy&&!C.aiSpeaking}
  if(cap)cap.textContent=C.rec?L('Tap to send','পাঠাতে ট্যাপ করুন'):(C.handsfree&&C.micOk?L('Auto-listening · tap to speak now','অটো শুনছি · এখনই বলতে ট্যাপ'):L('Tap to speak','কথা বলতে ট্যাপ করুন'));
}
function addBubble(role,d){
  const tr=$('#tr');if(!tr)return document.createElement('div');
  const el=document.createElement('div');
  if(role==='user'){el.className='b user';el.textContent=d.text}
  else if(role==='pending'){el.className='b ai pending';el.textContent=d.text}
  else if(role==='sys'){el.className='b sys';el.innerHTML=esc(d.text)+(d.retry?`<div style="margin-top:8px"><button class="btn sm" data-act="retryStart">${L('Retry','আবার চেষ্টা')}</button></div>`:'')}
  else{
    el.className='b ai';
    el.innerHTML=`<div>${esc(d.reply)}</div>${d.reply_bn&&C.lang==='bn'?`<div class="bn">${esc(d.reply_bn)}</div>`:''}${d.fix?`<div class="fix">✏ ${esc(d.fix)}</div>`:''}<button class="rp" type="button" data-act="say" data-text="${esc(d.reply)}" aria-label="${L('Play','শুনুন')}">${ICON.vol}</button>`;
  }
  tr.appendChild(el);tr.scrollTop=tr.scrollHeight;return el;
}
async function startCall(){
  const g=id=>$('#'+id);
  const pr={level:g('cs-level').value,scenario:g('cs-scen').value,lang:g('cs-lang').value,persona:g('cs-persona').value,hf:g('cs-hf').checked};
  const sc=SCEN.find(s=>s[0]===pr.scenario);
  if(sc&&ORDER[pr.level]<ORDER[sc[2]]){toast(L(`${sc[0]} unlocks at ${sc[2]}. Choose a higher level or another topic.`,`${sc[1]} ${sc[2]} লেভেল থেকে খোলে। উচ্চতর লেভেল বা অন্য বিষয় বেছে নিন।`),'err');return}
  LS.set('sir.call',JSON.stringify(pr));
  Aud.unlock();
  C={active:true,level:pr.level,scenario:pr.scenario,lang:pr.lang,persona:pr.persona,handsfree:pr.hf,t0:Date.now(),log:[],hist:[],busy:false,aiSpeaking:false,muted:false,micOk:false,started:false,spk:0,resumeAt:0,rec:null,status:'connecting'};
  S.report=null;S.route='maya';
  try{tg&&tg.enableClosingConfirmation&&tg.enableClosingConfirmation()}catch(e){}
  render();
  C.timer=setInterval(()=>{const t=$('#ctm');if(t&&C)t.textContent=mmss((Date.now()-C.t0)/1000)},1000);
  setStatus('connecting');
  addBubble('sys',{text:L('Connecting to Coach Maya… the first reply can take up to 30 seconds if the server was asleep.','কোচ মায়ার সাথে সংযোগ হচ্ছে… সার্ভার ঘুমিয়ে থাকলে প্রথম উত্তরে ৩০ সেকেন্ড পর্যন্ত লাগতে পারে।')}).id='conn';
  C.busy=true;
  const micP=initMic(); // runs while the first reply loads
  await aiTurn('__START__');
  await micP;
  if(C&&C.active)setStatus(C.aiSpeaking?'speaking':(C.busy?C.status:idleStatus()));
}
async function initMic(){
  const c=C;if(!c)return;
  if(!micSupported()){c.micOk=false;toast(L('Voice recording is not supported here. Type to Maya instead.','এখানে ভয়েস রেকর্ডিং সমর্থিত নয়। মায়াকে টাইপ করে লিখুন।'),'info',5200);return}
  try{
    const st=await getMic();
    if(C!==c||!c.active){st.getTracks().forEach(t=>t.stop());return}
    c.stream=st;c.micOk=true;
    if(c.handsfree)startVAD();
  }catch(e){c.micOk=false;if(C===c&&c.active)toast(micError(e),'err',7000)}
}
function stopStream(){if(C&&C.stream){C.stream.getTracks().forEach(t=>t.stop());C.stream=null}}
async function aiTurn(text){
  const start=text==='__START__';
  if(!start){addBubble('user',{text});C.log.push({role:'user',text})}
  C.busy=true;setStatus('thinking');
  const pend=addBubble('pending',{text:L('Maya is thinking…','মায়া ভাবছে…')});
  const me=C;
  try{
    const j=await api('/api/ai/chat',{body:{message:text,level:C.level,track:C.scenario,scenario:C.scenario,lang:C.lang,persona:C.persona,history:C.hist.slice(-8)},timeout:60000});
    if(C!==me||!C.active)return;
    pend.remove();const cn=$('#conn');if(cn)cn.remove();
    const reply=String(j.reply||'').trim();
    if(!reply)throw new ApiError(L('Coach Maya sent an empty reply. Please try again.','কোচ মায়া খালি উত্তর পাঠিয়েছে। আবার চেষ্টা করুন।'),502);
    if(!start)C.hist.push({role:'user',content:text});
    C.hist.push({role:'assistant',content:reply});C.log.push({role:'assistant',text:reply});C.started=true;
    addBubble('ai',j);C.busy=false;setStatus(idleStatus());
    speakReply(reply);
  }catch(e){
    if(C!==me||!C.active)return;
    pend.remove();C.busy=false;setStatus(idleStatus());
    if(start&&e.status===403){toast(e.message,'err',6000);abortCall();return}
    toast(e.message,'err',6000);
    addBubble('sys',{text:start&&!C.started?L('Could not reach Coach Maya.','কোচ মায়ার সাথে যোগাযোগ করা যায়নি।'):L('That message did not go through. Try again.','বার্তাটি যায়নি। আবার চেষ্টা করুন।'),retry:start&&!C.started});
  }
}
async function speakReply(text){
  const c=C;if(!c||!c.active)return;
  const tok=++c.spk;c.aiSpeaking=true;setStatus('speaking');
  discardVad();
  try{await Aud.speak(text)}catch(e){toast(e.message||String(e),'err')}
  if(C===c&&c.active&&tok===c.spk){c.aiSpeaking=false;c.resumeAt=Date.now()+600;setStatus(c.busy?c.status:idleStatus())}
}
function sendText(){
  if(!C||!C.active)return;
  const inp=$('#ctext');const t=(inp.value||'').trim();if(!t)return;
  if(C.busy){toast(L('Maya is still working on your last message.','মায়া এখনও আগের বার্তা নিয়ে কাজ করছে।'));return}
  if(C.rec){discardRec()}
  Aud.stop();inp.value='';aiTurn(t);
}
async function micTap(){
  if(!C||!C.active)return;
  Aud.unlock();
  if(C.muted){toast(L('You are muted. Tap the mute button to talk.','আপনি মিউট আছেন। কথা বলতে মিউট বাটন চাপুন।'));return}
  if(C.rec){await finishRec(true,'ptt');return}
  if(!C.micOk){await initMic();if(!C.micOk)return}
  if(C.busy)return;
  if(C.aiSpeaking){Aud.stop()}
  beginRec('ptt');
}
function beginRec(by){
  if(!C||!C.stream||C.rec)return;
  try{C.rec=makeRec(C.stream);C.rec.start();C.recBy=by;C.voiced=0;C.sil=0;setStatus(by==='vad'?'hearing':'recording')}
  catch(e){C.rec=null;toast(L('Could not start recording: ','রেকর্ডিং শুরু করা যায়নি: ')+(e.message||e),'err')}
}
async function finishRec(send,by){
  const r=C&&C.rec;if(!r)return;
  C.rec=null;const me=C;
  if(send){C.busy=true;setStatus('transcribing')}
  const {blob,ms}=await r.stop();
  if(C!==me||!C.active)return;
  if(!send){setStatus(idleStatus());return}
  await handleUtterance(blob,ms,by);
}
function discardRec(){const r=C&&C.rec;if(!r)return;C.rec=null;r.stop().catch&&0;setStatus(idleStatus())}
function discardVad(){if(C&&C.rec&&C.recBy==='vad')discardRec()}
async function handleUtterance(blob,ms,by){
  const me=C;
  if(ms<600||blob.size<2000){
    C.busy=false;setStatus(idleStatus());
    if(by==='ptt')toast(L("I didn't catch that. Hold the phone closer and try again.",'আমি শুনতে পাইনি। ফোন কাছে ধরে আবার বলুন।'));
    return;
  }
  let text='';
  try{text=await transcribe(blob)}
  catch(e){if(C===me&&C.active){C.busy=false;setStatus(idleStatus());toast(L('Transcription failed: ','ট্রান্সক্রিপশন ব্যর্থ: ')+e.message+' — '+L('you can type instead.','টাইপ করতে পারেন।'),'err',6000)}return}
  if(C!==me||!C.active)return;
  if(text.replace(/[^\p{L}\p{N}]/gu,'').length<2){C.busy=false;setStatus(idleStatus());if(by==='ptt')toast(L('No speech detected. Try again.','কোনো কথা শোনা যায়নি। আবার চেষ্টা করুন।'));return}
  await aiTurn(text);
}
function startVAD(){
  if(!C||C.vadTimer||!C.stream||!Aud.ctx)return;
  try{
    Aud.ctx.resume&&Aud.ctx.resume();
    C.vsrc=Aud.ctx.createMediaStreamSource(C.stream);C.an=Aud.ctx.createAnalyser();C.an.fftSize=1024;C.vsrc.connect(C.an);
  }catch(e){toast(L('Hands-free is not available on this device. Use the mic button.','এই ডিভাইসে হ্যান্ডস-ফ্রি চলছে না। মাইক বাটন ব্যবহার করুন।'),'err');C.handsfree=false;const h=$('#chf');if(h)h.checked=false;return}
  const buf=new Uint8Array(C.an.fftSize);let noise=0.012,hot=0;
  C.vadTimer=setInterval(()=>{
    if(!C||!C.active||!C.an)return;
    C.an.getByteTimeDomainData(buf);let s=0;for(let i=0;i<buf.length;i++){const v=(buf[i]-128)/128;s+=v*v}
    const rms=Math.sqrt(s/buf.length);
    const vm=$('#vm');if(vm)vm.style.width=Math.min(100,Math.round(rms*500))+'%';
    const blocked=C.aiSpeaking||C.busy||C.muted||Date.now()<C.resumeAt||(C.rec&&C.recBy!=='vad');
    if(blocked){hot=0;C.sil=0;return}
    const thr=Math.max(0.03,noise*2.6);
    if(rms>thr){
      hot++;C.sil=0;if(C.rec)C.voiced+=60;
      if(!C.rec&&hot>=2){beginRec('vad')}
    }else{
      hot=0;
      if(!C.rec){noise=noise*0.96+rms*0.04}
      else{C.sil+=60;if(C.sil>=1100){const ok=C.voiced>=300;finishRec(ok,'vad')}}
    }
    if(C.rec&&C.recBy==='vad'&&Date.now()-C.rec.t0>30000)finishRec(C.voiced>=300,'vad');
  },60);
  setStatus(idleStatus());
}
function stopVAD(){
  if(!C)return;
  clearInterval(C.vadTimer);C.vadTimer=null;
  try{C.vsrc&&C.vsrc.disconnect()}catch(e){}
  C.vsrc=null;C.an=null;
  const vm=$('#vm');if(vm)vm.style.width='0';
}
async function toggleHF(el){
  if(!C||!C.active)return;
  C.handsfree=!!el.checked;
  if(C.handsfree){
    if(!C.micOk){await initMic();if(!C.micOk){el.checked=false;C.handsfree=false;return}}
    startVAD();
  }else{stopVAD();discardVad()}
  setStatus(C.busy?C.status:(C.aiSpeaking?'speaking':idleStatus()));
}
function muteToggle(){
  if(!C||!C.active)return;
  C.muted=!C.muted;
  if(C.stream)C.stream.getAudioTracks().forEach(t=>{t.enabled=!C.muted});
  if(C.muted&&C.rec)discardRec();
  const b=$('#cmute');if(b){b.classList.toggle('on',C.muted);b.innerHTML=C.muted?ICON.micoff:ICON.mic}
  setStatus(C.busy?C.status:(C.aiSpeaking?'speaking':idleStatus()));
}
function cleanupCall(){
  if(!C)return;
  C.active=false;clearInterval(C.timer);stopVAD();
  if(C.rec){try{C.rec.stop()}catch(e){}C.rec=null}
  stopStream();Aud.stop();
  try{tg&&tg.disableClosingConfirmation&&tg.disableClosingConfirmation()}catch(e){}
  $('#app').classList.remove('in-call');
}
function abortCall(){cleanupCall();C=null;render()}
async function endCall(){
  if(!C||!C.active)return;
  const ok=await confirmBox(L('End this call?','কল শেষ করবেন?'),L('Coach Maya will prepare your report card.','কোচ মায়া আপনার রিপোর্ট কার্ড তৈরি করবে।'),L('End call','কল শেষ'),true);
  if(!ok||!C||!C.active)return;
  const snap={log:C.log.slice(),secs:Math.round((Date.now()-C.t0)/1000),scenario:C.scenario,level:C.level};
  cleanupCall();C=null;
  if(!snap.log.some(x=>x.role==='user')){toast(L('You did not speak, so there is nothing to score.','আপনি কিছু বলেননি, তাই স্কোর করার কিছু নেই।'));render();return}
  S.report={loading:true,snap};render();
  buildReport(snap);
}
async function buildReport(snap){
  S.report={loading:true,snap};if(S.route==='maya')render();
  const userText=snap.log.filter(x=>x.role==='user').map(x=>x.text).join('\n');
  const mins=Math.max(1,Math.round(snap.secs/60));
  const [rep,pit,ev]=await Promise.allSettled([
    api('/api/ai/report',{body:{transcript:snap.log,duration:snap.secs},timeout:60000}),
    api('/api/ai/pitch',{body:{text:userText},timeout:60000}),
    snap.recorded?Promise.resolve(snap.recorded):api('/api/events',{body:{event:'speaking_session',minutes:mins}})
  ]);
  if(ev.status==='fulfilled'&&!snap.recorded)snap.recorded=ev.value;
  let saved=false;
  if(rep.status==='fulfilled'&&rep.value.mistake_original&&String(rep.value.mistake_original).trim()&&!snap.saved){
    try{await saveMistake({original:rep.value.mistake_original,corrected:rep.value.mistake_corrected,bangla:rep.value.mistake_bangla,rule:rep.value.mistake_rule});snap.saved=true;saved=true}catch(e){}
  }
  S.report={snap,rep:rep.status==='fulfilled'?rep.value:null,repErr:rep.status==='rejected'?rep.reason:null,pit:pit.status==='fulfilled'?pit.value:null,xp:ev.status==='fulfilled'?(ev.value.xp_earned!=null?ev.value.xp_earned:null):null,saved};
  if(ev.status==='rejected')toast(L('Session time could not be recorded: ','সেশনের সময় রেকর্ড হয়নি: ')+ev.reason.message,'err');
  refreshStats();
  if(S.route==='maya'&&!C)render();
}
function reportHTML(){
  const R=S.report;
  if(R.loading)return `<div class="card"><div class="spin-box"><span class="spin"></span><span>${L('Coach Maya is writing your report…','কোচ মায়া আপনার রিপোর্ট লিখছে…')}</span></div></div>`;
  const r=R.rep||{},p=R.pit;
  const keys=['overall','fluency','grammar','vocab','confidence'];
  let nums=keys.map(k=>Math.max(0,Math.min(100,Math.round(+r[k]||0))));
  if(Math.max(...nums)>0&&Math.max(...nums)<=10)nums=nums.map(n=>n*10);
  const lbl={fluency:['Fluency','সাবলীলতা'],grammar:['Grammar','গ্রামার'],vocab:['Vocabulary','শব্দভান্ডার'],confidence:['Confidence','আত্মবিশ্বাস']};
  const bar=(k,i)=>`<div class="meter"><span>${L(lbl[k][0],lbl[k][1])}</span><div class="bar" style="margin:0"><i style="width:${nums[i]}%"></i></div><b>${nums[i]}</b></div>`;
  const dur=mmss(R.snap.secs);
  let h=`<div class="card glow"><div class="row"><div class="ring" style="--p:${nums[0]}"><b>${nums[0]}</b></div><div class="grow"><h1>${L('Call report','কলের রিপোর্ট')}</h1><div class="mu sm">${dur} · ${esc(R.snap.scenario)} · ${R.snap.level}</div>${R.xp!=null?`<div style="margin-top:6px"><span class="chip ok">+${R.xp} XP ${L('recorded','রেকর্ড হয়েছে')}</span></div>`:''}</div></div>`;
  if(R.rep){h+=['fluency','grammar','vocab','confidence'].map((k,i)=>bar(k,i+1)).join('')+`<div class="note">${L('AI estimate from your transcript — not an official score.','আপনার ট্রান্সক্রিপ্ট থেকে AI-এর অনুমান — অফিসিয়াল স্কোর নয়।')}</div>`}
  h+='</div>';
  if(!R.rep)h+=errBox(R.repErr||L('Report unavailable','রিপোর্ট পাওয়া যায়নি'),'retryReport');
  if(r.mistake_original&&String(r.mistake_original).trim())h+=`<div class="card"><h3>${L('Mistake to fix','যে ভুলটি শোধরাবেন')}</h3><div class="res-sec warn"><div class="k">${L('You said','আপনি বলেছেন')}</div><del>${esc(r.mistake_original)}</del></div><div class="res-sec good"><div class="k">${L('Better','সঠিক')}</div><ins>${esc(r.mistake_corrected)}</ins></div>${r.mistake_bangla||r.mistake_rule?`<div class="res-sec"><div class="k">${L('Rule','নিয়ম')}</div>${esc(r.mistake_bangla||'')}${r.mistake_bangla&&r.mistake_rule?'<br>':''}<span class="mu">${esc(r.mistake_rule||'')}</span></div>`:''}${R.saved?`<div class="note">${L('Saved to My mistakes.','আমার ভুল-এ সংরক্ষিত হয়েছে।')}</div>`:''}</div>`;
  if(r.best_line)h+=`<div class="card"><h3>${L('Best line','সেরা বাক্য')}</h3><p style="margin-top:4px">“${esc(r.best_line)}”</p></div>`;
  if(r.next_step)h+=`<div class="card"><h3>${L('Next step','পরবর্তী ধাপ')}</h3><p class="mu" style="margin-top:4px">${esc(r.next_step)}</p></div>`;
  if(p&&!p.error)h+=`<div class="card"><h3>${L('Pitch check','পিচ চেক')}</h3><div class="meter" style="margin-top:8px"><span>${L('Clarity','স্পষ্টতা')}</span><div class="bar" style="margin:0"><i style="width:${Math.min(100,+p.clarity||0)}%"></i></div><b>${Math.round(+p.clarity||0)}</b></div><div class="meter"><span>${L('Confidence','আত্মবিশ্বাস')}</span><div class="bar" style="margin:0"><i style="width:${Math.min(100,+p.confidence||0)}%"></i></div><b>${Math.round(+p.confidence||0)}</b></div>${p.pace?`<p class="mu sm">${L('Pace','গতি')}: ${esc(typeof p.pace==='string'?p.pace:JSON.stringify(p.pace))}</p>`:''}${p.tip?`<div class="res-sec"><div class="k">${L('Tip','টিপ')}</div>${esc(p.tip)}</div>`:''}</div>`;
  h+=`<div class="row"><button class="btn primary grow" data-act="practiceAgain">${L('Practice again','আবার অনুশীলন')}</button><button class="btn grow" data-act="backHome">${L('Back to home','হোমে ফিরুন')}</button></div>`;
  return h;
}

/* ================= GRAMMAR FIX ================= */
function grammarHTML(r){
  const sec=(k,v,cls,say)=>v?`<div class="res-sec ${cls||''}"><div class="k">${k}${say?` <button class="btn sm ghost" data-act="say" data-text="${esc(say)}" style="min-height:28px;padding:2px 8px">${ICON.vol}</button>`:''}</div><div>${fmt(v)}</div></div>`:'';
  return `<div class="card">${sec(L('Corrected','সংশোধিত'),r.correct,'good',r.correct)}${sec(L('More natural','আরও স্বাভাবিক'),r.natural,'',r.natural)}${sec(L('Professional','পেশাদার'),r.professional,'',r.professional)}${sec(L('Rule','নিয়ম'),r.rule,'warn')}${sec(L('Bengali explanation','বাংলায় ব্যাখ্যা'),r.bangla,'')}${sec(L('Breakdown','বিশ্লেষণ'),r.map,'')}${sec(L('Pronunciation','উচ্চারণ'),r.pronunciation,'')}
  <div class="row wrap" style="margin-top:6px"><button class="btn sm" data-act="copy" data-text="${esc(r.correct||'')}">${L('Copy corrected','কপি করুন')}</button>${r.saved?`<span class="chip ok">${L('Saved to My mistakes','আমার ভুল-এ সংরক্ষিত')}</span>`:''}</div></div>`;
}
views.grammar={
  html(){return `<div class="card"><label class="lb" for="gtxt" style="margin-top:0">${L('Write a sentence or paragraph','একটি বাক্য বা অনুচ্ছেদ লিখুন')}</label>
  <textarea id="gtxt" rows="4" maxlength="3000" placeholder="${L('e.g. I goes to school yesterday.','যেমন: I goes to school yesterday.')}">${esc(S.gIn||'')}</textarea>
  <div class="row" style="margin-top:10px"><button class="btn primary grow" data-act="grammar">${ICON.pen}<span>${L('Fix my English','ইংরেজি ঠিক করুন')}</span></button><button class="btn ghost" data-act="clearG">${L('Clear','মুছুন')}</button></div></div>
  <div id="gout">${S.gRes?grammarHTML(S.gRes):''}</div>`}
};

/* ================= VOCABULARY (SRS) ================= */
const DECKS=[
 {id:'everyday',en:'Everyday words',bn:'দৈনন্দিন শব্দ',cards:[['reliable','নির্ভরযোগ্য — He is a reliable friend.'],['borrow','ধার নেওয়া — Can I borrow your pen?'],['convenient','সুবিধাজনক — This time is convenient for me.'],['improve','উন্নতি করা — I want to improve my English.'],['schedule','সময়সূচি — What is your schedule today?'],['avoid','এড়িয়ে চলা — Avoid late nights.'],['suggest','পরামর্শ দেওয়া — I suggest we start early.'],['patient','ধৈর্যশীল — Be patient with yourself.']]},
 {id:'work',en:'Work & office',bn:'কাজ ও অফিস',cards:[['deadline','সময়সীমা — The deadline is Friday.'],['colleague','সহকর্মী — My colleague helped me.'],['negotiate','দর কষাকষি করা — We negotiate the price.'],['achieve','অর্জন করা — Achieve your goals.'],['responsible','দায়িত্বশীল — She is responsible for sales.'],['experience','অভিজ্ঞতা — I have two years of experience.'],['proposal','প্রস্তাব — I sent a proposal.'],['available','উপলব্ধ — Are you available tomorrow?']]},
 {id:'travel',en:'Travel & restaurant',bn:'ভ্রমণ ও রেস্টুরেন্ট',cards:[['reservation','আগাম বুকিং — I have a reservation.'],['luggage','লাগেজ — Where is my luggage?'],['recommend','সুপারিশ করা — What do you recommend?'],['delayed','বিলম্বিত — The flight is delayed.'],['bill','বিল — Could I have the bill, please?'],['direction','দিক/নির্দেশনা — Ask for directions.'],['ingredient','উপাদান — What are the ingredients?'],['souvenir','স্মারক — I bought a souvenir.']]}
];
views.vocab={
  html(){return `<div id="vbox">${spin()}</div>`},
  async mount(){await loadCards()}
};
async function loadCards(){
  const box=$('#vbox');
  try{const j=await api('/api/reviews',{timeout:45000});S.cards=j.cards||[];S.ci=0;S.flip=false;drawVocab()}
  catch(e){if(box)box.innerHTML=errBox(e)}
}
function drawVocab(){
  const box=$('#vbox');if(!box||S.route!=='vocab')return;
  const cards=S.cards||[],c=cards[S.ci||0];
  const top=`<div class="row" style="margin-bottom:10px"><span class="chip">${cards.length} ${L('due','রিভিউর জন্য')}</span><span class="grow"></span><button class="btn sm" data-act="addCard">+ ${L('Add card','কার্ড যোগ')}</button><button class="btn sm" data-act="decks">${L('Starter decks','স্টার্টার ডেক')}</button></div>`;
  if(!c){box.innerHTML=top+`<div class="card">${empty(L('All caught up!','সব রিভিউ শেষ!'),L('No cards are due right now. Add your own words or a starter deck.','এখন কোনো কার্ড বাকি নেই। নিজের শব্দ বা স্টার্টার ডেক যোগ করুন।'))}</div>`;return}
  const n=(S.ci||0)+1;
  box.innerHTML=top+`<div class="mu sm" style="margin:0 2px 6px">${n} / ${cards.length}</div><div class="card fc" data-act="flip" role="button" tabindex="0"><div>${esc(c.front)}${S.flip?`<div class="ans" style="margin-top:12px">${esc(c.back)}</div>`:`<div class="mu2 sm" style="margin-top:12px;font-weight:400">${L('Tap to show the answer','উত্তর দেখতে ট্যাপ করুন')}</div>`}</div></div>
  <div class="row" style="margin-bottom:10px"><button class="btn grow" data-act="say" data-text="${esc(c.front+(S.flip&&c.back.includes('—')?'. '+c.back.split('—').pop().trim():''))}">${ICON.vol}<span>${L('Listen','শুনুন')}</span></button></div>
  ${S.flip?`<div class="rate"><button class="btn danger sm" data-act="rate" data-r="again">${L('Again','আবার')}</button><button class="btn sm" data-act="rate" data-r="hard">${L('Hard','কঠিন')}</button><button class="btn sm primary" data-act="rate" data-r="good">${L('Good','ভালো')}</button><button class="btn sm cyan" data-act="rate" data-r="easy">${L('Easy','সহজ')}</button></div>`:`<button class="btn primary block" data-act="flip">${L('Show answer','উত্তর দেখুন')}</button>`}`;
}
function addCardModal(){
  modal({title:L('Add a flashcard','ফ্ল্যাশকার্ড যোগ করুন'),html:`<label class="lb" for="cf">${L('Front (English word or phrase)','সামনে (ইংরেজি শব্দ/বাক্যাংশ)')}</label><input id="cf" maxlength="300"><label class="lb" for="cb">${L('Back (meaning, example)','পিছনে (অর্থ, উদাহরণ)')}</label><textarea id="cb" rows="3" maxlength="500"></textarea>`,actions:[
    {label:L('Cancel','বাতিল'),cls:'ghost'},
    {label:L('Save card','কার্ড সংরক্ষণ'),cls:'primary',async run(m){
      const f=$('#cf',m).value.trim(),b=$('#cb',m).value.trim();
      if(!f||!b){toast(L('Fill both sides of the card.','কার্ডের দুই পাশই লিখুন।'),'err');return true}
      await api('/api/reviews',{body:{front:f,back:b}});toast(L('Card added','কার্ড যোগ হয়েছে'),'ok');loadCards();
    }}]});
}
function decksModal(){
  const added=D().decks_added||[];
  modal({title:L('Starter decks','স্টার্টার ডেক'),html:DECKS.map(d=>`<div class="li static"><div class="t"><b>${esc(L(d.en,d.bn))}</b><small>${d.cards.length} ${L('cards','কার্ড')}</small></div><button class="btn sm ${added.includes(d.id)?'':'primary'}" data-act="addDeck" data-id="${d.id}" ${added.includes(d.id)?'disabled':''}>${added.includes(d.id)?L('Added ✓','যোগ হয়েছে ✓'):L('Add','যোগ করুন')}</button></div>`).join('')+`<p class="note">${L('Each deck adds cards to your own review list.','প্রতিটি ডেক আপনার রিভিউ তালিকায় কার্ড যোগ করে।')}</p>`,actions:[{label:L('Close','বন্ধ'),cls:'ghost'}]});
}
async function addDeck(btn){
  const d=DECKS.find(x=>x.id===btn.dataset.id);if(!d)return;
  let n=0;
  for(const [f,b] of d.cards){await api('/api/reviews',{body:{front:f,back:b}});n++}
  saveData({decks_added:(D().decks_added||[]).concat(d.id)});
  toast(L(`${n} cards added`,`${n}টি কার্ড যোগ হয়েছে`),'ok');closeModal();loadCards();
}

/* ================= MY MISTAKES ================= */
views.mistakes={
  html(){return `<div id="mbox">${mistakesHTML()}</div>`},
  async mount(){
    try{const j=await api('/api/mistakes',{timeout:40000});S.user.mistakes=j.mistakes||[];cacheUser();const b=$('#mbox');if(b&&S.route==='mistakes')b.innerHTML=mistakesHTML()}
    catch(e){if(!S.user.mistakes.length){const b=$('#mbox');if(b)b.innerHTML=errBox(e)}}
  }
};
function mistakesHTML(){
  const ms=S.user.mistakes||[];
  if(!ms.length)return `<div class="card">${empty(L('No mistakes saved yet','এখনও কোনো ভুল সংরক্ষিত নেই'),L('Fix a sentence in Grammar fix or finish a call with Maya and your corrections appear here.','গ্রামার ফিক্সে বাক্য ঠিক করুন বা মায়ার সাথে কল শেষ করুন — সংশোধনগুলো এখানে দেখা যাবে।'),`<div style="margin-top:12px"><button class="btn primary" data-act="go" data-to="grammar">${L('Open Grammar fix','গ্রামার ফিক্স খুলুন')}</button></div>`)}</div>`;
  return `<div class="mu sm" style="margin:0 2px 8px">${ms.length} ${L('saved','টি সংরক্ষিত')}</div>`+ms.map(m=>`<div class="card"><div class="res-sec warn"><div class="k">${L('You wrote','আপনি লিখেছেন')}</div><del>${esc(m.original)}</del></div><div class="res-sec good"><div class="k">${L('Correct','সঠিক')}</div><ins>${esc(m.corrected)}</ins></div>${m.rule||m.bangla?`<div class="res-sec"><div class="k">${L('Rule','নিয়ম')}</div>${esc(m.bangla||'')}${m.bangla&&m.rule?'<br>':''}<span class="mu">${esc(m.rule||'')}</span></div>`:''}
  <div class="row wrap"><button class="btn sm" data-act="say" data-text="${esc(m.corrected)}">${ICON.vol}</button><button class="btn sm" data-act="mkCard" data-id="${esc(m.id)}">${L('Make flashcard','ফ্ল্যাশকার্ড বানান')}</button><button class="btn sm danger" data-act="delMistake" data-id="${esc(m.id)}">${L('Delete','মুছুন')}</button></div></div>`).join('');
}

/* ================= QUIZZES ================= */
const QTOPICS=['Grammar','Vocabulary','Daily life','Travel','Work','Technology'];
function qzState(){return S.qz||(S.qz={phase:'setup',kind:'mcq',level:level(),topic:'Grammar'})}
views.quiz={html(){return `<div id="qzbox">${quizHTML()}</div>`}};
function quizHTML(){
  const q=qzState();
  if(q.phase==='setup')return `<div class="card"><h3>${L('Create a quiz','কুইজ তৈরি করুন')}</h3>
  <div class="seg">${[['mcq','MCQ','MCQ'],['reading','Reading','পড়া'],['listening','Listening','শোনা']].map(k=>`<button class="${q.kind===k[0]?'on':''}" data-act="qzKind" data-k="${k[0]}">${L(k[1],k[2])}</button>`).join('')}</div>
  <label class="lb" for="qz-lv">${L('Level','লেভেল')}</label><select id="qz-lv" data-chg="qzLevel">${LEVELS.map(l=>`<option ${l===q.level?'selected':''}>${l}</option>`).join('')}</select>
  <label class="lb" for="qz-tp">${L('Topic','বিষয়')}</label><input id="qz-tp" maxlength="120" value="${esc(q.topic)}">
  <div class="chips">${QTOPICS.map(t=>`<button type="button" data-act="qzTopic" data-t="${t}">${t}</button>`).join('')}</div>
  <button class="btn primary block" data-act="qzGen">${L('Generate quiz','কুইজ বানান')}</button>
  <p class="note">${L('Questions are made by AI and scored on the server. Generating can take up to a minute.','প্রশ্ন AI বানায় এবং সার্ভারে স্কোর হয়। বানাতে এক মিনিট পর্যন্ত লাগতে পারে।')}</p></div>`;
  if(q.phase==='run'){
    const t=q.test,all=q.ans.every(a=>a!==null);
    return `<div class="row" style="margin-bottom:8px"><span class="chip">${q.kind.toUpperCase()} · ${q.level}</span><span class="grow"></span><button class="btn sm ghost" data-act="qzReset">${L('Cancel','বাতিল')}</button></div>
    ${t.kind==='reading'&&t.passage?`<div class="card"><h3>${L('Read the passage','অনুচ্ছেদটি পড়ুন')}</h3><p style="margin-top:6px;line-height:1.7">${esc(t.passage)}</p></div>`:''}
    ${t.kind==='listening'?`<div class="card"><h3>${L('Listen carefully','মনোযোগ দিয়ে শুনুন')}</h3><button class="btn cyan block" data-act="say" data-text="${esc(t.listening_script)}" style="margin-top:8px">${ICON.vol}<span>${L('Play audio','অডিও চালান')}</span></button><p class="note">${L('You can replay as many times as you need.','যতবার দরকার আবার শুনতে পারবেন।')}</p></div>`:''}
    ${t.questions.map((x,i)=>`<div class="card"><div class="mu sm">${L('Question','প্রশ্ন')} ${i+1}/${t.questions.length}</div><p style="margin:4px 0 6px"><b>${esc(x.question)}</b></p>${x.bangla?`<p class="mu sm">${esc(x.bangla)}</p>`:''}${x.options.map((o,j)=>`<button class="opt ${q.ans[i]===j?'on':''}" data-act="qzPick" data-q="${i}" data-o="${j}">${esc(o)}</button>`).join('')}</div>`).join('')}
    <button class="btn primary block" data-act="qzSubmit" ${all?'':'disabled'}>${all?L('Submit answers','উত্তর জমা দিন'):L('Answer all questions to submit','জমা দিতে সব উত্তর দিন')}</button>`;
  }
  const r=q.res,t=q.test;
  return `<div class="card glow" style="text-align:center"><div class="ring" style="--p:${r.score}"><b>${Math.round(r.score)}%</b></div><h2>${r.correct} / ${r.total} ${L('correct','সঠিক')}</h2><div style="margin-top:6px"><span class="chip ok">+${r.xp_earned} XP</span></div></div>
  ${(r.review||[]).length?t.questions.map((x,i)=>{const rv=r.review[i]||{};return `<div class="card"><p><b>${i+1}. ${esc(x.question)}</b></p>${x.options.map((o,j)=>`<div class="opt ${j===+rv.answer_index?'right':(q.ans[i]===j?'wrong':'')}">${esc(o)}</div>`).join('')}${rv.explanation?`<div class="res-sec"><div class="k">${L('Why','কেন')}</div>${esc(rv.explanation)}${rv.bangla?`<br><span class="mu">${esc(rv.bangla)}</span>`:''}</div>`:''}</div>`}).join(''):''}
  ${t.kind==='listening'&&t.listening_script?`<div class="card"><h3>${L('Transcript','ট্রান্সক্রিপ্ট')}</h3><p class="mu" style="margin-top:6px">${esc(t.listening_script)}</p></div>`:''}
  <button class="btn primary block" data-act="qzReset">${L('New quiz','নতুন কুইজ')}</button>`;
}
function qzRedraw(){const b=$('#qzbox');if(b&&S.route==='quiz'){b.innerHTML=quizHTML()}}

/* ================= 60-SECOND PITCH ================= */
const PITCH_TOPICS=[['Introduce yourself','নিজের পরিচয় দিন'],['Pitch a startup idea','একটি স্টার্টআপ আইডিয়া বলুন'],['Why should we hire you?','আপনাকে কেন নেব?'],['Describe your dream city','আপনার স্বপ্নের শহরের বর্ণনা দিন']];
const PT={st:'idle',left:60,topic:0};
views.pitch={
  html(){
    if(PT.st==='result')return pitchResultHTML();
    const rec=PT.st==='rec',proc=PT.st==='proc';
    return `<div class="card glow" style="text-align:center"><div class="mu sm">${L('Topic','বিষয়')}</div><h2 style="margin:4px 0 10px" id="ptopic">${esc(L(PITCH_TOPICS[PT.topic][0],PITCH_TOPICS[PT.topic][1]))}</h2>
    <div class="chips" style="justify-content:center">${PITCH_TOPICS.map((t,i)=>`<button type="button" class="${i===PT.topic?'on':''}" data-act="pTopic" data-i="${i}" ${rec||proc?'disabled':''}>${esc(L(t[0],t[1]))}</button>`).join('')}</div>
    <div class="ring" style="--p:${rec?(60-PT.left)/60*100:0};margin:14px auto"><b id="pleft">${rec?PT.left:60}s</b></div>
    <button class="btn ${rec?'danger':'primary'} block" data-act="pRec" ${proc?'disabled':''}>${proc?`<span class="spin"></span><span>${L('Analysing…','বিশ্লেষণ চলছে…')}</span>`:rec?ICON.stop+'<span>'+L('Stop & analyse','থামান ও বিশ্লেষণ করুন')+'</span>':ICON.mic+'<span>'+L('Start recording','রেকর্ড শুরু করুন')+'</span>'}</button></div>
    <div class="card"><h3>${L('No microphone? Type your pitch','মাইক নেই? পিচ লিখুন')}</h3><textarea id="ptext" rows="4" maxlength="5000" placeholder="${L('Type or paste your pitch here…','এখানে আপনার পিচ লিখুন…')}" ${proc?'disabled':''}></textarea><button class="btn block" style="margin-top:8px" data-act="pText" ${proc?'disabled':''}>${L('Analyse text','টেক্সট বিশ্লেষণ')}</button></div>
    <p class="note">${L('Feedback is estimated from the transcript. It does not measure real pronunciation or speed.','ফিডব্যাক ট্রান্সক্রিপ্ট থেকে অনুমান করা। এটি আসল উচ্চারণ বা গতি মাপে না।')}</p>`;
  }
};
function pitchResultHTML(){
  const p=PT.res||{};
  return `<div class="card glow"><h2>${L('Your pitch feedback','আপনার পিচ ফিডব্যাক')}</h2>
  <div class="meter" style="margin-top:10px"><span>${L('Clarity','স্পষ্টতা')}</span><div class="bar" style="margin:0"><i style="width:${Math.min(100,+p.clarity||0)}%"></i></div><b>${Math.round(+p.clarity||0)}</b></div>
  <div class="meter"><span>${L('Confidence','আত্মবিশ্বাস')}</span><div class="bar" style="margin:0"><i style="width:${Math.min(100,+p.confidence||0)}%"></i></div><b>${Math.round(+p.confidence||0)}</b></div>
  ${p.pace?`<div class="res-sec"><div class="k">${L('Pace (from transcript)','গতি (ট্রান্সক্রিপ্ট থেকে)')}</div>${esc(typeof p.pace==='string'?p.pace:JSON.stringify(p.pace))}</div>`:''}
  ${p.tip?`<div class="res-sec good"><div class="k">${L('Tip','টিপ')}</div>${esc(p.tip)}</div>`:''}</div>
  ${PT.text?`<div class="card"><h3>${L('What we heard','যা শোনা গেছে')}</h3><p class="mu" style="margin-top:6px">${esc(PT.text)}</p></div>`:''}
  <button class="btn primary block" data-act="pAgain">${L('Try again','আবার চেষ্টা করুন')}</button>`;
}
async function pitchAnalyse(text,secs){
  PT.st='proc';render();
  try{
    const res=await api('/api/ai/pitch',{body:{text},timeout:60000});
    PT.res=res;PT.text=text;PT.st='result';
    if(secs>=10)api('/api/events',{body:{event:'speaking_session',minutes:Math.max(1,Math.round(secs/60))}}).then(r=>{toast('+'+r.xp_earned+' XP','ok');refreshStats()}).catch(()=>{});
  }catch(e){PT.st='idle';toast(e.message,'err',5200)}
  if(S.route==='pitch')render();
}
async function pitchRec(){
  if(PT.st==='rec'){await pitchStop();return}
  if(!micSupported()){toast(L('Recording is not supported here. Type your pitch below.','এখানে রেকর্ডিং সমর্থিত নয়। নিচে পিচ লিখুন।'),'info',5200);return}
  try{PT.stream=await getMic()}catch(e){toast(micError(e),'err',7000);return}
  PT.rec=makeRec(PT.stream);PT.rec.start();PT.st='rec';PT.left=60;render();
  PT.tm=setInterval(()=>{
    PT.left--;
    if(PT.left<=0){pitchStop();return}
    const el=$('#pleft');if(el)el.textContent=PT.left+'s';
    const r=$('.ring');if(r)r.style.setProperty('--p',(60-PT.left)/60*100);
  },1000);
}
async function pitchStop(){
  clearInterval(PT.tm);
  const r=PT.rec;PT.rec=null;if(!r)return;
  PT.st='proc';if(S.route==='pitch')render();
  const {blob,ms}=await r.stop();
  if(PT.stream){PT.stream.getTracks().forEach(t=>t.stop());PT.stream=null}
  if(ms<1500||blob.size<2000){PT.st='idle';toast(L('Recording too short. Speak for at least a few seconds.','রেকর্ডিং খুব ছোট। অন্তত কয়েক সেকেন্ড বলুন।'));if(S.route==='pitch')render();return}
  try{
    const text=await transcribe(blob);
    if(!text){PT.st='idle';toast(L('No speech detected. Try again.','কোনো কথা শোনা যায়নি। আবার চেষ্টা করুন।'));if(S.route==='pitch')render();return}
    await pitchAnalyse(text,ms/1000);
  }catch(e){PT.st='idle';toast(L('Transcription failed: ','ট্রান্সক্রিপশন ব্যর্থ: ')+e.message,'err',5200);if(S.route==='pitch')render()}
}

/* ================= ACADEMY ================= */
S.ac={cid:null,idx:null};S.lessons={};
const lessonKey=(c,i)=>c+':'+i;
const lessonDone=(c,i)=>(D().completed_lessons||[]).includes(lessonKey(c,i));
views.academy={
  html(){return `<div id="abox">${spin()}</div>`},
  async mount(){
    if(!S.courses){
      try{const j=await api('/api/courses',{timeout:45000});S.courses=j.courses||[]}
      catch(e){const b=$('#abox');if(b)b.innerHTML=errBox(e);return}
    }
    drawAcademy();
  }
};
function drawAcademy(){
  const box=$('#abox');if(!box||S.route!=='academy')return;
  const {cid,idx}=S.ac,course=(S.courses||[]).find(c=>c.id===cid);
  if(!course){
    box.innerHTML=(S.courses||[]).map(c=>{
      const done=c.lessons.filter((_,i)=>lessonDone(c.id,i)).length;
      return `<button class="li" data-act="acOpen" data-id="${esc(c.id)}"><div class="ic">${esc(c.level)}</div><div class="t"><b>${esc(c.title)}</b>${c.level===level()?` <span class="chip ok">${L('Your level','আপনার লেভেল')}</span>`:''}<small>${esc(c.description)}</small><div class="bar"><i style="width:${Math.round(done/c.lessons.length*100)}%"></i></div></div><span class="mu sm">${done}/${c.lessons.length}</span></button>`;
    }).join('')||empty(L('No courses available','কোনো কোর্স নেই'));
    return;
  }
  if(idx==null){
    box.innerHTML=`<button class="btn sm ghost" data-act="acBack">${ICON.back}<span>${L('All courses','সব কোর্স')}</span></button><div class="sec-h"><h2>${esc(course.title)}</h2><span class="chip">${esc(course.level)}</span></div>`+
    course.lessons.map((l,i)=>`<button class="li ${lessonDone(cid,i)?'done':''}" data-act="lsOpen" data-i="${i}"><div class="ic">${lessonDone(cid,i)?'✓':i+1}</div><div class="t"><b>${esc(l[0])}</b><small>${esc(l[1])}</small></div></button>`).join('');
    return;
  }
  const key=lessonKey(cid,idx),ls=S.lessons[key],t=course.lessons[idx];
  const head=`<button class="btn sm ghost" data-act="lsBack">${ICON.back}<span>${esc(course.title)}</span></button><div class="sec-h"><h2>${esc(t[0])}</h2><span class="chip">${esc(course.level)}</span></div>`;
  if(!ls){box.innerHTML=head+`<div class="card">${spin()}<p class="note" style="text-align:center">${L('Maya is preparing your lesson (up to a minute).','মায়া আপনার লেসন তৈরি করছে (এক মিনিট পর্যন্ত লাগতে পারে)।')}</p></div>`;return}
  if(ls.error){box.innerHTML=head+errBox(ls.error,'lsRetry');return}
  box.innerHTML=head+`<div class="card">${ls.ai_generated?'':`<div class="note" style="margin:0 0 8px">${L('AI lesson unavailable — showing the course summary.','AI লেসন পাওয়া যায়নি — কোর্সের সারসংক্ষেপ দেখানো হচ্ছে।')}</div>`}<div class="md">${md(ls.content)}</div></div>
  <div class="card"><h3>${L('Practice','অনুশীলন')}</h3><p class="mu" style="margin:4px 0">${esc(ls.practice_prompt||'')}</p><textarea id="lsp" rows="3" maxlength="1500" placeholder="${L('Write your answer…','আপনার উত্তর লিখুন…')}"></textarea>
  <button class="btn block" style="margin-top:8px" data-act="lsCheck">${L('Check with Maya','মায়াকে দিয়ে চেক করান')}</button><div id="lsout"></div></div>
  <button class="btn primary block" data-act="lsComplete" ${lessonDone(cid,idx)?'disabled':''}>${lessonDone(cid,idx)?L('Completed ✓','সম্পন্ন ✓'):L('Mark complete (+5 XP)','সম্পন্ন করুন (+৫ XP)')}</button>`;
}
async function openLesson(cid,idx){
  S.ac={cid,idx};drawAcademy();
  const key=lessonKey(cid,idx);
  if(S.lessons[key]&&!S.lessons[key].error){drawAcademy();return}
  try{S.lessons[key]=await api(`/api/courses/${encodeURIComponent(cid)}/lessons/${idx}`,{timeout:60000})}
  catch(e){S.lessons[key]={error:e.message}}
  drawAcademy();
}

/* ================= DOCUMENTS ================= */
const DOC_TASKS=[['explain','Explain it simply','সহজ করে বুঝিয়ে দিন'],['summarize','Summarise','সারসংক্ষেপ'],['vocabulary','List key vocabulary','গুরুত্বপূর্ণ শব্দ তালিকা'],['translate_bn','Translate to Bengali','বাংলায় অনুবাদ'],['questions','Make practice questions','অনুশীলন প্রশ্ন বানান']];
views.docs={
  html(){return `<div class="card"><h3>${L('Document assistant','ডকুমেন্ট সহকারী')}</h3><p class="mu sm">${L('Upload a text PDF, TXT/MD/CSV or a photo of text (max 8 MB).','টেক্সট PDF, TXT/MD/CSV বা লেখার ছবি আপলোড করুন (সর্বোচ্চ ৮ MB)।')}</p>
  <label class="lb" for="dfile">${L('File','ফাইল')}</label><input type="file" id="dfile" accept=".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,image/*">
  <label class="lb" for="dtask">${L('What should Maya do?','মায়া কী করবে?')}</label><select id="dtask">${DOC_TASKS.map(t=>`<option value="${t[0]}">${esc(L(t[1],t[2]))}</option>`).join('')}</select>
  <button class="btn primary block" style="margin-top:12px" data-act="docGo">${L('Analyse','বিশ্লেষণ করুন')}</button>
  <p class="note">${L('Photos need the server OCR model; scanned PDFs are not supported — upload a page photo instead.','ছবির জন্য সার্ভারে OCR মডেল লাগে; স্ক্যান করা PDF সমর্থিত নয় — পেজের ছবি দিন।')}</p></div><div id="dout"></div>`}
};

/* ================= PROGRESS ================= */
const BADGES={first_step:['🌱','First step','প্রথম ধাপ'],quiz_starter:['🧠','Quiz starter','কুইজ শুরু'],xp_100:['💯','100 XP','১০০ XP'],xp_500:['🏆','500 XP','৫০০ XP'],consistent_learner:['🔥','Consistent learner','ধারাবাহিক শিক্ষার্থী']};
const SKILL_NAMES={quiz:['Quiz','কুইজ'],writing:['Writing','লেখা'],speaking:['Speaking','বলা'],reading:['Reading','পড়া'],placement:['Placement','প্লেসমেন্ট']};
views.progress={
  html(){return `<div id="pbox">${spin()}</div>`},
  async mount(){
    const box=$('#pbox');
    try{
      const [pg,bd]=await Promise.all([api('/api/progress',{timeout:45000}),api('/api/badges',{timeout:45000})]);
      if(S.route!=='progress'||!$('#pbox'))return;
      const d=D(),map={};(pg.weekly||[]).forEach(r=>{map[r.day]=r});
      const days=[];for(let i=6;i>=0;i--){const dt=new Date(Date.now()-i*864e5),k=utcDay(dt);days.push({k,lab:dt.toLocaleDateString(S.lang==='bn'?'bn-BD':'en-US',{weekday:'short'}),m:+(map[k]&&map[k].minutes)||0,x:+(map[k]&&map[k].xp)||0})}
      const mx=Math.max(1,...days.map(x=>x.m));
      const earned=(bd.badges||[]).map(b=>b.badge_key);
      const agg={};(pg.attempts||[]).forEach(a=>{if(String(a.kind).endsWith('_pending'))return;(agg[a.kind]=agg[a.kind]||[]).push(+a.score||0)});
      const skills=Object.keys(agg).map(k=>[k,Math.round(agg[k].reduce((a,b)=>a+b,0)/agg[k].length),agg[k].length]);
      $('#pbox').innerHTML=`<div class="grid2"><div class="stat"><span class="k">${L('Total XP','মোট XP')}</span><b class="v">${+d.xp||pg.earned_xp||0}</b></div><div class="stat"><span class="k">${L('Total minutes','মোট মিনিট')}</span><b class="v">${Math.round(pg.total_minutes||0)}</b></div></div>
      <div class="card"><h3>${L('Last 7 days (minutes)','গত ৭ দিন (মিনিট)')}</h3><div class="chart">${days.map(x=>`<div title="${x.m} min"><span>${x.m||''}</span><i style="height:${Math.max(3,Math.round(x.m/mx*88))}%"></i><span>${esc(x.lab)}</span></div>`).join('')}</div></div>
      <div class="card"><h3>${L('Badges','ব্যাজ')}</h3><div class="grid3" style="margin:10px 0 0">${Object.keys(BADGES).map(k=>`<div class="badge ${earned.includes(k)?'':'lock'}"><span class="e">${BADGES[k][0]}</span>${esc(L(BADGES[k][1],BADGES[k][2]))}</div>`).join('')}</div></div>
      <div class="card"><h3>${L('Skill map','স্কিল ম্যাপ')}</h3>${skills.length?skills.map(s=>`<div class="meter"><span>${esc(SKILL_NAMES[s[0]]?L(SKILL_NAMES[s[0]][0],SKILL_NAMES[s[0]][1]):s[0])}</span><div class="bar" style="margin:0"><i style="width:${s[1]}%"></i></div><b>${s[1]}</b></div>`).join('')+`<p class="note">${L('Average of your real quiz and assessment scores.','আপনার আসল কুইজ ও অ্যাসেসমেন্ট স্কোরের গড়।')}</p>`:`<p class="mu sm" style="margin-top:6px">${L('Complete a quiz or assessment to see your skills here.','স্কিল দেখতে একটি কুইজ বা অ্যাসেসমেন্ট শেষ করুন।')}</p>`}</div>`;
    }catch(e){if(box)box.innerHTML=errBox(e)}
  }
};

/* ================= LEADERBOARD ================= */
views.leaders={
  html(){return `<div id="lbox">${spin()}</div>`},
  async mount(){
    const box=$('#lbox');
    try{
      const j=await api('/api/leaderboard',{timeout:45000});if(S.route!=='leaders'||!$('#lbox'))return;
      const me=(S.uid||'').slice(-4).padStart(4,'•'),rows=j.leaderboard||[];
      $('#lbox').innerHTML=rows.length?rows.map((r,i)=>`<div class="rank ${r.user_id===me?'me':''}"><span class="n">${i+1}</span><div class="grow"><b>${esc(r.display)}</b>${r.user_id===me?` <span class="chip">${L('You','আপনি')}</span>`:''}<div class="mu sm">ID …${esc(r.user_id)}</div></div><b>${r.xp} XP</b></div>`).join('')+`<p class="note">${esc(j.note||'')}</p>`:`<div class="card">${empty(L('No rankings yet','এখনও কোনো র‍্যাংকিং নেই'),L('Practise to earn XP and be the first on the board.','XP অর্জন করে প্রথম হোন।'))}</div>`;
    }catch(e){if(box)box.innerHTML=errBox(e)}
  }
};

/* ================= PROFILE ================= */
views.profile={
  html(){
    const p=P(),d=D();
    return `<div class="card"><h3>${L('Your profile','আপনার প্রোফাইল')}</h3>
    <label class="lb" for="pf-name">${L('Name','নাম')}</label><input id="pf-name" maxlength="60" value="${esc(p.name||'')}">
    <label class="lb" for="pf-level">${L('CEFR level','CEFR লেভেল')}</label><select id="pf-level">${LEVELS.map(l=>`<option ${l===level()?'selected':''}>${l}</option>`).join('')}</select>
    <label class="lb" for="pf-goal">${L('Learning goal','শেখার লক্ষ্য')}</label><input id="pf-goal" maxlength="100" value="${esc(p.goal||d.goal||'')}" placeholder="${L('e.g. Job interviews','যেমন: জব ইন্টারভিউ')}">
    <label class="lb" for="pf-daily">${L('Daily goal','দৈনিক লক্ষ্য')}</label><select id="pf-daily">${[5,10,20].map(n=>`<option value="${n}" ${n===dailyGoal()?'selected':''}>${n} ${L('minutes','মিনিট')}</option>`).join('')}</select>
    <label class="lb" for="pf-speed">${L('Voice speed','ভয়েসের গতি')}</label><select id="pf-speed">${[['slow','Slow','ধীর'],['normal','Normal','স্বাভাবিক'],['fast','Fast','দ্রুত']].map(s=>`<option value="${s[0]}" ${(p.voice_speed||'normal')===s[0]?'selected':''}>${esc(L(s[1],s[2]))}</option>`).join('')}</select>
    <label class="lb">${L('App language','অ্যাপের ভাষা')}</label><div class="seg"><button data-act="setLang" data-l="en" class="${S.lang==='en'?'on':''}">English</button><button data-act="setLang" data-l="bn" class="${S.lang==='bn'?'on':''}">বাংলা</button></div>
    <button class="btn primary block" style="margin-top:12px" data-act="profSave">${L('Save profile','প্রোফাইল সংরক্ষণ')}</button></div>
    <div class="card"><h3>${L('Admin check','অ্যাডমিন চেক')}</h3><p class="mu sm">${L('Read-only overview. The token is never stored.','শুধু দেখার ওভারভিউ। টোকেন সংরক্ষণ হয় না।')}</p><input id="adm" type="password" autocomplete="off" placeholder="ADMIN_TOKEN" style="margin-top:8px"><button class="btn block" style="margin-top:8px" data-act="adminCheck">${L('Check access','অ্যাক্সেস যাচাই')}</button><div id="admout"></div></div>
    <div class="card flat"><h3>${L('Connection','সংযোগ')}</h3><p class="mu sm" style="margin:4px 0">${L('Sign-in','লগইন')}: ${S.auth==='tg'?'Telegram':L('Browser session','ব্রাউজার সেশন')} · ID …${esc((S.uid||'').slice(-4))}</p>
    <label class="lb" for="apib">API ${L('server URL','সার্ভার URL')}</label><input id="apib" value="${esc(API)}" inputmode="url" autocapitalize="off">
    <div class="row" style="margin-top:8px"><button class="btn grow" data-act="apiSave">${L('Save URL','URL সংরক্ষণ')}</button><button class="btn danger grow" data-act="resetAll">${L('Reset this device','এই ডিভাইস রিসেট')}</button></div></div>`;
  }
};

/* ================= LEARNING LAB ================= */
const LAB=[['placement','Placement test','প্লেসমেন্ট টেস্ট','Find your CEFR level','আপনার CEFR লেভেল জানুন'],['plan','Study planner','স্টাডি প্ল্যানার','Daily tasks for your goal','লক্ষ্য অনুযায়ী দৈনিক কাজ'],['modes','AI modes','AI মোড','Writing, grammar, translation…','লেখা, গ্রামার, অনুবাদ…'],['roadmap','8-week roadmap','৮ সপ্তাহের রোডম্যাপ','A plan to reach your goal','লক্ষ্যে পৌঁছানোর পরিকল্পনা'],['memory','Memory teacher','মেমোরি টিচার','Tell Maya how you learn best','কীভাবে শিখলে ভালো হয় মায়াকে বলুন'],['assess','Writing & speaking check','লেখা ও বলা মূল্যায়ন','Practice assessment with feedback','ফিডব্যাকসহ অনুশীলন মূল্যায়ন']];
S.lab=null;S.pl={phase:'idle'};
views.lab={
  html(){
    if(!S.lab)return LAB.map(t=>`<button class="li" data-act="labOpen" data-t="${t[0]}"><div class="ic">${t[0][0].toUpperCase()}</div><div class="t"><b>${esc(L(t[1],t[2]))}</b><small>${esc(L(t[3],t[4]))}</small></div></button>`).join('');
    const t=LAB.find(x=>x[0]===S.lab);
    return `<button class="btn sm ghost" data-act="labBack">${ICON.back}<span>${L('Lab','ল্যাব')}</span></button><div class="sec-h"><h2>${esc(L(t[1],t[2]))}</h2></div><div id="labbox">${labHTML()}</div>`;
  },
  mount(){if(S.lab==='plan')loadPlanTool();if(S.lab==='memory')loadMemory()}
};
const labRedraw=()=>{const b=$('#labbox');if(b&&S.route==='lab')b.innerHTML=labHTML()};
function labHTML(){
  const t=S.lab;
  if(t==='placement'){
    const q=S.pl;
    if(q.phase==='idle')return `<div class="card"><p class="mu">${L('12 questions on grammar, vocabulary and reading. Your level is estimated and saved to your profile. This is a learning estimate, not an official CEFR certificate.','ব্যাকরণ, শব্দভান্ডার ও পড়ার ১২টি প্রশ্ন। আপনার লেভেল অনুমান করে প্রোফাইলে সংরক্ষণ হবে। এটি শেখার অনুমান, অফিসিয়াল CEFR সনদ নয়।')}</p><label class="lb" for="pl-lv">${L('Where should the test start?','টেস্ট কোন লেভেল থেকে শুরু হবে?')}</label><select id="pl-lv">${LEVELS.map(l=>`<option ${l===level()?'selected':''}>${l}</option>`).join('')}</select><button class="btn primary block" style="margin-top:12px" data-act="plStart">${L('Start test','টেস্ট শুরু করুন')}</button><p class="note">${L('You can generate up to 6 tests per day.','দিনে সর্বোচ্চ ৬টি টেস্ট নেওয়া যায়।')}</p></div>`;
    if(q.phase==='run'){const all=q.ans.every(a=>a!==null);return q.test.questions.map((x,i)=>`<div class="card"><div class="mu sm">${i+1}/${q.test.questions.length} · ${esc(x.skill||'')}</div><p style="margin:4px 0"><b>${esc(x.question)}</b></p>${x.options.map((o,j)=>`<button class="opt ${q.ans[i]===j?'on':''}" data-act="plPick" data-q="${i}" data-o="${j}">${esc(o)}</button>`).join('')}</div>`).join('')+`<button class="btn primary block" data-act="plSubmit" ${all?'':'disabled'}>${all?L('Submit test','টেস্ট জমা দিন'):L('Answer all questions','সব প্রশ্নের উত্তর দিন')}</button>`}
    const r=q.res;return `<div class="card glow" style="text-align:center"><div class="mu">${L('Your estimated level','আপনার আনুমানিক লেভেল')}</div><div style="font-size:3rem;font-weight:700;margin:4px 0">${esc(r.level)}</div><div class="mu">${r.correct}/${r.total} ${L('correct','সঠিক')} · ${r.score}%</div><p class="note">${esc(r.note||'')}</p><button class="btn primary block" style="margin-top:10px" data-act="plDone">${L('Back to Lab','ল্যাবে ফিরুন')}</button></div>`;
  }
  if(t==='plan')return `<div class="card"><label class="lb" for="sp-goal" style="margin-top:0">${L('Daily goal','দৈনিক লক্ষ্য')}</label><select id="sp-goal" data-chg="planGoal">${[5,10,20].map(n=>`<option value="${n}" ${n===dailyGoal()?'selected':''}>${n} ${L('minutes','মিনিট')}</option>`).join('')}</select></div><div class="card" id="plbox">${spin()}</div>`;
  if(t==='modes')return `<div class="card"><label class="lb" for="md-m" style="margin-top:0">${L('Mode','মোড')}</label><select id="md-m">${[['writing','Writing review','লেখা রিভিউ'],['grammar','Grammar teacher','গ্রামার শিক্ষক'],['translation','Translate Bengali ⇄ English','অনুবাদ বাংলা ⇄ ইংরেজি'],['conversation','Conversation partner','কথোপকথন সঙ্গী'],['interview','Mock interview','মক ইন্টারভিউ'],['ielts','IELTS-style practice','IELTS-স্টাইল অনুশীলন'],['business','Business English','বিজনেস ইংরেজি'],['explain','Explain a topic','বিষয় বুঝিয়ে দিন']].map(m=>`<option value="${m[0]}">${esc(L(m[1],m[2]))}</option>`).join('')}</select><label class="lb" for="md-t">${L('Your text or question','আপনার লেখা বা প্রশ্ন')}</label><textarea id="md-t" rows="4" maxlength="5000"></textarea><button class="btn primary block" style="margin-top:10px" data-act="modeGo">${L('Ask Maya','মায়াকে জিজ্ঞাসা করুন')}</button></div><div id="mdout"></div>`;
  if(t==='roadmap')return `<div class="card"><label class="lb" for="rm-g" style="margin-top:0">${L('Your goal','আপনার লক্ষ্য')}</label><input id="rm-g" maxlength="100" value="${esc(P().goal||D().goal||'')}" placeholder="${L('e.g. Speak fluently at work','যেমন: অফিসে সাবলীলভাবে কথা বলা')}"><label class="lb" for="rm-l">${L('Level','লেভেল')}</label><select id="rm-l">${LEVELS.map(l=>`<option ${l===level()?'selected':''}>${l}</option>`).join('')}</select><button class="btn primary block" style="margin-top:10px" data-act="rmGo">${L('Build my roadmap','রোডম্যাপ বানান')}</button></div><div id="rmout">${S.roadmap?roadmapHTML(S.roadmap):''}</div>`;
  if(t==='memory')return `<div class="card"><p class="mu sm">${L('Maya uses these notes in every conversation. You control them.','মায়া প্রতিটি কথোপকথনে এই নোটগুলো ব্যবহার করে। নিয়ন্ত্রণ আপনার হাতে।')}</p><label class="lb" for="mm-k">${L('Type','ধরন')}</label><select id="mm-k"><option value="learning_preference">${L('Learning preference','শেখার পছন্দ')}</option><option value="goal">${L('Goal','লক্ষ্য')}</option><option value="weakness">${L('Weak area','দুর্বল দিক')}</option></select><label class="lb" for="mm-c">${L('Note','নোট')}</label><textarea id="mm-c" rows="2" maxlength="1200" placeholder="${L('e.g. Explain grammar with short examples','যেমন: ছোট উদাহরণ দিয়ে গ্রামার বোঝাও')}"></textarea><button class="btn primary block" style="margin-top:8px" data-act="memAdd">${L('Save note','নোট সংরক্ষণ')}</button></div><div id="membox">${spin()}</div>`;
  if(t==='assess')return `<div class="card"><div class="seg">${[['writing','Writing','লেখা'],['speaking','Speaking','বলা'],['reading','Reading summary','পড়া']].map(k=>`<button class="${(S.asKind||'writing')===k[0]?'on':''}" data-act="asKind" data-k="${k[0]}">${L(k[1],k[2])}</button>`).join('')}</div><label class="lb" for="as-t">${(S.asKind||'writing')==='speaking'?L('Your spoken answer (transcript)','আপনার মৌখিক উত্তর (ট্রান্সক্রিপ্ট)'):L('Your text','আপনার লেখা')}</label><textarea id="as-t" rows="6" maxlength="6000"></textarea><div class="row" style="margin-top:10px">${(S.asKind||'writing')==='speaking'?`<button class="btn" data-act="asRec" id="asrec">${ICON.mic}<span>${L('Record','রেকর্ড')}</span></button>`:''}<button class="btn primary grow" data-act="asGo">${L('Assess','মূল্যায়ন করুন')}</button></div><p class="note">${L('Practice feedback only — not an official exam score.','শুধু অনুশীলন ফিডব্যাক — অফিসিয়াল পরীক্ষার স্কোর নয়।')}</p></div><div id="asout"></div>`;
  return '';
}
async function loadPlanTool(){
  const b=$('#plbox');
  try{const j=await api('/api/study-plan',{body:{daily_goal:+($('#sp-goal')||{}).value||dailyGoal()},timeout:45000});S.plan=j;const e=$('#plbox');if(e)e.innerHTML=planHTML(j)}
  catch(e){if(b)b.innerHTML=errBox(e)}
}
async function loadMemory(){
  const b=$('#membox');
  try{
    const j=await api('/api/memory',{timeout:40000});const e=$('#membox');if(!e)return;
    const ms=j.memories||[];
    e.innerHTML=ms.length?ms.map(m=>`<div class="li static"><div class="t">${esc(m.content)}<small>${esc(m.kind)}</small></div><button class="btn sm danger" data-act="memDel" data-id="${esc(m.id)}">${L('Delete','মুছুন')}</button></div>`).join(''):`<div class="card">${empty(L('No notes yet','এখনও কোনো নোট নেই'),L('Add a note so Maya can teach your way.','নোট যোগ করুন যাতে মায়া আপনার মতো করে শেখাতে পারে।'))}</div>`;
  }catch(e){if(b)b.innerHTML=errBox(e,'memRetry')}
}
function roadmapHTML(w){
  return (w||[]).map(x=>`<div class="card"><div class="row"><span class="chip">${L('Week','সপ্তাহ')} ${esc(x.week)}</span><b class="grow">${esc(x.focus||'')}</b></div>${x.outcomes?`<h4>${L('Outcomes','ফলাফল')}</h4>${fmt(x.outcomes)}`:''}${x.activities?`<h4>${L('Activities','কাজ')}</h4>${fmt(x.activities)}`:''}${x.checkpoint?`<div class="res-sec good"><div class="k">${L('Checkpoint','চেকপয়েন্ট')}</div>${fmt(x.checkpoint)}</div>`:''}</div>`).join('')||empty(L('No roadmap returned','কোনো রোডম্যাপ আসেনি'));
}
function assessHTML(a){
  const crit=a.criteria,num=v=>typeof v==='number'||/^\d+(\.\d+)?$/.test(String(v));
  const crHtml=crit&&typeof crit==='object'&&!Array.isArray(crit)?Object.entries(crit).map(([k,v])=>num(v)?`<div class="meter"><span>${esc(k)}</span><div class="bar" style="margin:0"><i style="width:${Math.min(100,(+v<=10?+v*10:+v))}%"></i></div><b>${Math.round(+v)}</b></div>`:`<div class="res-sec"><div class="k">${esc(k)}</div>${fmt(v)}</div>`).join(''):fmt(crit);
  const o=Math.max(0,Math.min(100,Math.round(+a.overall||0)));
  return `<div class="card glow"><div class="row"><div class="ring" style="--p:${o}"><b>${o}</b></div><div class="grow"><h2>${L('Overall','সামগ্রিক')}</h2><div class="mu sm">${L('Practice estimate','অনুশীলনের অনুমান')}</div></div></div>${crHtml}</div>
  ${a.strengths?`<div class="card"><h3>${L('Strengths','শক্তির জায়গা')}</h3>${fmt(a.strengths)}</div>`:''}${a.improvements?`<div class="card"><h3>${L('To improve','উন্নতির জায়গা')}</h3>${fmt(a.improvements)}</div>`:''}${a.corrected_sample?`<div class="card"><h3>${L('Corrected sample','সংশোধিত নমুনা')}</h3><div class="md" style="margin-top:6px">${fmt(a.corrected_sample)}</div></div>`:''}${a.next_practice?`<div class="card"><h3>${L('Next practice','পরবর্তী অনুশীলন')}</h3>${fmt(a.next_practice)}</div>`:''}`;
}

/* ================= ONBOARDING ================= */
const GOALS=[['Speaking fluently','সাবলীলভাবে বলা'],['Job interviews','জব ইন্টারভিউ'],['IELTS / study abroad','IELTS / বিদেশে পড়াশোনা'],['Travel','ভ্রমণ'],['Daily life','দৈনন্দিন জীবন']];
S.ob={step:1,name:P().name||'',goal:'',level:'',daily:10};
views.onboarding={
  html(){
    const o=S.ob,dots=`<div class="dots">${[1,2,3].map(i=>`<i class="${i<=o.step?'on':''}"></i>`).join('')}</div>`;
    let body='';
    if(o.step===1)body=`<h1>${L('Welcome to Sir English AI','Sir English AI-তে স্বাগতম')}</h1><p class="mu" style="margin:6px 0 14px">${L('Let’s set up your academy in three quick steps.','তিনটি ছোট ধাপে আপনার একাডেমি সাজিয়ে নিই।')}</p><label class="lb" for="ob-name">${L('What should Coach Maya call you?','কোচ মায়া আপনাকে কী নামে ডাকবে?')}</label><input id="ob-name" maxlength="60" value="${esc(o.name)}"><label class="lb">${L('Your main goal','আপনার মূল লক্ষ্য')}</label><div class="chips">${GOALS.map(g=>`<button type="button" class="${o.goal===g[0]?'on':''}" data-act="obGoal" data-g="${esc(g[0])}">${esc(L(g[0],g[1]))}</button>`).join('')}</div>`;
    if(o.step===2)body=`<h1>${L('Your English level','আপনার ইংরেজির লেভেল')}</h1><p class="mu" style="margin:6px 0 14px">${L('Pick your level, or take a short placement test later.','লেভেল বেছে নিন, অথবা পরে ছোট প্লেসমেন্ট টেস্ট দিন।')}</p><div class="chips">${LEVELS.map(l=>`<button type="button" class="${o.level===l?'on':''}" data-act="obLevel" data-l="${l}">${l}</button>`).join('')}<button type="button" class="${o.level==='?'?'on':''}" data-act="obLevel" data-l="?">${L('Not sure — test me','জানি না — টেস্ট নিন')}</button></div><p class="note">A1 = ${L('beginner','শুরুর স্তর')} → C2 = ${L('near native','প্রায় নেটিভ')}</p>`;
    if(o.step===3)body=`<h1>${L('Daily practice goal','দৈনিক অনুশীলনের লক্ষ্য')}</h1><p class="mu" style="margin:6px 0 14px">${L('Short and regular beats long and rare.','ছোট কিন্তু নিয়মিত অনুশীলনই সেরা।')}</p><div class="chips">${[5,10,20].map(n=>`<button type="button" class="${o.daily===n?'on':''}" data-act="obDaily" data-n="${n}">${n} ${L('min / day','মিনিট / দিন')}</button>`).join('')}</div>`;
    return `<div class="ob">${dots}<div class="grow">${body}</div><div class="row" style="margin-top:18px">${o.step>1?`<button class="btn" data-act="obPrev">${L('Back','পিছনে')}</button>`:''}<button class="btn primary grow" data-act="obNext">${o.step<3?L('Continue','চালিয়ে যান'):L('Finish','শেষ করুন')}</button></div></div>`;
  }
};

/* ================= ACTIONS ================= */
const copyText=async t=>{try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(x){}a.remove()}toast(L('Copied','কপি হয়েছে'),'ok',1800)};
const ACT={
  go:el=>go(el.dataset.to),
  retry:()=>{const v=views[S.route];if(v&&v.mount)v.mount()},
  memRetry:()=>loadMemory(),
  lsRetry:()=>{delete S.lessons[lessonKey(S.ac.cid,S.ac.idx)];openLesson(S.ac.cid,S.ac.idx)},
  say:el=>{const t=el.dataset.text;if(!t)return;if(C&&C.active){speakReply(t);return}return busy(el,()=>Aud.speak(t))},
  copy:el=>copyText(el.dataset.text||''),
  /* home / plan */
  async planDone(el){
    const id=el.dataset.id,pl=S.plan;if(!pl||(pl.completed||[]).includes(id))return;
    await busy(el,async()=>{
      const j=await api('/api/study-plan/complete',{body:{date:pl.date,task_id:id}});
      pl.completed=j.completed||pl.completed;
      if(j.xp_earned)toast('+'+j.xp_earned+' XP','ok',2000);
      S.user.data.xp=(+S.user.data.xp||0)+(j.xp_earned||0);
      if(S.route==='home')render();else{const b=$('#plbox');if(b)b.innerHTML=planHTML(pl)}
      refreshStats();
    });
  },
  /* maya */
  startCall:el=>busy(el,startCall),
  sendText,mic:micTap,mute:muteToggle,endCall,
  retryStart(el){const b=el.closest('.b');if(b)b.remove();if(C&&C.active&&!C.busy){C.busy=true;aiTurn('__START__')}},
  practiceAgain(){S.report=null;render()},
  backHome(){S.report=null;go('home')},
  retryReport(el){const sn=S.report&&S.report.snap;if(sn)busy(el,()=>buildReport(sn))},
  /* grammar */
  grammar(el){
    const t=($('#gtxt').value||'').trim();S.gIn=t;
    if(!t){toast(L('Write something first.','আগে কিছু লিখুন।'));return}
    return busy(el,async()=>{
      const r=await api('/api/ai/grammar',{body:{text:t},timeout:50000});
      const norm=s=>String(s||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
      if(r.correct&&norm(r.correct)!==norm(t)){try{await saveMistake({original:t,corrected:r.correct,natural:r.natural,professional:r.professional,bangla:r.bangla,rule:typeof r.rule==='string'?r.rule:JSON.stringify(r.rule||'')});r.saved=true}catch(e){}}
      S.gRes=r;const o=$('#gout');if(o)o.innerHTML=grammarHTML(r);
    });
  },
  clearG(){S.gIn='';S.gRes=null;render()},
  /* vocab */
  flip(){S.flip=!S.flip;drawVocab()},
  rate(el){
    const c=(S.cards||[])[S.ci||0];if(!c)return;
    return busy(el,async()=>{
      await api('/api/reviews/rate',{body:{id:c.id,rating:el.dataset.r}});
      api('/api/events',{body:{event:'flashcard_review'}}).then(()=>refreshStats()).catch(()=>{});
      S.ci=(S.ci||0)+1;S.flip=false;
      if(S.ci>=S.cards.length){await loadCards()}else drawVocab();
    });
  },
  addCard:addCardModal,decks:decksModal,
  addDeck:el=>busy(el,()=>addDeck(el)),
  mkCard(el){
    const m=S.user.mistakes.find(x=>x.id===el.dataset.id);if(!m)return;
    return busy(el,async()=>{await api('/api/reviews',{body:{front:m.original,back:m.corrected+(m.rule?' — '+m.rule:'')}});toast(L('Flashcard added','ফ্ল্যাশকার্ড যোগ হয়েছে'),'ok')});
  },
  async delMistake(el){
    if(!await confirmBox(L('Delete this mistake?','এই ভুলটি মুছবেন?'),L('It will be removed from your notebook.','এটি আপনার নোটবুক থেকে মুছে যাবে।'),L('Delete','মুছুন'),true))return;
    await busy(el,async()=>{await api('/api/mistakes/delete',{body:{id:el.dataset.id}});S.user.mistakes=S.user.mistakes.filter(x=>x.id!==el.dataset.id);cacheUser();const b=$('#mbox');if(b)b.innerHTML=mistakesHTML();toast(L('Deleted','মুছে ফেলা হয়েছে'),'ok',1800)});
  },
  /* quiz */
  qzKind(el){const q=qzState();q.kind=el.dataset.k;q.topic=($('#qz-tp')||{}).value||q.topic;qzRedraw()},
  qzTopic(el){const i=$('#qz-tp');if(i)i.value=el.dataset.t},
  qzGen(el){
    const q=qzState();q.topic=($('#qz-tp').value||'English grammar').trim();q.level=$('#qz-lv').value;
    return busy(el,async()=>{
      const t=await api('/api/quiz/generate',{body:{level:q.level,topic:q.topic,kind:q.kind},timeout:70000});
      q.test=t;q.ans=t.questions.map(()=>null);q.phase='run';qzRedraw();
      const v=$('#view');if(v)v.scrollTop=0;
    });
  },
  qzPick(el){const q=qzState();q.ans[+el.dataset.q]=+el.dataset.o;const y=$('#view').scrollTop;qzRedraw();$('#view').scrollTop=y},
  qzSubmit(el){
    const q=qzState();
    return busy(el,async()=>{
      const r=await api('/api/quiz/submit',{body:{test_id:q.test.test_id,answers:q.ans},timeout:40000});
      q.res=r;q.phase='result';qzRedraw();$('#view').scrollTop=0;refreshStats();
    });
  },
  qzReset(){S.qz=null;qzRedraw()},
  /* pitch */
  pTopic(el){PT.topic=+el.dataset.i;render()},
  pRec:pitchRec,
  pText(el){
    const t=($('#ptext').value||'').trim();if(t.length<10){toast(L('Write at least a sentence or two.','অন্তত এক-দুটি বাক্য লিখুন।'));return}
    return pitchAnalyse(t,0);
  },
  pAgain(){PT.st='idle';PT.res=null;render()},
  /* academy */
  acOpen(el){S.ac={cid:el.dataset.id,idx:null};drawAcademy()},
  acBack(){S.ac={cid:null,idx:null};drawAcademy()},
  lsOpen(el){openLesson(S.ac.cid,+el.dataset.i)},
  lsBack(){S.ac.idx=null;drawAcademy()},
  lsCheck(el){
    const t=($('#lsp').value||'').trim();if(!t){toast(L('Write your answer first.','আগে উত্তর লিখুন।'));return}
    return busy(el,async()=>{
      const r=await api('/api/ai/grammar',{body:{text:t},timeout:50000});
      $('#lsout').innerHTML=`<div class="res-sec good" style="margin-top:10px"><div class="k">${L('Corrected','সংশোধিত')}</div>${fmt(r.correct)}</div>${r.bangla?`<div class="res-sec"><div class="k">${L('Bengali explanation','বাংলায় ব্যাখ্যা')}</div>${fmt(r.bangla)}</div>`:''}`;
    });
  },
  lsComplete(el){
    const {cid,idx}=S.ac;if(lessonDone(cid,idx))return;
    return busy(el,async()=>{
      const r=await api('/api/events',{body:{event:'lesson_completed'}});
      saveData({completed_lessons:(D().completed_lessons||[]).concat(lessonKey(cid,idx))});
      toast('+'+r.xp_earned+' XP','ok');drawAcademy();refreshStats();
    });
  },
  /* docs */
  docGo(el){
    const f=($('#dfile').files||[])[0];if(!f){toast(L('Choose a file first.','আগে একটি ফাইল বেছে নিন।'));return}
    if(f.size>8*1024*1024){toast(L('File is larger than 8 MB.','ফাইল ৮ MB-এর বেশি।'),'err');return}
    return busy(el,async()=>{
      const out=$('#dout');out.innerHTML=`<div class="card">${spin()}</div>`;
      const form=new FormData();form.append('file',f,f.name);
      try{
        const j=await api('/api/documents/analyze?task='+encodeURIComponent($('#dtask').value),{form,timeout:90000});
        out.innerHTML=`<div class="card"><div class="row wrap"><span class="chip">${esc(j.filename||f.name)}</span>${j.ocr_performed?`<span class="chip ok">OCR</span>`:''}</div><div class="md" style="margin-top:8px">${md(j.result)}</div><details style="margin-top:10px"><summary>${L('Extracted text','বের করা টেক্সট')} (${j.extracted_characters||0})</summary><p class="mu sm" style="white-space:pre-wrap;margin-top:6px">${esc(j.text||'')}</p></details></div>`;
      }catch(e){out.innerHTML=`<div class="err"><span>${esc(e.message)}</span></div>`}
    });
  },
  /* lab */
  labOpen(el){S.lab=el.dataset.t;if(S.lab==='placement')S.pl={phase:'idle'};render()},
  labBack(){S.lab=null;render()},
  plStart(el){
    return busy(el,async()=>{
      const t=await api('/api/placement/generate',{body:{level:$('#pl-lv').value},timeout:90000});
      S.pl={phase:'run',test:t,ans:t.questions.map(()=>null)};labRedraw();$('#view').scrollTop=0;
    });
  },
  plPick(el){S.pl.ans[+el.dataset.q]=+el.dataset.o;const y=$('#view').scrollTop;labRedraw();$('#view').scrollTop=y},
  plSubmit(el){
    return busy(el,async()=>{
      const r=await api('/api/placement/submit',{body:{test_id:S.pl.test.test_id,answers:S.pl.ans},timeout:40000});
      S.pl.res=r;S.pl.phase='res';S.user.profile.level=r.level;cacheUser();labRedraw();$('#view').scrollTop=0;
      toast(L('Level saved to your profile: ','লেভেল প্রোফাইলে সংরক্ষিত: ')+r.level,'ok');loadUser().catch(()=>{});
    });
  },
  plDone(){S.pl={phase:'idle'};S.lab=null;render()},
  modeGo(el){
    const t=($('#md-t').value||'').trim();if(!t){toast(L('Write something first.','আগে কিছু লিখুন।'));return}
    return busy(el,async()=>{
      const r=await api('/api/ai/mode',{body:{mode:$('#md-m').value,text:t,level:level()},timeout:60000});
      $('#mdout').innerHTML=`<div class="card"><div class="md">${md(r.result)}</div></div>`;
    });
  },
  rmGo(el){
    return busy(el,async()=>{
      const r=await api('/api/roadmap',{body:{level:$('#rm-l').value,goal:($('#rm-g').value||'General English').trim()},timeout:90000});
      S.roadmap=r.roadmap||[];$('#rmout').innerHTML=roadmapHTML(S.roadmap);
    });
  },
  memAdd(el){
    const c=($('#mm-c').value||'').trim();if(!c){toast(L('Write a note first.','আগে একটি নোট লিখুন।'));return}
    return busy(el,async()=>{await api('/api/memory',{body:{kind:$('#mm-k').value,content:c}});$('#mm-c').value='';toast(L('Note saved','নোট সংরক্ষিত'),'ok');loadMemory()});
  },
  memDel(el){return busy(el,async()=>{await api('/api/memory/delete',{body:{id:el.dataset.id}});toast(L('Deleted','মুছে ফেলা হয়েছে'),'ok',1800);loadMemory()})},
  asKind(el){S.asKind=el.dataset.k;labRedraw()},
  asGo(el){
    const t=($('#as-t').value||'').trim();if(t.length<15){toast(L('Write a little more so Maya can assess it.','মূল্যায়নের জন্য আরও একটু লিখুন।'));return}
    return busy(el,async()=>{
      const r=await api('/api/exams/assess',{body:{text:t,kind:S.asKind||'writing',level:level()},timeout:60000});
      $('#asout').innerHTML=assessHTML(r.assessment||{});
    });
  },
  async asRec(el){
    if(S.asr){const r=S.asr;S.asr=null;el.classList.remove('danger');el.innerHTML=ICON.mic+'<span>'+L('Record','রেকর্ড')+'</span>';const {blob,ms}=await r.rec.stop();r.stream.getTracks().forEach(t=>t.stop());
      if(ms<1000){toast(L('Too short.','খুব ছোট।'));return}
      toast(L('Transcribing…','লেখায় রূপান্তর হচ্ছে…'),'info',1800);
      try{const t=await transcribe(blob);const a=$('#as-t');if(a&&t)a.value=(a.value?a.value+' ':'')+t;if(!t)toast(L('No speech detected.','কোনো কথা শোনা যায়নি।'))}catch(e){toast(e.message,'err')}
      return;
    }
    if(!micSupported()){toast(L('Recording is not supported here. Type your answer.','এখানে রেকর্ডিং সমর্থিত নয়। উত্তর টাইপ করুন।'));return}
    try{const stream=await getMic();S.asr={stream,rec:makeRec(stream)};S.asr.rec.start();el.classList.add('danger');el.innerHTML=ICON.stop+'<span>'+L('Stop','থামান')+'</span>'}
    catch(e){toast(micError(e),'err',6000)}
  },
  /* profile */
  setLang(el){S.lang=el.dataset.l;LS.set('sir.lang',S.lang);saveData({ui_lang:S.lang});applyStatic();render()},
  profSave(el){
    const name=$('#pf-name').value.trim();
    return busy(el,async()=>{
      const lv=$('#pf-level').value,goal=$('#pf-goal').value.trim(),daily=+$('#pf-daily').value,speed=$('#pf-speed').value;
      await saveProfile({name,level:lv,goal,daily_goal:daily,voice_speed:speed,language:S.lang});
      saveData({goal,daily_goal:daily});S.plan=null;
      toast(L('Profile saved','প্রোফাইল সংরক্ষিত'),'ok');
    });
  },
  adminCheck(el){
    const tk=$('#adm').value.trim();if(!tk){toast(L('Enter the admin token.','অ্যাডমিন টোকেন দিন।'));return}
    return busy(el,async()=>{
      try{const j=await api('/api/admin/overview',{headers:{'X-Admin-Token':tk},retry:false});$('#admout').innerHTML=`<div class="res-sec good" style="margin-top:10px"><div class="k">${L('Access granted','অ্যাক্সেস মঞ্জুর')}</div>${L('Users','ব্যবহারকারী')}: <b>${j.users}</b> · ${L('Active 7d','৭ দিনে সক্রিয়')}: <b>${j.active_7d}</b> · XP: <b>${j.recorded_xp}</b></div>`}
      catch(e){$('#admout').innerHTML=`<div class="err" style="margin-top:10px">${esc(e.status===403?L('Access denied or admin token not configured.','অ্যাক্সেস অস্বীকৃত বা অ্যাডমিন টোকেন সেট করা নেই।'):e.message)}</div>`}
      $('#adm').value='';
    });
  },
  apiSave(){
    const v=($('#apib').value||'').trim().replace(/\/+$/,'');
    if(!/^https?:\/\/.+/.test(v)){toast(L('Enter a full URL starting with https://','https:// দিয়ে শুরু পূর্ণ URL দিন'),'err');return}
    if(v===DEF_API)LS.del('sir.apiBase');else LS.set('sir.apiBase',v);
    toast(L('Saved. Reloading…','সংরক্ষিত। রিলোড হচ্ছে…'),'ok');setTimeout(()=>location.reload(),700);
  },
  async resetAll(){
    if(!await confirmBox(L('Reset this device?','এই ডিভাইস রিসেট করবেন?'),L('This removes the saved session and local cache. A new anonymous session may not see your old server data.','সংরক্ষিত সেশন ও লোকাল ক্যাশ মুছে যাবে। নতুন বেনামী সেশনে পুরনো ডেটা নাও দেখা যেতে পারে।'),L('Reset','রিসেট'),true))return;
    ['sir.session','sir.cache','sir.call'].forEach(k=>LS.del(k));location.reload();
  },
  /* onboarding */
  obGoal(el){S.ob.goal=el.dataset.g;S.ob.name=($('#ob-name')||{}).value||S.ob.name;render()},
  obLevel(el){S.ob.level=el.dataset.l;render()},
  obDaily(el){S.ob.daily=+el.dataset.n;render()},
  obPrev(){S.ob.step--;render()},
  obNext(el){
    const o=S.ob;
    if(o.step===1){o.name=$('#ob-name').value.trim();if(!o.name){toast(L('Please enter your name.','অনুগ্রহ করে নাম লিখুন।'));return}o.step=2;render();return}
    if(o.step===2){if(!o.level){toast(L('Choose a level or “Not sure”.','একটি লেভেল বা “জানি না” বেছে নিন।'));return}o.step=3;render();return}
    return busy(el,async()=>{
      const lv=o.level==='?'?'A1':o.level;
      await saveProfile({name:o.name,level:lv,goal:o.goal||'General English',daily_goal:o.daily,voice_speed:'normal',language:S.lang});
      saveData({onboarded:true,goal:o.goal||'General English',daily_goal:o.daily});
      if(o.level==='?'){S.lab='placement';S.pl={phase:'idle'};go('lab');toast(L('Take the placement test to find your level.','লেভেল জানতে প্লেসমেন্ট টেস্ট দিন।'),'info')}
      else{S.route='home';render()}
    });
  }
};
const CHG={
  setupLevel(el){const s=$('#cs-scen');if(s)s.innerHTML=scenOpts(el.value,s.value)},
  toggleHF:toggleHF,
  qzLevel(el){qzState().level=el.value},
  planGoal(el){const v=+el.value;saveData({daily_goal:v});S.user.profile.daily_goal=v;const b
