// UI test for the Professional Skills Academy: real app.js + index.html in jsdom, real backend via BASE.
const {JSDOM, VirtualConsole} = require('jsdom');
const fs = require('fs');
const DIR = process.env.PROJ, BASE = process.env.BASE, SESSION = process.env.SESSION || '';
const MODE = process.env.MODE || 'flow';  // flow | nav | dead
let html = fs.readFileSync(DIR + '/index.html', 'utf8');
let appjs = fs.readFileSync(DIR + '/app.js', 'utf8').replace('const API="https://sir-english-ai.onrender.com";', 'const API="' + BASE + '";');
html = html.replace(/<script src="https:\/\/telegram[^>]*><\/script>/, '').replace('<script src="app.js"></script>', () => '<script>' + appjs.replace(/<\/script/gi, '<\\/script') + '</script>');
const results = []; const errors = [];
const check = (name, ok, extra='') => { results.push([name, !!ok, extra]); console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  -- ' + extra : '')); };
const vc = new VirtualConsole();
vc.on('jsdomError', e => { errors.push(String(e.message || e).slice(0, 160)); });
let ANSWER_KEYS = {}; try { ANSWER_KEYS = JSON.parse(require('child_process').execSync("python3 -c \"import json,academy_pro as p;print(json.dumps({w:[q['answer'] for q in p.CONTENT['communication'][1][w]['quiz']] for w in range(1,5)}))\"", {cwd: DIR}).toString()); } catch (e) { /* original project has no academy_pro.py */ }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, ms = 6000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (fn()) return true; } catch (e) {} await sleep(50); } return false; }
const $ = (w, s) => w.document.querySelector(s);
const $$ = (w, s) => [...w.document.querySelectorAll(s)];
const body = w => w.document.querySelector('#proBody').textContent;
const click = (el) => { if (!el) throw new Error('missing element'); el.click(); };

