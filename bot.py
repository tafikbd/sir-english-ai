import os, json, time, uuid, hmac, hashlib, logging, asyncio, sqlite3, io, re, base64, mimetypes
from datetime import datetime, date, timedelta
from contextlib import contextmanager
from urllib.parse import parse_qsl
from aiohttp import web, ClientSession, ClientTimeout, FormData
from telegram import Update, WebAppInfo, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CommandHandler, ContextTypes
import edge_tts

logging.basicConfig(level=os.getenv('LOG_LEVEL','INFO'))
log = logging.getLogger('sir-english-ai')

BOT_TOKEN = os.getenv('BOT_TOKEN','')
WEBAPP_URL = os.getenv('WEBAPP_URL','https://tafikbd.github.io/sir-english-ai/')
GROQ_API_KEY = os.getenv('GROQ_API_KEY','')
DATABASE_PATH = os.getenv('DATABASE_PATH','/tmp/sir_english_ai.sqlite3')
RENDER_URL = os.getenv('RENDER_EXTERNAL_URL','').rstrip('/')
PORT = int(os.getenv('PORT','10000'))
ADMIN_TOKEN = os.getenv('ADMIN_TOKEN','')
SESSION_SECRET = os.getenv('SESSION_SECRET','') or uuid.uuid4().hex + uuid.uuid4().hex
WEBHOOK_SECRET = os.getenv('WEBHOOK_SECRET','')
TTS_VOICE = os.getenv('TTS_VOICE','en-US-AriaNeural')
GROQ_MODEL = os.getenv('GROQ_MODEL','llama-3.3-70b-versatile')
WHISPER_MODEL = os.getenv('WHISPER_MODEL','whisper-large-v3-turbo')
VISION_MODEL = os.getenv('VISION_MODEL','')
MAX_BODY = 24 * 1024 * 1024

SCHEMA = '''
CREATE TABLE IF NOT EXISTS users(user_id TEXT PRIMARY KEY, profile TEXT NOT NULL DEFAULT '{}', data TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mistakes(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,original TEXT,corrected TEXT,natural TEXT,professional TEXT,bangla TEXT,rule TEXT,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS courses(id TEXT PRIMARY KEY,title TEXT NOT NULL,level TEXT NOT NULL,description TEXT NOT NULL,lessons TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,kind TEXT NOT NULL,score REAL NOT NULL,details TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,front TEXT NOT NULL,back TEXT NOT NULL,due_at TEXT NOT NULL,interval_days INTEGER NOT NULL DEFAULT 0,ease REAL NOT NULL DEFAULT 2.5,repetitions INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,event TEXT NOT NULL,minutes REAL NOT NULL DEFAULT 0,xp INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rate_limits(key TEXT PRIMARY KEY,window_start INTEGER NOT NULL,count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS memories(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,kind TEXT NOT NULL,content TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS plans(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,plan_date TEXT NOT NULL,items TEXT NOT NULL,completed TEXT NOT NULL DEFAULT '[]',created_at TEXT NOT NULL,UNIQUE(user_id,plan_date));
CREATE TABLE IF NOT EXISTS badges(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,badge_key TEXT NOT NULL,earned_at TEXT NOT NULL,UNIQUE(user_id,badge_key));
'''

@contextmanager
def db():
    os.makedirs(os.path.dirname(os.path.abspath(DATABASE_PATH)), exist_ok=True)
    c = sqlite3.connect(DATABASE_PATH, timeout=15)
    c.row_factory = sqlite3.Row
    c.execute('PRAGMA journal_mode=WAL')
    c.execute('PRAGMA foreign_keys=ON')
    try:
        yield c
        c.commit()
    except Exception:
        c.rollback()
        raise
    finally:
        c.close()

def init_db():
    with db() as c:
        c.executescript(SCHEMA)

def now():
    return datetime.utcnow().replace(microsecond=0).isoformat() + 'Z'

def jload(s, default=None):
    try:
        return json.loads(s)
    except Exception:
        return default if default is not None else {}

def response(data, status=200):
    return web.json_response(data, status=status, headers={'Cache-Control': 'no-store'})

def user_id_from(request, body=None):
    return request.get('verified_user_id', '')

def verify_telegram_init_data(raw):
    if not BOT_TOKEN or not raw:
        return None
    try:
        pairs = dict(parse_qsl(raw, keep_blank_values=True))
        supplied = pairs.pop('hash', None)
        if not supplied:
            return None
        check = '\n'.join(f'{k}={v}' for k, v in sorted(pairs.items()))
        secret = hmac.new(b'WebAppData', BOT_TOKEN.encode(), hashlib.sha256).digest()
        expected = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, supplied):
            return None
        auth_date = int(pairs.get('auth_date', '0'))
        if auth_date < int(time.time()) - 86400 or auth_date > int(time.time()) + 60:
            return None
        user = json.loads(pairs.get('user', '{}'))
        return str(user.get('id')) if user.get('id') else None
    except Exception:
        return None

def require_user(uid):
    if not uid:
        raise web.HTTPBadRequest(text='user_id is required')

def rate_limit(request, limit=80, seconds=60):
    key = (request.get('verified_user_id') or request.remote or 'unknown') + ':' + request.path
    t = int(time.time())
    with db() as c:
        row = c.execute('SELECT * FROM rate_limits WHERE key=?', (key,)).fetchone()
        if not row or t - row['window_start'] >= seconds:
            c.execute('INSERT OR REPLACE INTO rate_limits VALUES(?,?,?)', (key, t, 1))
        elif row['count'] >= limit:
            raise web.HTTPTooManyRequests(text='Rate limit exceeded.')
        else:
            c.execute('UPDATE rate_limits SET count=count+1 WHERE key=?', (key,))

def ensure_user(uid):
    require_user(uid)
    with db() as c:
        c.execute('INSERT OR IGNORE INTO users(user_id,created_at,updated_at) VALUES(?,?,?)', (uid, now(), now()))

def get_user(uid):
    ensure_user(uid)
    with db() as c:
        r = c.execute('SELECT * FROM users WHERE user_id=?', (uid,)).fetchone()
    return dict(r)

def save_user(uid, data):
    ensure_user(uid)
    data = {k: v for k, v in data.items() if k not in ('is_admin','is_premium','premium','role','admin')}
    with db() as c:
        old = c.execute('SELECT data FROM users WHERE user_id=?', (uid,)).fetchone()
        merged = jload(old['data']) if old else {}
        merged.update(data)
        c.execute('UPDATE users SET data=?,updated_at=? WHERE user_id=?', (json.dumps(merged, ensure_ascii=False), now(), uid))
    return merged

def user_data(uid):
    return jload(get_user(uid)['data'])

