// Second browser session (fresh page, same user session token) must see saved progress from the server.
const {JSDOM}=require('jsdom');const fs=require('fs');
const DIR=process.env.PROJ,BASE=process.env.BASE,SESSION=process.env.SESSION;
let html=fs.readFileSync(DIR+'/index.html','utf8');
let appjs=fs.readFileSync(DIR+'/app.js','utf8').replace('const API="https://sir-english-ai.onrender.com";','const API="'+BASE+'";');
html=html.replace(/<script src="https:\/\/telegram[^>]*><\/script>/,'').replace('<script src="app.js"></script>',()=>'<script>'+appjs+'</script>');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const d=new JSDOM(html,{runScripts:'dangerously',url:BASE+'/',pretendToBeVisual:true,beforeParse(w){
   w.localStorage.setItem('se',JSON.stringify({lang:'en',name:'Tester',done:true,cefr:'B1',vocab:[],mistakes:[],hist:[],persona:'friendly',lessons:{},exams:[]}));
   w.localStorage.setItem('ses',SESSION); w.fetch=(...a)=>fetch(...a); w.scrollTo=()=>{}; }});
 const w=d.window; await sleep(800);
 w.go('academy'); await sleep(200); w.document.querySelector('#proEntry').click();
 for(let i=0;i<40;i++){ if(w.document.querySelector('#proBody').textContent.includes('modules complete')) break; await sleep(150); }
 const txt=w.document.querySelector('#proBody').textContent;
 const ok=txt.includes('Communication Mastery');
 console.log('courses overview loads:', ok);
 w.document.querySelector('[data-go=course][data-c=communication]').click(); await sleep(800);
 const c=w.document.querySelector('#proBody').textContent;
 console.log('persisted course progress visible:', c.includes('1/12 modules complete'), c.slice(0,80));
 process.exit(ok && c.includes('1/12 modules complete')?0:1);
})().catch(e=>{console.log('CRASH',e.message);process.exit(2)});