(async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', url: BASE + '/', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.localStorage.setItem('se', JSON.stringify({lang: 'en', name: 'Tester', goal: 'work', mins: 10, ulang: 'en', done: true, cefr: 'B1', vocab: [], mistakes: [], hist: [], persona: 'friendly', lessons: {}, exams: []}));
      if (SESSION) w.localStorage.setItem('ses', SESSION);
      w.fetch = (...a) => fetch(...a);
      w.scrollTo = () => {};
      w.speechSynthesis = {speak() {}, cancel() {}, getVoices: () => []};
    }
  });
  const w = dom.window;
  await waitFor(() => typeof w.go === 'function' && typeof w.renderPro === 'function');

  if (MODE === 'nav') {
    for (const n of ['home','coach','studio','grammar','vocab','role','pitch','listen','write','academy','exam','lab','tools','prog']) {
      try { w.go(n); } catch (e) { errors.push('go ' + n + ': ' + e.message); }
      await sleep(250);
      check('screen ' + n + ' shown', $(w, '#s-' + n) && $(w, '#s-' + n).classList.contains('on'));
    }
    console.log('ERRORS:' + JSON.stringify(errors));
    return finish();
  }

  if (MODE === 'dead') {
    w.go('academy'); await sleep(200);
    click($(w, '#proEntry'));
    const ok = await waitFor(() => body(w).includes('Could not reach the server'), 30000);
    check('dead server shows honest error', ok);
    check('dead server shows no completed state', !body(w).includes('Complete'));
    return finish();
  }

  // ---------- flow ----------
  w.go('academy'); await sleep(200);
  check('academy has Professional entry', !!$(w, '#proEntry'));
  click($(w, '#proEntry'));
  check('pro screen opens', await waitFor(() => $(w, '#s-pro').classList.contains('on') && body(w).includes('Communication Mastery')));
  check('three courses listed', $$(w, '#proBody [data-go=course]').length === 3);
  click($(w, '#proBody [data-go=course][data-c=communication]'));
  check('course view shows level 1', await waitFor(() => body(w).includes('Level 1')));
  check('module 2 marked coming soon', body(w).includes('Coming soon'));
  const m2 = $$(w, '#proBody [aria-disabled=true]');
  check('unpublished modules are not clickable', m2.length >= 1 && m2.every(e => !e.hasAttribute('data-go')));
  click($(w, '#proBody [data-go=module][data-m="1"]'));
  check('module 1 opens with 4 weeks', await waitFor(() => body(w).includes('Week 1') && body(w).includes('Week 4')));
  check('week 2 locked before week 1 complete', body(w).includes('Locked'));
  click($(w, '#proBody [data-go=week][data-w="1"]'));
  check('week 1 lists lessons', await waitFor(() => body(w).includes('What is communication?')));
  check('quiz hidden until lessons done', body(w).includes('Finish all lessons'));

  const passWeek = async (wk, wrongFirst) => {
    // lessons
    const lessonsOnPage = $$(w, '#proBody [data-go=lesson]').length;
    for (let l = 1; l <= lessonsOnPage; l++) {
      click($(w, `#proBody [data-go=lesson][data-l="${l}"]`));
      await waitFor(() => body(w).includes('Learning objective'));
      const mark = $(w, '#proMark');
      if (mark && !mark.disabled) { click(mark); await waitFor(() => body(w).includes('Completed')); if (wk === 1 && l === 1) check('lesson save shows real XP toast', (w.document.querySelector('#toast')||{}).textContent.includes('+5 XP'), (w.document.querySelector('#toast')||{}).textContent); }
      click($(w, '#proBack'));
      await waitFor(() => $$(w, '#proBody [data-go=quiz]').length === 1 || $$(w, '#proBody [data-go=lesson]').length > 0);
    }
    check('week ' + wk + ' lessons all done', await waitFor(() => $$(w, '#proBody [data-go=quiz]').length === 1));
    click($(w, '#proBody [data-go=quiz]'));
    await waitFor(() => body(w).includes('quiz'));
    if (wrongFirst) {
      // unanswered submit must be rejected by the UI
      click($(w, '#proSubmit'));
      check('unanswered quiz blocked', body(w).length && $(w, '#proMsg').textContent.includes('Please answer'));
    }
    const KEY = ANSWER_KEYS;
    const answerWith = (arr) => { $$(w, 'input[type=radio]').forEach(r => {}); arr.forEach((v, i) => { const el = w.document.querySelector(`input[name="pq${i}"][value="${v}"]`); el.checked = true; }); };
    if (wrongFirst) { answerWith(KEY[wk].map(v => (v + 1) % 2)); click($(w, '#proSubmit')); check('wrong answers fail the week', await waitFor(() => body(w).includes('Not yet'))); click($(w, '#proRetryQ')); await waitFor(() => $(w, '#proSubmit')); }
    answerWith(KEY[wk]);
    click($(w, '#proSubmit'));
    check('week ' + wk + ' quiz passes with correct answers', await waitFor(() => body(w).includes('Passed')));
    return true;
  };

  const btn = (txt) => [...w.document.querySelectorAll('#proBody button')].find(b => b.textContent.includes(txt));
  await passWeek(1, false);
  click(btn('Continue')); await waitFor(() => body(w).includes('Week 1 • UNDERSTAND') || body(w).includes('Week 1'));
  if(!btn('Next: Week 2')) console.log('DEBUG BODY:', body(w).slice(0,600)); click(btn('Next: Week 2')); check('week 2 opens after week 1 passed', await waitFor(() => body(w).includes('Week 2')));
  await passWeek(2, true);
  click(btn('Continue')); await waitFor(() => btn('Next: Week 3') !== undefined);
  click(btn('Next: Week 3')); await waitFor(() => body(w).includes('Week 3'));
  await passWeek(3, false);
  click(btn('Continue')); await waitFor(() => btn('Next: Week 4') !== undefined);
  click(btn('Next: Week 4')); await waitFor(() => body(w).includes('Week 4'));
  await passWeek(4, false);
  click(btn('Continue')); await waitFor(() => body(w).includes('Module 1 complete'));
  check('module completion message', body(w).includes('Module 1 complete'));

  // breadcrumb back to course: module 1 complete -> counts
  click($(w, '#proBack')); await waitFor(() => $$(w, '#proBody [data-go=module]').length >= 1);
  click($(w, '#proBack')); await waitFor(() => body(w).includes('modules complete'));
  check('course shows 1/12 complete', await waitFor(() => body(w).includes('1/12 modules complete')));
  check('module 2 opens after module 1 complete', !!$(w, '#proBody [data-go=module][data-m="2"]'));
  check('module 3 still locked', !$(w, '#proBody [data-go=module][data-m="3"]') && $$(w, '#proBody [aria-disabled=true]').length >= 1);
  const session = w.localStorage.getItem('ses');
  console.log('SESSION=' + session);
  return finish();
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(2); });

function finish() {
  const failed = results.filter(r => !r[1]).length;
  console.log(`\n${results.length - failed}/${results.length} UI checks passed`);
  if (errors.length) console.log('JS errors seen:', JSON.stringify([...new Set(errors)]).slice(0, 1500));
  process.exit(failed ? 1 : 0);
}