def update_learning_totals(uid, minutes=0, xp=0):
    data = user_data(uid)
    today = date.today().isoformat()
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    if data.get('today_date') != today:
        data['today_minutes'] = 0
    if data.get('last_practice_date') != today:
        data['streak'] = int(data.get('streak', 0)) + 1 if data.get('last_practice_date') == yesterday else 1
        data['last_practice_date'] = today
    data['today_date'] = today
    data['today_minutes'] = int(data.get('today_minutes', 0)) + round(minutes)
    data['minutes'] = int(data.get('minutes', 0)) + round(minutes)
    data['xp'] = int(data.get('xp', 0)) + int(xp)
    save_user(uid, data)
    return data

async def groq_chat(messages, temperature=0.65, max_tokens=700):
    if not GROQ_API_KEY:
        raise RuntimeError('GROQ_API_KEY missing')
    url = 'https://api.groq.com/openai/v1/chat/completions'
    headers = {'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'}
    models = [GROQ_MODEL, 'llama-3.3-70b-versatile', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant']
    last = None
    for model in dict.fromkeys([m for m in models if m]):
        payload = {'model': model, 'messages': messages, 'temperature': temperature, 'max_tokens': max_tokens}
        try:
            async with ClientSession(timeout=ClientTimeout(total=35)) as s:
                async with s.post(url, json=payload, headers=headers) as r:
                    d = await r.json(content_type=None)
                    if r.status == 200:
                        return d['choices'][0]['message']['content'] or ''
                    last = f'{model}: HTTP {r.status} {str(d)[:140]}'
        except Exception as e:
            last = f'{model}: {e}'
    raise RuntimeError(last or 'AI unavailable')

def extract_json(raw, fallback=None):
    if not raw:
        return fallback if fallback is not None else {}
    txt = raw.strip()
    if txt.startswith('```'):
        txt = re.sub(r'^```[a-zA-Z]*\s*', '', txt)
        txt = re.sub(r'\s*```$', '', txt)
    try:
        return json.loads(txt)
    except Exception:
        pass
    m = re.search(r'\{.*\}', txt, re.S)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    return fallback if fallback is not None else {'reply': raw, 'reply_bn': '', 'fix': '', 'topic_hint': ''}

async def groq_json(system, prompt, temperature=0.3, max_tokens=1100):
    raw = await groq_chat(
        [{'role': 'system', 'content': system + ' Return valid JSON only.'},
         {'role': 'user', 'content': prompt}],
        temperature=temperature, max_tokens=max_tokens
    )
    return extract_json(raw)

async def groq_transcribe(data, filename='audio.webm', ctype='audio/webm'):
    if not GROQ_API_KEY:
        raise RuntimeError('GROQ_API_KEY missing')
    url = 'https://api.groq.com/openai/v1/audio/transcriptions'
    headers = {'Authorization': f'Bearer {GROQ_API_KEY}'}
    models = [WHISPER_MODEL, 'whisper-large-v3', 'whisper-large-v3-turbo', 'distil-whisper-large-v3-en']
    last = None
    for model in dict.fromkeys([m for m in models if m]):
        form = FormData()
        form.add_field('file', data, filename=filename, content_type=ctype)
        form.add_field('model', model)
        form.add_field('language', 'en')
        form.add_field('response_format', 'json')
        try:
            async with ClientSession(timeout=ClientTimeout(total=45)) as s:
                async with s.post(url, data=form, headers=headers) as r:
                    d = await r.json(content_type=None)
                    if r.status == 200:
                        return (d.get('text') or '').strip()
                    last = f'{model}: HTTP {r.status} {str(d)[:160]}'
        except Exception as e:
            last = f'{model}: {e}'
    raise RuntimeError(last or 'Transcription failed')

async def tts_synthesize(text, voice, rate):
    if not re.match(r'^[+-]\d+%$', rate or ''):
        rate = '+0%'
    voices = [voice, 'en-US-AriaNeural', 'en-US-JennyNeural', 'en-GB-SoniaNeural']
    last = None
    for v in dict.fromkeys([x for x in voices if x]):
        try:
            comm = edge_tts.Communicate(text, v, rate=rate)
            out = bytearray()
            async for chunk in comm.stream():
                if chunk['type'] == 'audio':
                    out.extend(chunk['data'])
            if out:
                return bytes(out)
        except Exception as e:
            last = str(e)
    raise RuntimeError(last or 'TTS failed')

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    kb = InlineKeyboardMarkup([[InlineKeyboardButton('Open Sir English AI', web_app=WebAppInfo(url=WEBAPP_URL))]])
    await update.message.reply_text('Welcome to Sir English AI — practise live speaking with Coach Maya.', reply_markup=kb)

def make_session(uid):
    expiry = int(time.time()) + 60 * 60 * 24 * 30
    payload = f'{uid}.{expiry}'
    sig = hmac.new(SESSION_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return payload + '.' + sig

def verify_session(token):
    try:
        uid, expiry, sig = token.rsplit('.', 2)
        payload = f'{uid}.{expiry}'
        expected = hmac.new(SESSION_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if int(expiry) < int(time.time()) or not hmac.compare_digest(expected, sig):
            return None
        return uid
    except Exception:
        return None

async def create_session(request):
    rate_limit(request, 15, 60)
    uid = 'web_' + uuid.uuid4().hex
    ensure_user(uid)
    return response({'user_id': uid, 'session_token': make_session(uid), 'expires_in': 2592000})

async def health(request):
    return response({'status': 'ok', 'ai': bool(GROQ_API_KEY), 'tts': TTS_VOICE, 'storage': 'sqlite'})

async def user_load(request):
    rate_limit(request)
    uid = user_id_from(request)
    require_user(uid)
    row = get_user(uid)
    data = jload(row['data'])
    with db() as c:
        mistakes = [dict(x) for x in c.execute('SELECT id,original,corrected,natural,professional,bangla,rule,created_at FROM mistakes WHERE user_id=? ORDER BY created_at DESC LIMIT 200', (uid,))]
        events = [dict(x) for x in c.execute('SELECT event,minutes,xp,created_at FROM events WHERE user_id=? ORDER BY created_at DESC LIMIT 100', (uid,))]
    return response({'user_id': uid, 'profile': jload(row['profile']), 'data': data, 'mistakes': mistakes, 'events': events, 'is_admin': False, 'is_premium': False})

async def user_save(request):
    rate_limit(request)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    allowed = {k: v for k, v in b.items() if k not in ('user_id','is_admin','is_premium','premium','role','admin','xp','minutes','today_minutes','streak','last_practice_date','today_date','mistakes')}
    data = save_user(uid, allowed)
    if isinstance(b.get('mistakes'), list):
        with db() as c:
            for m in b['mistakes'][:200]:
                if not isinstance(m, dict):
                    continue
                mid = str(m.get('id') or uuid.uuid4())[:128]
                c.execute('INSERT OR IGNORE INTO mistakes VALUES(?,?,?,?,?,?,?,?,?)', (
                    mid, uid, str(m.get('original',''))[:2000], str(m.get('corrected',''))[:2000],
                    str(m.get('natural',''))[:2000], str(m.get('professional',''))[:2000],
                    str(m.get('bangla',''))[:2000], str(m.get('rule',''))[:2000], now()
                ))
    return response({'ok': True, 'data': data, 'updated_at': now()})

async def chat(request):
    rate_limit(request, 60)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    msg = str(b.get('message','')).strip()[:5000]
    level = str(b.get('level','B1'))[:2]
    track = str(b.get('track','General'))[:80]
    lang = str(b.get('lang','bn'))[:8]
    scenario = str(b.get('scenario',''))[:200]
    persona = str(b.get('persona','friendly'))[:30]
    min_levels = {'General conversation':'A1','Daily Conversation':'A1','Restaurant':'A1','Job Interview':'A2','IELTS Speaking':'B1','Negotiation':'B2','Startup Pitch':'B2'}
    order = {'A1':1,'A2':2,'B1':3,'B2':4,'C1':5,'C2':6}
    required = min_levels.get(scenario,'A1')
    if order.get(level,1) < order[required]:
        return response({'error': f'{scenario} unlocks at {required}.'}, 403)
    persona_note = {'friendly':'Be warm, encouraging and patient.','strict':'Be disciplined and direct but respectful.','partner':'Speak naturally like a conversation partner.','interviewer':'Act as an interviewer; ask one realistic question at a time.'}.get(persona,'Be friendly and precise.')
    if not msg:
        raise web.HTTPBadRequest(text='message is required')
    history = b.get('history', []) if isinstance(b.get('history'), list) else []
    history = history[-10:]
    system = f'''You are Coach Maya, a live real-time English speaking partner for Bengali learners.
Learner CEFR level: {level}. Track: {track}. Scenario: {scenario or 'general conversation'}.
Rules:
- Speak like a real human on a phone call: short, natural, conversational English (1-2 sentences, under 35 words), no markdown, no bullets.
- Always end with a short natural follow-up question so conversation flows.
- reply_bn must always be a natural Bengali translation.
- fix: if learner made a grammar mistake, give the corrected short sentence (or empty string).
- If message is __START__, greet naturally, introduce the topic briefly, and ask an easy first question.
- If the user says they are not interested in a topic, cheerfully switch to a new easy topic and ask a question.
- {persona_note}
Return ONLY valid JSON: {{"reply":"English","reply_bn":"বাংলা","fix":"","topic_hint":""}}'''
    with db() as c:
        memrows = c.execute('SELECT kind,content FROM memories WHERE user_id=? ORDER BY updated_at DESC LIMIT 6', (uid,)).fetchall()
        missrows = c.execute('SELECT original,corrected,rule FROM mistakes WHERE user_id=? ORDER BY created_at DESC LIMIT 4', (uid,)).fetchall()
    context_note = '\nLearner preferences: ' + json.dumps([dict(x) for x in memrows], ensure_ascii=False) + '\nRecent errors: ' + json.dumps([dict(x) for x in missrows], ensure_ascii=False)
    msgs = [{'role':'system','content': system + context_note}]
    for x in history:
        if isinstance(x, dict) and x.get('role') in ('user','assistant') and x.get('content'):
            msgs.append({'role': x['role'], 'content': str(x['content'])[:2000]})
    msgs.append({'role':'user','content': msg})
    try:
        raw = await groq_chat(msgs, 0.65, 400)
        data = extract_json(raw, {'reply': raw, 'reply_bn': '', 'fix': '', 'topic_hint': ''})
        return response({'reply': str(data.get('reply','')), 'reply_bn': str(data.get('reply_bn','')), 'fix': str(data.get('fix','')), 'topic_hint': str(data.get('topic_hint',''))})
    except Exception as e:
        log.exception('chat failed')
        return response({'error': 'AI chat unavailable', 'detail': str(e)[:240]}, 503)

async def tts(request):
    rate_limit(request, 80)
    b = await request.json()
    text = str(b.get('text','')).strip()[:1200]
    if not text:
        raise web.HTTPBadRequest(text='text is required')
    voice = str(b.get('voice') or TTS_VOICE)[:80]
    rate = str(b.get('rate','+0%'))[:10]
    try:
        audio = await tts_synthesize(text, voice, rate)
        return web.Response(body=audio, content_type='audio/mpeg', headers={'Cache-Control':'no-store'})
    except Exception as e:
        log.exception('tts failed')
        return response({'error': 'TTS failed', 'detail': str(e)[:200]}, 503)

async def transcribe(request):
    rate_limit(request, 80)
    reader = await request.multipart()
    field = await reader.next()
    while field and field.name != 'file':
        field = await reader.next()
    if not field:
        raise web.HTTPBadRequest(text='file is required')
    name = (field.filename or 'audio.webm')[:100]
    ctype = field.headers.get('Content-Type') or 'audio/webm'
    data = await field.read(decode=False)
    if not data or len(data) > 20 * 1024 * 1024:
        raise web.HTTPBadRequest(text='Audio must be 1 byte to 20 MB')
    try:
        text = await groq_transcribe(data, name, ctype)
        return response({'text': text})
    except Exception as e:
        log.exception('transcription failed')
        return response({'error': 'Transcription failed', 'detail': str(e)[:220]}, 503)

async def grammar(request):
    rate_limit(request, 40)
    b = await request.json()
    text = str(b.get('text','')).strip()[:3000]
    if not text:
        raise web.HTTPBadRequest(text='text is required')
    try:
        d = await groq_json(
            'You are an expert bilingual English teacher. Return JSON keys: correct, natural, professional, rule, bangla, map, pronunciation.',
            f'Original sentence: {text}', 0.25, 900
        )
        return response({
            'original': text,
            'correct': d.get('correct',''),
            'natural': d.get('natural',''),
            'professional': d.get('professional',''),
            'rule': d.get('rule',''),
            'bangla': d.get('bangla',''),
            'map': d.get('map',''),
            'pronunciation': d.get('pronunciation','')
        })
    except Exception as e:
        return response({'error': 'Grammar failed', 'detail': str(e)[:200]}, 503)

async def report(request):
    rate_limit(request, 30)
    b = await request.json()
    transcript = b.get('transcript', [])
    transcript = transcript if isinstance(transcript, list) else []
    learner = [x for x in transcript if isinstance(x, dict) and x.get('role') in (None,'user')]
    text = '\n'.join(str(x.get('text','')) for x in learner)[:7000] or str(b.get('text',''))[:7000]
    if not text.strip():
        return response({'error': 'No learner speech'}, 400)
    try:
        d = await groq_json(
            'Evaluate this English learner. Return integers 0-100: overall, fluency, grammar, vocab, confidence; xp integer 0-50; strings: mistake_original, mistake_corrected, mistake_rule, mistake_bangla, best_line, next_step.',
            text, 0.3, 800
        )
        d['xp'] = max(0, min(50, int(d.get('xp',0))))
        return response(d)
    except Exception as e:
        return response({'error': 'Report failed', 'detail': str(e)[:200]}, 503)

async def pitch(request):
    rate_limit(request, 30)
    b = await request.json()
    text = str(b.get('text','')).strip()[:5000]
    if not text:
        return response({'clarity': 0, 'pace': 'No transcript', 'confidence': 0, 'tip': 'Record or type a short pitch.'})
    try:
        d = await groq_json(
            'Evaluate spoken pitch transcript. Return JSON: clarity 0-100, pace string, confidence 0-100, tip string.',
            text, 0.3, 400
        )
        return response(d)
    except Exception as e:
        return response({'error': 'Pitch failed', 'detail': str(e)[:200]}, 503)

COURSES = [
    {'id':'a1-foundations','title':'English Foundations','level':'A1','description':'Introductions, everyday phrases, simple questions.','lessons':[('Greetings and introductions','Practise greetings and simple introductions.'),('Be verbs','Use am, is and are.'),('Everyday questions','Ask and answer basic questions.')]},
    {'id':'a2-everyday','title':'Everyday English','level':'A2','description':'Daily routines, past events, plans.','lessons':[('Daily routines','Describe regular activities.'),('Past simple','Talk about completed events.'),('Future plans','Use going to and will.')]},
    {'id':'b1-confidence','title':'Intermediate Confidence','level':'B1','description':'Connected speech, opinions, fluency.','lessons':[('Giving opinions','Support opinions with reasons.'),('Present perfect','Connect past experience.'),('Storytelling','Organise events in sequence.')]},
    {'id':'b2-fluency','title':'Upper-intermediate Fluency','level':'B2','description':'Nuance, complex grammar, professional talk.','lessons':[('Complex clauses','Combine ideas accurately.'),('Argument structure','Build balanced arguments.'),('Professional communication','Speak clearly at work.')]},
    {'id':'c1-advanced','title':'Advanced English','level':'C1','description':'Precision, register, advanced syntax.','lessons':[('Inversion and emphasis','Use inversion.'),('Cleft sentences','Focus information.'),('Mixed conditionals','Practise advanced conditionals.')]},
    {'id':'c2-mastery','title':'Proficiency Workshop','level':'C2','description':'Subtle meaning, idiomatic range, style.','lessons':[('Register and nuance','Choose precise language.'),('Idiomatic expression','Use idioms naturally.'),('Advanced style editing','Refine complex writing.')]}
]

async def courses(request):
    return response({'courses': COURSES})

async def lesson(request):
    rate_limit(request, 50, 3600)
    cid = request.match_info['course_id']
    idx = int(request.match_info['lesson_index'])
    course = next((x for x in COURSES if x['id'] == cid), None)
    if not course or idx < 0 or idx >= len(course['lessons']):
        raise web.HTTPNotFound(text='Lesson not found')
    title, summary = course['lessons'][idx]
    if not GROQ_API_KEY:
        return response({'course_id':cid,'level':course['level'],'index':idx,'title':title,'content':summary,'practice_prompt':f'Write two sentences about: {title}','ai_generated':False})
    try:
        content = await groq_chat(
            [{'role':'system','content': f"You are a professional English teacher. Create a complete concise lesson for CEFR {course['level']}. Include learning objective, clear Bengali explanation, English examples with translations, common mistakes, guided practice, and a short self-check with answers."},
             {'role':'user','content': f'Lesson title: {title}. Summary: {summary}.'}],
            0.35, 1200
        )
        return response({'course_id':cid,'level':course['level'],'index':idx,'title':title,'content':content,'practice_prompt':f'Write two sentences applying: {title}','ai_generated':True})
    except Exception as e:
        return response({'course_id':cid,'level':course['level'],'index':idx,'title':title,'content':summary,'practice_prompt':f'Write two sentences about: {title}','ai_generated':False})

async def quiz_generate(request):
    rate_limit(request, 30, 3600)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    level = str(b.get('level','B1'))[:2]
    topic = str(b.get('topic','English grammar'))[:120]
    kind = str(b.get('kind','mcq'))[:20]
    if kind not in ('mcq','reading','listening'):
        kind = 'mcq'
    instruction = {
        'mcq': 'Create five clear grammar/vocabulary MCQs. passage and listening_script should be empty.',
        'reading': 'Write a CEFR-appropriate reading passage (100-150 words) and five comprehension MCQs based only on it. Include passage.',
        'listening': 'Write a natural short listening script (80-120 words) and five comprehension MCQs based only on it. Include listening_script.'
    }[kind]
    try:
        d = await groq_json(
            'Create an English assessment. Return JSON with passage, listening_script, and questions array. Each question must have question, options (4 strings), answer_index (0-3), explanation (English), bangla (Bengali explanation).',
            f'CEFR {level}; topic {topic}. {instruction}', 0.4, 1500
        )
        qs = [q for q in d.get('questions', []) if isinstance(q, dict) and len(q.get('options', [])) == 4 and 0 <= int(q.get('answer_index', -1)) < 4][:5]
        if len(qs) < 3:
            raise RuntimeError('Insufficient questions')
        passage = str(d.get('passage',''))[:5000] if kind == 'reading' else ''
        script = str(d.get('listening_script',''))[:3500] if kind == 'listening' else ''
        tid = str(uuid.uuid4())
        payload = {'questions': qs, 'kind': kind, 'passage': passage, 'listening_script': script}
        with db() as c:
            c.execute('INSERT INTO attempts VALUES(?,?,?,?,?,?)', (tid, uid, 'quiz_pending', 0, json.dumps(payload), now()))
        return response({'test_id': tid, 'kind': kind, 'passage': passage, 'listening_script': script, 'questions': [{'question': q['question'], 'options': q['options'], 'bangla': q.get('bangla','')} for q in qs]})
    except Exception as e:
        return response({'error': 'Quiz generation failed', 'detail': str(e)[:180]}, 503)

async def quiz_submit(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    tid = str(b.get('test_id',''))
    answers = b.get('answers', [])
    if not isinstance(answers, list):
        raise web.HTTPBadRequest(text='Invalid quiz submission')
    with db() as c:
        row = c.execute("SELECT * FROM attempts WHERE id=? AND user_id=? AND kind='quiz_pending'", (tid, uid)).fetchone()
        if not row:
            raise web.HTTPNotFound(text='Quiz not found')
        payload = jload(row['details'], {})
        qs = payload.get('questions', []) if isinstance(payload, dict) else payload
        total = len(qs)
        correct = sum(1 for i, q in enumerate(qs) if i < len(answers) and str(answers[i]) == str(q['answer_index']))
        score = round(correct / max(1, total) * 100, 1)
        xp = correct * 2
        c.execute("UPDATE attempts SET kind='quiz',score=?,details=? WHERE id=?", (score, json.dumps({'correct':correct,'total':total}), tid))
        c.execute('INSERT INTO events VALUES(?,?,?,?,?,?)', (str(uuid.uuid4()), uid, 'quiz_completed', 0, xp, now()))
    update_learning_totals(uid, 0, xp)
    review = []
    for i, q in enumerate(qs):
        review.append({
            'question': q.get('question',''),
            'options': q.get('options',[]),
            'answer_index': q.get('answer_index'),
            'user_answer': answers[i] if i < len(answers) else None,
            'explanation': q.get('explanation',''),
            'bangla': q.get('bangla','')
        })
    return response({'score': score, 'correct': correct, 'total': total, 'xp_earned': xp, 'review': review})

async def mistake_add(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    mid = str(b.get('id') or uuid.uuid4())
    with db() as c:
        c.execute('INSERT OR REPLACE INTO mistakes VALUES(?,?,?,?,?,?,?,?,?)', (
            mid, uid, str(b.get('original','')), str(b.get('corrected','')), str(b.get('natural','')),
            str(b.get('professional','')), str(b.get('bangla','')), str(b.get('rule','')), now()
        ))
    return response({'ok': True, 'id': mid})

async def mistake_list(request):
    uid = user_id_from(request)
    require_user(uid)
    with db() as c:
        rows = [dict(x) for x in c.execute('SELECT * FROM mistakes WHERE user_id=? ORDER BY created_at DESC LIMIT 200', (uid,))]
    return response({'mistakes': rows})

async def mistake_delete(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    with db() as c:
        c.execute('DELETE FROM mistakes WHERE id=? AND user_id=?', (str(b.get('id','')), uid))
    return response({'ok': True})

async def event_add(request):
    rate_limit(request, 150, 3600)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    ev = str(b.get('event','practice'))[:80]
    if ev not in ('speaking_session','lesson_completed','flashcard_review'):
        raise web.HTTPBadRequest(text='Unsupported activity')
    mins = max(1, min(float(b.get('minutes',1)), 30)) if ev == 'speaking_session' else (5 if ev == 'lesson_completed' else 1)
    xp = {'speaking_session':10,'lesson_completed':5,'flashcard_review':1}[ev]
    with db() as c:
        c.execute('INSERT INTO events VALUES(?,?,?,?,?,?)', (str(uuid.uuid4()), uid, ev, mins, xp, now()))
    update_learning_totals(uid, mins, xp)
    return response({'ok': True, 'xp_earned': xp, 'minutes_recorded': mins})

async def progress(request):
    uid = user_id_from(request)
    require_user(uid)
    with db() as c:
        rows = [dict(x) for x in c.execute("SELECT substr(created_at,1,10) day, SUM(minutes) minutes,SUM(xp) xp FROM events WHERE user_id=? AND created_at>=? GROUP BY day ORDER BY day", (uid, (date.today()-timedelta(days=6)).isoformat()))]
        total = c.execute('SELECT COALESCE(SUM(minutes),0) minutes,COALESCE(SUM(xp),0) xp FROM events WHERE user_id=?', (uid,)).fetchone()
        attempts = [dict(x) for x in c.execute('SELECT kind,score,created_at FROM attempts WHERE user_id=? ORDER BY created_at DESC LIMIT 30', (uid,))]
    return response({'weekly': rows, 'total_minutes': total['minutes'], 'earned_xp': total['xp'], 'attempts': attempts})

async def leaderboard(request):
    with db() as c:
        rows = [dict(x) for x in c.execute('SELECT user_id,SUM(xp) xp FROM events GROUP BY user_id HAVING SUM(xp)>0 ORDER BY xp DESC LIMIT 20')]
    return response({'leaderboard': [{'display':'Learner '+str(i+1),'user_id': r['user_id'][-4:].rjust(4,'•'),'xp': r['xp']} for i, r in enumerate(rows)], 'note':'Recorded practice XP only.'})

async def _generate_cards(uid, level, topic, count=8):
    d = await groq_json(
        'Generate English vocabulary flashcards for Bengali learners. Return JSON: {"cards":[{"front":"word or phrase","back":"Bengali meaning + short English explanation/example"}]}',
        f'CEFR level {level}; topic/deck: {topic or "Everyday English"}. Give {count} practical items.', 0.5, 1400
    )
    items = d.get('cards', []) if isinstance(d, dict) else []
    saved = []
    with db() as c:
        for it in items[:count]:
            if not isinstance(it, dict):
                continue
            front = str(it.get('front','')).strip()[:200]
            back = str(it.get('back','')).strip()[:400]
            if not front or not back:
                continue
            rid = str(uuid.uuid4())
            c.execute('INSERT INTO reviews VALUES(?,?,?,?,?,?,?,?)', (rid, uid, front, back, now(), 0, 2.5, 0))
            saved.append({'id': rid, 'front': front, 'back': back, 'due_at': now(), 'interval_days': 0, 'ease': 2.5, 'repetitions': 0})
    return saved

async def review_list(request):
    rate_limit(request, 60)
    uid = user_id_from(request)
    require_user(uid)
    deck = request.query.get('deck','').strip()[:60]
    with db() as c:
        rows = [dict(x) for x in c.execute('SELECT id,front,back,due_at,interval_days,ease,repetitions FROM reviews WHERE user_id=? AND due_at<=? ORDER BY due_at LIMIT 100', (uid, now()))]
    if not rows:
        level = str(jload(get_user(uid).get('profile'), {}).get('level') or 'B1')
        try:
            rows = await _generate_cards(uid, level, deck or 'Everyday English', 8)
        except Exception as e:
            log.warning('auto vocab failed: %s', e)
    return response({'cards': rows, 'deck': deck})

async def review_generate(request):
    rate_limit(request, 30)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    level = str(b.get('level','B1'))[:2]
    topic = str(b.get('topic','Everyday English'))[:80]
    try:
        cards = await _generate_cards(uid, level, topic, 8)
        return response({'ok': True, 'cards': cards})
    except Exception as e:
        return response({'error': 'Card generation failed', 'detail': str(e)[:160]}, 503)

async def review_add(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    front = str(b.get('front',''))[:300]
    back = str(b.get('back',''))[:500]
    if not front or not back:
        raise web.HTTPBadRequest(text='front and back required')
    rid = str(uuid.uuid4())
    with db() as c:
        c.execute('INSERT INTO reviews VALUES(?,?,?,?,?,?,?,?)', (rid, uid, front, back, now(), 0, 2.5, 0))
    return response({'ok': True, 'id': rid})

async def review_rate(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    rid = str(b.get('id',''))
    rating = str(b.get('rating','again')).lower()
    with db() as c:
        r = c.execute('SELECT * FROM reviews WHERE id=? AND user_id=?', (rid, uid)).fetchone()
        if not r:
            raise web.HTTPNotFound(text='Card not found')
        reps = r['repetitions']
        interval = r['interval_days']
        ease = r['ease']
        if rating == 'again':
            reps, interval, ease = 0, 1, max(1.3, ease - 0.2)
        elif rating == 'hard':
            interval, ease, reps = max(1, round(max(1, interval)*1.2)), max(1.3, ease - 0.15), reps + 1
        elif rating == 'good':
            interval = 1 if reps == 0 else (6 if reps == 1 else round(interval * ease))
            reps += 1
        else:
            interval = 4 if reps == 0 else round(max(4, interval * ease * 1.3))
            reps += 1
            ease += 0.15
        due = (datetime.utcnow() + timedelta(days=interval)).replace(microsecond=0).isoformat() + 'Z'
        c.execute('UPDATE reviews SET due_at=?,interval_days=?,ease=?,repetitions=? WHERE id=?', (due, interval, ease, reps, rid))
    return response({'ok': True, 'due_at': due, 'interval_days': interval})

async def document_assist(request):
    rate_limit(request, 30, 3600)
    reader = await request.multipart()
    f = await reader.next()
    while f and f.name != 'file':
        f = await reader.next()
    if not f:
        raise web.HTTPBadRequest(text='file is required')
    filename = (f.filename or 'document.txt').lower()
    raw = await f.read(decode=False)
    if not raw or len(raw) > 8 * 1024 * 1024:
        raise web.HTTPBadRequest(text='File must be 1 byte to 8 MB')
    task = request.query.get('task','explain')[:40]
    extracted = ''
    ocr = False
    try:
        if filename.endswith('.pdf'):
            from pypdf import PdfReader
            pdf = PdfReader(io.BytesIO(raw))
            extracted = '\n'.join((page.extract_text() or '') for page in pdf.pages)[:20000]
            if not extracted.strip():
                return response({'error':'Scanned PDF. Upload image or selectable PDF.','ocr_performed':False}, 422)
        elif filename.endswith(('.txt','.md','.csv')):
            extracted = raw.decode('utf-8','replace')[:20000]
        elif filename.endswith(('.png','.jpg','.jpeg','.webp')):
            if not VISION_MODEL:
                return response({'error':'Image OCR needs VISION_MODEL configured.','ocr_performed':False}, 503)
            mime = mimetypes.guess_type(filename)[0] or 'image/jpeg'
            data_uri = f'data:{mime};base64,{base64.b64encode(raw).decode()}'
            url = 'https://api.groq.com/openai/v1/chat/completions'
            headers = {'Authorization': f'Bearer {GROQ_API_KEY}', 'Content-Type': 'application/json'}
            payload = {'model': VISION_MODEL, 'messages':[{'role':'system','content':'Read visible text faithfully.'},{'role':'user','content':[{'type':'text','text':'Extract text.'},{'type':'image_url','image_url':{'url':data_uri}}]}], 'temperature':0, 'max_tokens':1800}
            async with ClientSession(timeout=ClientTimeout(total=45)) as s:
                async with s.post(url, json=payload, headers=headers) as r:
                    d = await r.json(content_type=None)
                    if r.status != 200:
                        raise RuntimeError(f'Vision {r.status}')
                    extracted = d['choices'][0]['message']['content'] or ''
            ocr = True
        else:
            raise web.HTTPBadRequest(text='Supported: PDF, TXT, MD, CSV, images')
        if not extracted.strip():
            return response({'error':'No readable text','ocr_performed':ocr}, 422)
        result = await groq_chat(
            [{'role':'system','content':'You are Coach Maya. Explain study material in clear Bengali and English.'},
             {'role':'user','content': f'Task: {task}\nSource text:\n{extracted}'}],
            0.4, 1200
        )
        return response({'filename': filename, 'extracted_characters': len(extracted), 'text': extracted, 'result': result, 'ocr_performed': ocr})
    except web.HTTPException:
        raise
    except Exception as e:
        return response({'error':'Document assistant failed','detail': str(e)[:180],'ocr_performed': ocr}, 503)

async def admin_overview(request):
    if not ADMIN_TOKEN or not hmac.compare_digest(request.headers.get('X-Admin-Token',''), ADMIN_TOKEN):
        raise web.HTTPForbidden(text='Admin access denied')
    with db() as c:
        users = c.execute('SELECT COUNT(*) n FROM users').fetchone()['n']
        active = c.execute("SELECT COUNT(DISTINCT user_id) n FROM events WHERE created_at>=?", ((date.today()-timedelta(days=7)).isoformat(),)).fetchone()['n']
        xp = c.execute('SELECT COALESCE(SUM(xp),0) n FROM events').fetchone()['n']
    return response({'users': users, 'active_7d': active, 'recorded_xp': xp})

async def profile_save(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    profile = {k: b[k] for k in ('name','level','goal','daily_goal','language','voice_speed') if k in b}
    ensure_user(uid)
    with db() as c:
        c.execute('UPDATE users SET profile=?,updated_at=? WHERE user_id=?', (json.dumps(profile, ensure_ascii=False), now(), uid))
    return response({'ok': True, 'profile': profile})

LEVELS = ['A1','A2','B1','B2','C1','C2']

async def placement_generate(request):
    rate_limit(request, 20, 86400)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    level = str(b.get('level','A1'))[:2]
    try:
        d = await groq_json(
            'Create 12 CEFR English placement MCQs. Return JSON questions array with question, options (4), answer_index, explanation, skill.',
            f'Create balanced placement test around {level}.', 0.4, 1500
        )
        qs = [q for q in d.get('questions', []) if isinstance(q, dict) and len(q.get('options', [])) == 4 and 0 <= int(q.get('answer_index', -1)) < 4][:12]
        if len(qs) < 8:
            raise RuntimeError('Insufficient questions')
        tid = str(uuid.uuid4())
        with db() as c:
            c.execute('INSERT INTO attempts VALUES(?,?,?,?,?,?)', (tid, uid, 'placement_pending', 0, json.dumps(qs), now()))
        return response({'test_id': tid, 'questions': [{'question': q['question'], 'options': q['options'], 'skill': q.get('skill','Grammar')} for q in qs]})
    except Exception as e:
        return response({'error': 'Placement failed', 'detail': str(e)[:160]}, 503)

async def placement_submit(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    tid = str(b.get('test_id',''))
    answers = b.get('answers', [])
    with db() as c:
        row = c.execute("SELECT * FROM attempts WHERE id=? AND user_id=? AND kind='placement_pending'", (tid, uid)).fetchone()
        if not row:
            raise web.HTTPNotFound(text='Placement not found')
        qs = jload(row['details'], [])
        correct = sum(1 for i, q in enumerate(qs) if i < len(answers) and str(answers[i]) == str(q['answer_index']))
        pct = round(correct / max(1, len(qs)) * 100)
        level = 'A1' if pct < 25 else 'A2' if pct < 40 else 'B1' if pct < 58 else 'B2' if pct < 75 else 'C1' if pct < 90 else 'C2'
        c.execute("UPDATE attempts SET kind='placement',score=?,details=? WHERE id=?", (pct, json.dumps({'correct':correct,'total':len(qs),'level':level}), tid))
        row = c.execute('SELECT profile FROM users WHERE user_id=?', (uid,)).fetchone()
        profile = jload(row['profile'])
        profile['level'] = level
        c.execute('UPDATE users SET profile=?,updated_at=? WHERE user_id=?', (json.dumps(profile), now(), uid))
    return response({'score': pct, 'correct': correct, 'total': len(qs), 'level': level, 'note':'Indicative estimate.'})

async def ai_mode(request):
    rate_limit(request, 40, 60)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    mode = str(b.get('mode','conversation'))[:40]
    text = str(b.get('text','')).strip()[:5000]
    if not text:
        raise web.HTTPBadRequest(text='text required')
    modes = {
        'writing':'Review writing and give corrected sample.',
        'translation':'Translate between Bengali and English.',
        'grammar':'Teach grammar with examples and Bengali explanation.',
        'conversation':'Be a natural conversation partner.',
        'interview':'Run a supportive mock interview.',
        'ielts':'Give IELTS practice feedback.',
        'business':'Practise workplace communication.',
        'explain':'Explain topic in Bengali and English.'
    }
    try:
        result = await groq_chat(
            [{'role':'system','content': f"You are Coach Maya, CEFR {str(b.get('level','B1'))[:2]}. {modes.get(mode, modes['conversation'])}"},
             {'role':'user','content': text}],
            0.45, 1300
        )
        return response({'mode': mode, 'result': result})
    except Exception as e:
        return response({'error': 'AI mode failed', 'detail': str(e)[:160]}, 503)

async def memory_list(request):
    uid = user_id_from(request)
    require_user(uid)
    with db() as c:
        rows = c.execute('SELECT id,kind,content,created_at,updated_at FROM memories WHERE user_id=? ORDER BY updated_at DESC LIMIT 100', (uid,)).fetchall()
    return response({'memories': [dict(x) for x in rows]})

async def memory_save(request):
    rate_limit(request, 40, 3600)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    content = str(b.get('content','')).strip()[:1200]
    if not content:
        raise web.HTTPBadRequest(text='content required')
    mid = str(uuid.uuid4())
    with db() as c:
        c.execute('INSERT INTO memories VALUES(?,?,?,?,?,?)', (mid, uid, str(b.get('kind','learning_preference'))[:40], content, now(), now()))
    return response({'ok': True, 'id': mid})

async def memory_delete(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    with db() as c:
        c.execute('DELETE FROM memories WHERE id=? AND user_id=?', (str(b.get('id','')), uid))
    return response({'ok': True})

async def roadmap(request):
    rate_limit(request, 20)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    try:
        d = await groq_json(
            'Design a practical 8-week CEFR learning roadmap. Return JSON with weeks array; each week has week, focus, outcomes array, activities array, checkpoint.',
            f"Learner level {str(b.get('level','A1'))[:2]}, goal {str(b.get('goal','General English'))[:100]}.", 0.4, 1400
        )
        return response({'roadmap': d.get('weeks', [])[:8]})
    except Exception as e:
        return response({'error': 'Roadmap failed', 'detail': str(e)[:160]}, 503)

async def study_plan(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    goal = int(b.get('daily_goal',10))
    goal = goal if goal in (5,10,20) else 10
    tasks = [
        {'id':'vocab','title':'Vocabulary review','minutes':max(1, goal//4),'skill':'Vocabulary'},
        {'id':'grammar','title':'Grammar mini-lesson','minutes':max(1, goal//4),'skill':'Grammar'},
        {'id':'speaking','title':'Speak with Coach Maya','minutes':max(1, goal//3),'skill':'Speaking'},
        {'id':'reading','title':'Read and summarise','minutes':max(1, goal - max(3, goal//4*2 + goal//3)),'skill':'Reading'}
    ]
    day = date.today().isoformat()
    with db() as c:
        c.execute('INSERT OR IGNORE INTO plans VALUES(?,?,?,?,?,?)', (str(uuid.uuid4()), uid, day, json.dumps(tasks), '[]', now()))
        row = c.execute('SELECT * FROM plans WHERE user_id=? AND plan_date=?', (uid, day)).fetchone()
    return response({'date': day, 'goal': goal, 'tasks': tasks, 'completed': jload(row['completed'], [])})

async def plan_complete(request):
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    day = str(b.get('date', date.today().isoformat()))
    task = str(b.get('task_id',''))
    with db() as c:
        row = c.execute('SELECT * FROM plans WHERE user_id=? AND plan_date=?', (uid, day)).fetchone()
        if not row:
            raise web.HTTPNotFound(text='Plan not found')
        tasks = jload(row['items'], [])
        if task not in [str(x.get('id','')) for x in tasks if isinstance(x, dict)]:
            raise web.HTTPBadRequest(text='Unknown task')
        done = jload(row['completed'], [])
        newly = task not in done
        if newly:
            done.append(task)
        c.execute('UPDATE plans SET completed=? WHERE user_id=? AND plan_date=?', (json.dumps(done), uid, day))
        if newly:
            c.execute('INSERT INTO events VALUES(?,?,?,?,?,?)', (str(uuid.uuid4()), uid, 'plan_task_completed', 0, 2, now()))
    if newly:
        update_learning_totals(uid, 0, 2)
    return response({'ok': True, 'completed': done, 'xp_earned': 2 if newly else 0})

async def badges(request):
    uid = user_id_from(request)
    require_user(uid)
    with db() as c:
        xp = c.execute('SELECT COALESCE(SUM(xp),0) n FROM events WHERE user_id=?', (uid,)).fetchone()['n']
        ev = c.execute('SELECT COUNT(*) n FROM events WHERE user_id=?', (uid,)).fetchone()['n']
        quizzes = c.execute("SELECT COUNT(*) n FROM attempts WHERE user_id=? AND kind NOT IN ('placement_pending','placement')", (uid,)).fetchone()['n']
        for key, ok in [('first_step', ev>=1), ('quiz_starter', quizzes>=1), ('xp_100', xp>=100), ('xp_500', xp>=500), ('consistent_learner', ev>=7)]:
            if ok:
                c.execute('INSERT OR IGNORE INTO badges VALUES(?,?,?,?)', (str(uuid.uuid4()), uid, key, now()))
        rows = c.execute('SELECT badge_key,earned_at FROM badges WHERE user_id=? ORDER BY earned_at', (uid,)).fetchall()
    return response({'badges': [dict(x) for x in rows]})

async def exam_assess(request):
    rate_limit(request, 20)
    b = await request.json()
    uid = user_id_from(request, b)
    require_user(uid)
    text = str(b.get('text','')).strip()[:6000]
    kind = str(b.get('kind','writing'))[:30]
    if not text:
        raise web.HTTPBadRequest(text='text required')
    try:
        d = await groq_json(
            'Assess this English practice response. Return JSON overall (0-100), criteria object, strengths array, improvements array, corrected_sample, next_practice.',
            f"Assess {kind} at CEFR {str(b.get('level','B1'))[:2]}:\n{text}", 0.3, 900
        )
        score = max(0, min(100, int(d.get('overall',0))))
        with db() as c:
            c.execute('INSERT INTO attempts VALUES(?,?,?,?,?,?)', (str(uuid.uuid4()), uid, kind, score, json.dumps(d), now()))
        return response({'assessment': d, 'official_score': False})
    except Exception as e:
        return response({'error': 'Assessment failed', 'detail': str(e)[:160]}, 503)

async def telegram_webhook(request):
    if WEBHOOK_SECRET and not hmac.compare_digest(request.headers.get('X-Telegram-Bot-Api-Secret-Token',''), WEBHOOK_SECRET):
        raise web.HTTPForbidden(text='Invalid webhook secret')
    app = request.app
    tg = app.get('telegram')
    if not tg:
        return response({'error':'Telegram bot not configured'}, 503)
    data = await request.json()
    await tg.process_update(Update.de_json(data, tg.bot))
    return response({'ok': True})

CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,X-Telegram-Init-Data,X-Session-Token,X-Admin-Token',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Max-Age': '86400'
}
def with_cors(resp):
    resp.headers.update(CORS_HEADERS)
    return resp
PUBLIC_PATHS = {'/api/session','/api/health','/webhook','/api/admin/overview'}

@web.middleware
async def middleware(request, handler):
    if request.method == 'OPTIONS':
        return web.Response(status=204, headers=CORS_HEADERS)
    raw = request.headers.get('X-Telegram-Init-Data','')
    token = request.headers.get('X-Session-Token','')
    if raw:
        verified = verify_telegram_init_data(raw)
        if not verified:
            return with_cors(response({'error':'Invalid Telegram initData','code':'bad_init_data'}, 403))
        request['verified_user_id'] = 'tg_' + verified
    elif token:
        verified = verify_session(token)
        if not verified:
            return with_cors(response({'error':'Session expired','code':'session_expired'}, 401))
        request['verified_user_id'] = verified
    elif request.path not in PUBLIC_PATHS:
        return with_cors(response({'error':'Session required','code':'no_session'}, 401))
    try:
        resp = await handler(request)
    except web.HTTPException as e:
        return with_cors(response({'error': e.text or e.reason}, e.status))
    except Exception:
        log.exception('Unhandled error')
        return with_cors(response({'error':'Internal error'}, 500))
    return with_cors(resp)

def create_app():
    app = web.Application(middlewares=[middleware], client_max_size=MAX_BODY)
    routes = [
        ('POST','/api/session',create_session), ('GET','/api/health',health),
        ('GET','/api/user/load',user_load), ('POST','/api/user/save',user_save),
        ('POST','/api/ai/chat',chat), ('POST','/api/tts',tts),
        ('POST','/api/ai/transcribe',transcribe), ('POST','/api/ai/grammar',grammar),
        ('POST','/api/ai/report',report), ('POST','/api/ai/pitch',pitch),
        ('GET','/api/courses',courses), ('GET','/api/courses/{course_id}/lessons/{lesson_index}',lesson),
        ('POST','/api/quiz/generate',quiz_generate), ('POST','/api/quiz/submit',quiz_submit),
        ('POST','/api/mistakes',mistake_add), ('GET','/api/mistakes',mistake_list), ('POST','/api/mistakes/delete',mistake_delete),
        ('POST','/api/events',event_add), ('GET','/api/progress',progress), ('GET','/api/leaderboard',leaderboard),
        ('GET','/api/reviews',review_list), ('POST','/api/reviews/generate',review_generate),
        ('POST','/api/reviews',review_add), ('POST','/api/reviews/rate',review_rate),
        ('POST','/api/documents/analyze',document_assist), ('GET','/api/admin/overview',admin_overview),
        ('POST','/api/user/profile',profile_save), ('POST','/api/placement/generate',placement_generate),
        ('POST','/api/placement/submit',placement_submit), ('POST','/api/ai/mode',ai_mode),
        ('GET','/api/memory',memory_list), ('POST','/api/memory',memory_save), ('POST','/api/memory/delete',memory_delete),
        ('POST','/api/roadmap',roadmap), ('POST','/api/study-plan',study_plan), ('POST','/api/study-plan/complete',plan_complete),
        ('GET','/api/badges',badges), ('POST','/api/exams/assess',exam_assess)
    ]
    for method, path, handler in routes:
        app.router.add_route(method, path, handler)
    app.router.add_post('/webhook', telegram_webhook)
    return app

async def on_startup(app):
    init_db()
    if BOT_TOKEN and RENDER_URL:
        try:
            app['telegram'] = Application.builder().token(BOT_TOKEN).build()
            app['telegram'].add_handler(CommandHandler('start', start))
            await app['telegram'].initialize()
            await app['telegram'].start()
            await app['telegram'].bot.set_webhook(RENDER_URL + '/webhook', drop_pending_updates=False, secret_token=WEBHOOK_SECRET or None)
        except Exception:
            log.exception('Webhook setup failed')

async def on_cleanup(app):
    tg = app.get('telegram')
    if tg:
        await tg.stop()
        await tg.shutdown()

if __name__ == '__main__':
    application = create_app()
    application.on_startup.append(on_startup)
    application.on_cleanup.append(on_cleanup)
    web.run_app(application, host='0.0.0.0', port=PORT)
