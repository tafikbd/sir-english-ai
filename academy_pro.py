"""Professional Skills Academy — curriculum, lesson content and quiz grading.

Pure Python, no network access, no AI calls. Answer keys live only here and are
never sent to the browser. Structure is fixed:
  3 courses x 4 levels x 3 modules = 12 modules per course
  each module = 4 weeks (UNDERSTAND, DEVELOP, PRACTICE, APPLY & ASSESS)

Only modules listed in CONTENT have lessons. Other modules are shown with their
real objectives and marked "coming" in the UI; they cannot be started.
"""

PASS_PERCENT = 80  # knowledge-check threshold (configurable here)
WEEK_STAGES = {
    1: "UNDERSTAND",
    2: "DEVELOP",
    3: "PRACTICE",
    4: "APPLY & ASSESS",
}
LEVEL_NAMES = {1: "Beginner", 2: "Intermediate", 3: "Advanced", 4: "Mastery"}

# ---------------------------------------------------------------------------
# Course structure: titles and objectives for all 36 modules.
# ---------------------------------------------------------------------------
_MODULES = {
    "communication": [
        ("Communication Foundation", "Understand the purpose of communication, communication styles, verbal and non-verbal signals, clarity, context and common problems."),
        ("Confidence Building", "Reduce hesitation, organise thoughts before speaking and build a consistent speaking habit."),
        ("Self Introduction", "Deliver personal and professional introductions that are clear and memorable."),
        ("Everyday Conversation", "Use greetings, small talk and natural conversation transitions."),
        ("Structured Speaking", "Organise ideas, explain processes, tell stories and express opinions simply."),
        ("Active Listening", "Listen for meaning, identify key information, summarise and respond."),
        ("Asking Questions", "Ask open, clarifying and follow-up questions in professional settings."),
        ("Written Communication", "Write professional emails, workplace messages and clear instructions."),
        ("Presentation Mastery", "Structure a presentation, explain data and handle audience questions."),
        ("Persuasion and Negotiation", "Present arguments ethically, prepare for negotiation and find common ground."),
        ("Conflict Management", "Disagree respectfully, handle difficult conversations and give constructive feedback."),
        ("Leadership Communication", "Run meetings, delegate, motivate others and explain decisions."),
    ],
    "networking": [
        ("Networking Foundation", "Understand why relationships matter, networking ethics and the difference between genuine networking and transactional behaviour."),
        ("Social Confidence", "Approach unfamiliar people and join group discussions respectfully."),
        ("First Connection", "Open conversations, find common interests and end conversations naturally."),
        ("Relationship Basics", "Understand trust, reliability, professional boundaries and mutual respect."),
        ("Relationship Building", "Maintain contact, follow up appropriately and offer useful support."),
        ("Digital Networking", "Communicate professionally online with safe and respectful etiquette."),
        ("Personal Branding", "Describe your strengths and achievements honestly in a professional profile."),
        ("Professional Outreach", "Contact professionals politely, request guidance and follow up without being intrusive."),
        ("Strategic Networking", "Identify relevant communities and build a networking plan."),
        ("Collaboration and Partnership", "Discuss shared interests, divide responsibilities and manage expectations."),
        ("Influence and Reputation", "Build credibility, consistency and responsible professional behaviour."),
        ("Opportunity Development", "Turn relationships into learning, mentorship and professional opportunities."),
    ],
    "industry": [
        ("Understanding Industries", "Explain what an industry is, how industries differ and how they relate to jobs."),
        ("Business Fundamentals", "Explain business models, revenue, costs, profit and how organisations create value."),
        ("Economy Fundamentals", "Explain supply and demand, inflation, interest rates and employment at an educational level."),
        ("The Professional World", "Describe organisations, departments, roles and workplace structures."),
        ("Technology Industry", "Explain software, cloud computing, cybersecurity, AI and data at an educational level."),
        ("Finance and Banking", "Explain banks, payments, loans and financial terminology. Educational only, no investment advice."),
        ("Marketing and Commerce", "Explain branding, customer segments, sales and e-commerce."),
        ("Operations and Management", "Explain supply chains, inventory, quality and organisational efficiency."),
        ("Market Research", "Form research questions, compare sources and present findings."),
        ("Business Strategy", "Explain goals, competitive advantage, risks and strategic planning."),
        ("Global Industry", "Explain international trade, multinational companies and cultural differences in business."),
        ("Technology and Economic Change", "Explain automation, digital transformation and changing job requirements."),
    ],
}

COURSE_TITLES = {
    "communication": "Communication Mastery",
    "networking": "Networking Mastery",
    "industry": "Industry Intelligence & Business Knowledge",
}


def _build_courses():
    courses = {}
    for cid, mods in _MODULES.items():
        levels = []
        for lvl in range(1, 5):
            modules = []
            for k in range(3):
                no = (lvl - 1) * 3 + k + 1
                title, objective = mods[no - 1]
                modules.append({"no": no, "title": title, "objective": objective})
            levels.append({"level": lvl, "name": LEVEL_NAMES[lvl], "modules": modules})
        courses[cid] = {"id": cid, "title": COURSE_TITLES[cid], "levels": levels}
    return courses


COURSES = _build_courses()

# ---------------------------------------------------------------------------
# Lesson content. Only fully written modules appear here.
# Keys: module -> week -> {"lessons": [...], "quiz": [...]}
# Quiz "answer" is the zero-based index of the correct option (server-only).
# ---------------------------------------------------------------------------
CONTENT = {
    "communication": {
        1: {
            1: {
                "lessons": [
                    {
                        "title": "What is communication?",
                        "objective": "Explain the three parts of communication and why checking understanding matters.",
                        "learn_en": "Communication means sending a message so that another person understands it. It has three parts: the sender (the person who speaks or writes), the message (what is said), and the receiver (the person who listens or reads). Good communication is clear, suits the situation, and is checked: did the other person really understand?",
                        "learn_bn": "যোগাযোগ মানে এমনভাবে বার্তা পাঠানো যাতে অন্য মানুষ সেটি বুঝতে পারে। যোগাযোগের তিনটি অংশ থাকে: প্রেরক (যে বলে বা লেখে), বার্তা (যা বলা হয়), এবং গ্রহীতা (যে শোনে বা পড়ে)। ভালো যোগাযোগ স্পষ্ট হয়, পরিস্থিতির সাথে মানানসই হয়, এবং আপনি নিশ্চিত হন যে অন্য জন সত্যিই বুঝেছেন।",
                        "examples": [
                            {"en": "I sent the file. Did you get it?", "bn": "আমি ফাইলটি পাঠিয়েছি। তুমি কি পেয়েছ?"},
                            {"en": "Sorry, can you repeat that more slowly?", "bn": "দুঃখিত, আপনি কি একটু ধীরে আবার বলবেন?"},
                            {"en": "So you mean the meeting moved to 3 pm?", "bn": "তার মানে কি মিটিংটি বিকেল ৩টায় সরানো হয়েছে?"},
                        ],
                        "vocab": [
                            {"word": "communication", "bn": "যোগাযোগ", "example": "Good communication saves time."},
                            {"word": "message", "bn": "বার্তা", "example": "The message was short and clear."},
                            {"word": "sender", "bn": "প্রেরক", "example": "The sender wrote the email."},
                            {"word": "receiver", "bn": "গ্রহীতা", "example": "The receiver confirmed the date."},
                            {"word": "clarity", "bn": "স্পষ্টতা", "example": "Clarity makes work faster."},
                        ],
                        "practice": "Write one sentence you said today, then write who the sender and the receiver were.",
                    },
                    {
                        "title": "Verbal and non-verbal communication",
                        "objective": "Identify how tone, face and posture change the meaning of the same words.",
                        "learn_en": "Verbal communication uses words. Non-verbal communication uses tone of voice, facial expression, eye contact, posture and gestures. Often the words say one thing while the tone says another. The word 'Okay' can show happiness, annoyance or doubt, depending on how it is said.",
                        "learn_bn": "কথার শব্দ ব্যবহার করা হলো ভার্বাল যোগাযোগ। গলার সুর, মুখের ভাব, চোখের দৃষ্টি, ভঙ্গি ও হাতের নড়াচড়া হলো অশাব্দিক যোগাযোগ। অনেক সময় শব্দ এক কথা বলে, কিন্তু সুর অন্য কথা বলে। 'ঠিক আছে' কথাটি খুশি, বিরক্ত বা সন্দেহ, যেকোনো ভাব প্রকাশ করতে পারে।",
                        "examples": [
                            {"en": "'Okay.' said with a smile means: I agree happily.", "bn": "হাসিমুখে 'ঠিক আছে' বললে বোঝায়: আমি খুশি মনে রাজি।"},
                            {"en": "'Okay.' said flatly and looking away may mean: I'm not convinced.", "bn": "নিরস সুরে ও অন্যদিকে তাকিয়ে 'ঠিক আছে' বললে বোঝায়: আমি পুরোপুরি রাজি নই।"},
                        ],
                        "vocab": [
                            {"word": "tone", "bn": "সুর", "example": "His tone was friendly."},
                            {"word": "posture", "bn": "শারীরিক ভঙ্গি", "example": "Good posture shows confidence."},
                            {"word": "eye contact", "bn": "চোখে চোখ রাখা", "example": "Eye contact builds trust."},
                            {"word": "gesture", "bn": "হাতের ইশারা", "example": "A small gesture can explain a point."},
                        ],
                        "practice": "Say 'I can help you tomorrow' first in a warm voice, then in a flat voice. Write one sentence about what changed.",
                    },
                ],
                "quiz": [
                    {"q": "What are the three main parts of communication?", "options": ["Sender, message, receiver", "Speaker, listener, room", "Words, numbers, pictures", "Start, middle, end"], "answer": 0, "explain": "Communication has a sender, a message and a receiver."},
                    {"q": "Which of these is non-verbal communication?", "options": ["The words you choose", "Your facial expression", "The spelling of a message", "The language you use"], "answer": 1, "explain": "Facial expression is non-verbal; it is not made of words."},
                    {"q": "Why do we check understanding?", "options": ["To make the other person feel small", "To confirm the message was received correctly", "To end the conversation quickly", "Because it is a grammar rule"], "answer": 1, "explain": "Checking confirms the receiver understood the message."},
                    {"q": "A flat, quiet 'Okay.' most likely shows:", "options": ["Excitement", "Possible doubt or unhappiness", "Confusion about grammar", "Full agreement with the plan"], "answer": 1, "explain": "Tone can show doubt even when the word is positive."},
                    {"q": "Which sentence is a good clarity check?", "options": ["Did that make sense to you?", "Whatever.", "Be quiet.", "Anyway, moving on."], "answer": 0, "explain": "Asking if it made sense checks whether the listener understood."},
                ],
            },
            2: {
                "lessons": [
                    {
                        "title": "Passive, assertive and aggressive communication",
                        "objective": "Recognise the three communication styles and choose the assertive one.",
                        "learn_en": "Passive communication hides your own needs to avoid conflict. Aggressive communication attacks or pushes others. Assertive communication states your view clearly and respectfully, and still listens to the other person. Assertive is usually the most effective style in professional life.",
                        "learn_bn": "প্যাসিভ যোগাযোগে আপনি নিজের চাহিদা চেপে রাখেন যাতে ঝামেলা না হয়। অ্যাগ্রেসিভ যোগাযোগে অন্যকে আঘাত করা বা জোর করা হয়। অ্যাসারটিভ যোগাযোগে আপনি সম্মান রেখে নিজের মত স্পষ্টভাবে জানান এবং অন্যের কথাও শোনেন। পেশাগত জীবনে সাধারণত এই স্টাইলই সবচেয়ে কার্যকর।",
                        "examples": [
                            {"en": "Passive: 'Whatever you think is fine.'", "bn": "প্যাসিভ: 'আপনি যা ভাবেন, সেটাই ঠিক।'"},
                            {"en": "Aggressive: 'Your plan is useless.'", "bn": "অ্যাগ্রেসিভ: 'আপনার পরিকল্পনাটা অকেজো।'"},
                            {"en": "Assertive: 'I see a risk in this plan. Can we discuss another option?'", "bn": "অ্যাসারটিভ: 'এই পরিকল্পনায় আমি একটি ঝুঁকি দেখছি। আমরা অন্য বিকল্প নিয়ে আলোচনা করতে পারি?'"},
                        ],
                        "vocab": [
                            {"word": "assertive", "bn": "দৃঢ় ও সম্মানজনক", "example": "She gave an assertive answer."},
                            {"word": "passive", "bn": "নিষ্ক্রিয়", "example": "A passive reply avoids the real issue."},
                            {"word": "respectful", "bn": "শ্রদ্ধাশীল", "example": "Keep your tone respectful."},
                        ],
                        "practice": "Rewrite 'Your idea won't work' in an assertive way that explains your concern and offers a next step.",
                    },
                    {
                        "title": "Clear and concrete sentences",
                        "objective": "Rewrite vague sentences into clear, specific and actionable ones.",
                        "learn_en": "A clear sentence has one main idea, uses specific words, and makes the next step visible. Vague words like 'thing', 'stuff', 'maybe' and 'sometime' make the listener guess. Replace them with a named item, a day or a time.",
                        "learn_bn": "একটি স্পষ্ট বাক্যে একটিই মূল ধারণা থাকে, নির্দিষ্ট শব্দ থাকে এবং পরের ধাপটি বোঝা যায়। 'জিনিস', 'কিছু', 'হয়তো', 'কোনো একদিন' এর মতো অস্পষ্ট শব্দ শ্রোতাকে অনুমান করতে বাধ্য করে। এর বদলে নির্দিষ্ট বিষয়, দিন বা সময় বলুন।",
                        "examples": [
                            {"en": "Vague: 'We should maybe look at that thing sometime.'", "bn": "অস্পষ্ট: 'আমরা হয়তো কোনো একদিন ওই বিষয়টা দেখতে পারি।'"},
                            {"en": "Clear: 'Let's review the sales report on Friday.'", "bn": "স্পষ্ট: 'চলুন শুক্রবার বিক্রয় প্রতিবেদনটি পর্যালোচনা করি।'"},
                        ],
                        "vocab": [
                            {"word": "specific", "bn": "নির্দিষ্ট", "example": "Give a specific date."},
                            {"word": "vague", "bn": "অস্পষ্ট", "example": "The instructions were vague."},
                            {"word": "action", "bn": "কাজ / পদক্ষেপ", "example": "What is the next action?"},
                        ],
                        "practice": "Rewrite 'Send stuff when you can' so it names the item and a time.",
                    },
                ],
                "quiz": [
                    {"q": "Assertive communication means:", "options": ["Staying silent to avoid conflict", "Stating your view clearly and respectfully", "Winning arguments at any cost", "Agreeing with everyone"], "answer": 1, "explain": "Assertive communication is clear and respectful."},
                    {"q": "Which sentence is aggressive?", "options": ["Your idea is useless and you never think.", "I see a risk here. Can we check it?", "I'm not sure, but maybe we could try it.", "Let's look at this together."], "answer": 0, "explain": "It attacks the person instead of the idea."},
                    {"q": "Choose the clearest sentence.", "options": ["We should maybe look at that thing sometime.", "Let's review the sales report on Friday.", "Sometime soon, perhaps, someone could check.", "Stuff needs to be done about it at some point."], "answer": 1, "explain": "It names the item and the day."},
                    {"q": "Passive communication often leads to:", "options": ["Clear decisions", "Unexpressed needs and frustration", "Faster meetings", "Strong leadership"], "answer": 1, "explain": "Hidden needs often build up as frustration."},
                    {"q": "Which sentence uses a concrete detail?", "options": ["Please send it soon.", "Please send the invoice by 5 pm today.", "Send stuff when you can.", "Maybe send it."], "answer": 1, "explain": "The invoice and the time are specific."},
                ],
            },
            3: {
                "lessons": [
                    {
                        "title": "Understanding context: audience, purpose and setting",
                        "objective": "Choose a suitable tone for different audiences and situations.",
                        "learn_en": "Context is the audience (who you speak to), the purpose (why you speak), and the setting (where and how). The same request can sound very different to a friend, a manager or a customer. Formal situations need polite forms and complete sentences; informal situations allow shorter, friendlier language.",
                        "learn_bn": "প্রেক্ষাপট মানে শ্রোতা (কার সাথে কথা বলছেন), উদ্দেশ্য (কেন বলছেন), এবং পরিবেশ (কোথায় ও কীভাবে বলছেন)। একই অনুরোধ বন্ধু, ম্যানেজার বা গ্রাহকের কাছে ভিন্নভাবে শোনাতে পারে। আনুষ্ঠানিক পরিস্থিতিতে ভদ্র ও পূর্ণ বাক্য দরকার; অনানুষ্ঠানিক পরিস্থিতিতে ছোট ও বন্ধুত্বপূর্ণ ভাষা চলে।",
                        "examples": [
                            {"en": "To a friend: 'Hey Rafi, can you send the file?'", "bn": "বন্ধুকে: 'রাফি, ফাইলটা পাঠাতে পারবে?'"},
                            {"en": "To a manager: 'Dear Mr. Rahman, could you please send the file when it is ready?'", "bn": "ম্যানেজারকে: 'প্রিয় মি. রহমান, ফাইলটি প্রস্তুত হলে কি পাঠাতে পারবেন?'"},
                        ],
                        "vocab": [
                            {"word": "audience", "bn": "শ্রোতা / দর্শক", "example": "Know your audience before you speak."},
                            {"word": "purpose", "bn": "উদ্দেশ্য", "example": "What is the purpose of this email?"},
                            {"word": "formal", "bn": "আনুষ্ঠানিক", "example": "Use formal language in an interview."},
                        ],
                        "practice": "Write the same request twice: once for a close friend and once for your manager.",
                    },
                    {
                        "title": "Common communication problems",
                        "objective": "Spot assumptions, jargon, interruptions and information overload.",
                        "learn_en": "Common problems include assumptions (thinking others already know), jargon (technical words the listener does not know), information overload (too many details at once), and interruptions. Good communicators notice these problems and fix them: they explain terms, give one key point at a time, and ask 'Does that make sense?'",
                        "learn_bn": "সাধারণ সমস্যার মধ্যে আছে অনুমান (ভাবা যে অন্যরা আগে থেকেই জানেন), জার্গন (শ্রোতার অজানা প্রযুক্তিগত শব্দ), অতিরিক্ত তথ্য (একসাথে অনেক বিবরণ), এবং বাধা দেওয়া। ভালো যোগাযোগকারী এগুলো লক্ষ্য করে ঠিক করেন: শব্দের অর্থ বলেন, একবারে একটি মূল বিষয় বলেন এবং জিজ্ঞেস করেন 'বিষয়টি কি পরিষ্কার হয়েছে?'",
                        "examples": [
                            {"en": "Jargon: 'We need to leverage synergies by Q3.'", "bn": "জার্গন: 'আমাদের তৃতীয় কোয়ার্টারের মধ্যে সমন্বয়গুলো কাজে লাগাতে হবে।'"},
                            {"en": "Plain: 'We should work together to finish by September.'", "bn": "সহজ: 'সেপ্টেম্বরের মধ্যে শেষ করতে আমাদের একসাথে কাজ করা উচিত।'"},
                        ],
                        "vocab": [
                            {"word": "assumption", "bn": "অনুমান", "example": "Don't make assumptions about what others know."},
                            {"word": "jargon", "bn": "বিশেষ পরিভাষা", "example": "Avoid jargon with new colleagues."},
                            {"word": "interrupt", "bn": "বাধা দেওয়া", "example": "Let her finish before you interrupt."},
                        ],
                        "practice": "Take one sentence of jargon from your work or study and rewrite it in plain words.",
                    },
                ],
                "quiz": [
                    {"q": "Which message is best for a manager?", "options": ["Hey, send me the thing", "Dear Ms. Karim, could you please send the report when it is ready?", "Yo where's the file", "Send it now!!!"], "answer": 1, "explain": "It is polite, specific and suited to a manager."},
                    {"q": "Jargon is a risk because:", "options": ["It always sounds rude", "The listener may not know the words", "It is always too short", "It makes grammar wrong"], "answer": 1, "explain": "Specialist words can block understanding."},
                    {"q": "Which is an assumption problem?", "options": ["Thinking everyone already knows the goal without saying it", "Speaking slowly", "Asking a question", "Summarising the meeting"], "answer": 0, "explain": "Assuming shared knowledge is an assumption problem."},
                    {"q": "Best response to an interruption in a meeting:", "options": ["Stop and never speak again", "Pause politely, then return to your point or ask to finish", "Shout over the speaker", "Leave the room"], "answer": 1, "explain": "Stay calm and get back to your point."},
                    {"q": "Which one is too much information?", "options": ["One key point with a short example", "A 20-minute story when two sentences would do", "A clear next step", "A short summary"], "answer": 1, "explain": "Long detail when a short answer is enough overloads the listener."},
                ],
            },
            4: {
                "lessons": [
                    {
                        "title": "Real-world mission: observe a conversation",
                        "objective": "Apply the module's ideas by observing a real conversation for five minutes.",
                        "learn_en": "Mission: watch or join one real conversation for five minutes (a family discussion, a shop, a meeting, a call). Write three observations: one clear message, one non-verbal signal, and one moment that could have been clearer. Observing your own conversations is the fastest way to improve.",
                        "learn_bn": "মিশন: পাঁচ মিনিটের জন্য একটি বাস্তব কথোপকথন লক্ষ্য করুন (পরিবারের আলোচনা, দোকান, মিটিং বা ফোন কল)। তিনটি বিষয় লিখুন: একটি স্পষ্ট বার্তা, একটি অশাব্দিক সংকেত, এবং এমন একটি মুহূর্ত যা আরও স্পষ্ট হতে পারত। নিজের কথোপকথন লক্ষ্য করাই উন্নতির দ্রুততম উপায়।",
                        "examples": [
                            {"en": "Observation example: 'The shopkeeper repeated the price slowly when I looked confused.'", "bn": "পর্যবেক্ষণের উদাহরণ: 'আমি বিভ্রান্ত দেখালে দোকানদার ধীরে দাম আবার বললেন।'"},
                        ],
                        "vocab": [
                            {"word": "observe", "bn": "লক্ষ্য করা", "example": "Observe before you judge."},
                        ],
                        "practice": "Write your three observations in English. Keep each one to one sentence.",
                    },
                    {
                        "title": "Module wrap-up and self-check",
                        "objective": "Summarise the module and identify the skill to practise next.",
                        "learn_en": "Summary: communication has a sender, message and receiver; tone and body language carry meaning; assertive style is respectful and clear; clear messages are specific; context decides tone; common problems are assumptions, jargon, overload and interruptions. Choose one habit to practise this week.",
                        "learn_bn": "সারসংক্ষেপ: যোগাযোগে প্রেরক, বার্তা ও গ্রহীতা থাকে; সুর ও শারীরিক ভাষা অর্থ বহন করে; অ্যাসারটিভ স্টাইল সম্মানজনক ও স্পষ্ট; স্পষ্ট বার্তা নির্দিষ্ট হয়; প্রেক্ষাপট সুর ঠিক করে; সাধারণ সমস্যা হলো অনুমান, জার্গন, অতিরিক্ত তথ্য ও বাধা। এই সপ্তাহে একটি অভ্যাস বেছে নিন।",
                        "examples": [],
                        "vocab": [],
                        "practice": "Write one habit you will practise this week, for example: 'I will check understanding at the end of each call.'",
                    },
                ],
                "quiz": [
                    {"q": "Which combination best describes a clear message?", "options": ["Long, vague, many ideas", "Short, specific, one clear purpose", "Full of jargon, no example", "Fast and unchecked"], "answer": 1, "explain": "Clear messages are short, specific and purposeful."},
                    {"q": "'Context' in communication means:", "options": ["The audience, purpose and setting", "The length of the message", "The font used", "Only the spelling"], "answer": 0, "explain": "Context covers who, why and where."},
                    {"q": "A friend says 'Fine.' quickly and looks away. Best response:", "options": ["Ignore it completely", "Ask gently: 'Is something bothering you, or are you okay?'", "Say 'Good, then we're done'", "Repeat 'fine' back"], "answer": 1, "explain": "A gentle check respects the friend and invites honesty."},
                    {"q": "Which is non-verbal communication?", "options": ["A written email", "Posture and eye contact", "A spoken sentence", "A text message"], "answer": 1, "explain": "Posture and eye contact communicate without words."},
                    {"q": "Assertive reply when you disagree with a plan:", "options": ["'Your plan is stupid.'", "'I think there's a risk. Could we look at an alternative?'", "Say nothing and resent it", "Leave the meeting"], "answer": 1, "explain": "It states the concern respectfully and offers a next step."},
                ],
            },
        },
    },
}


# Additional Communication Mastery modules (kept in a separate file for size).
from academy_content_comm import MODULES as _COMM_MORE  # noqa: E402
CONTENT["communication"].update(_COMM_MORE)

def _balance_answers():
    """Deterministically reorder each question's options so the correct answer is spread across positions.
    Uses a stable hash (not Python's randomised hash) so the order is identical on every restart."""
    import hashlib
    for course in CONTENT.values():
        for mod in course.values():
            for wk in mod.values():
                for q in wk["quiz"]:
                    if q.get("_shuffled"):
                        continue
                    correct = q["options"][q["answer"]]
                    h = int(hashlib.sha256(q["q"].encode("utf-8")).hexdigest(), 16)
                    opts = q["options"][:]
                    k = h % len(opts)
                    opts = opts[k:] + opts[:k]  # rotation keeps distractor order readable
                    q["options"] = opts
                    q["answer"] = opts.index(correct)
                    q["_shuffled"] = True


_balance_answers()

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def module_def(course, module):
    """Return the module record or None."""
    c = COURSES.get(course)
    if not c or not isinstance(module, int):
        return None
    for lvl in c["levels"]:
        for m in lvl["modules"]:
            if m["no"] == module:
                return m
    return None


def has_content(course, module):
    return module in CONTENT.get(course, {})


def lesson_key(module, week, lesson):
    return f"m{module}w{week}l{lesson}"


def quiz_key(module, week):
    return f"m{module}w{week}q"


def week_lessons(course, module, week):
    """Lesson count for a written week, 0 otherwise."""
    wk = CONTENT.get(course, {}).get(module, {}).get(week)
    return len(wk["lessons"]) if wk else 0


def validate_ids(course, module, week=None, lesson=None):
    """Return an error string or None. Accepts ints only, no bools."""
    for v in (module, week, lesson):
        if v is not None and (not isinstance(v, int) or isinstance(v, bool)):
            return "ids must be integers"
    if course not in COURSES:
        return "unknown course"
    if module_def(course, module) is None:
        return "unknown module"
    if week is not None and week not in WEEK_STAGES:
        return "unknown week"
    if lesson is not None:
        if not has_content(course, module):
            return "module has no lessons"
        if lesson < 1 or lesson > week_lessons(course, module, week):
            return "unknown lesson"
    return None


def grade_quiz(course, module, week, answers):
    """Grade answers against the server-side key. Returns a result dict."""
    wk = CONTENT.get(course, {}).get(module, {}).get(week)
    if not wk:
        raise ValueError("no quiz for this week")
    qs = wk["quiz"]
    if not isinstance(answers, list) or len(answers) != len(qs):
        raise ValueError(f"expected {len(qs)} answers")
    details = []
    correct = 0
    for q, a in zip(qs, answers):
        if not (isinstance(a, int) and not isinstance(a, bool) and 0 <= a < len(q["options"])):
            raise ValueError("each answer must be an option index")
        ok = a == q["answer"]
        correct += 1 if ok else 0
        details.append({"correct": ok, "answer": q["answer"], "explain": q["explain"]})
    total = len(qs)
    percent = round(100 * correct / total)
    return {
        "correct": correct,
        "total": total,
        "percent": percent,
        "passed": percent >= PASS_PERCENT,
        "details": details,
    }


def public_content(course, module):
    """Module content for the browser. Quiz answers are removed."""
    m = module_def(course, module)
    out = {"course": course, "module": module, "title": m["title"], "objective": m["objective"], "weeks": []}
    for w in range(1, 5):
        wk = CONTENT.get(course, {}).get(module, {}).get(w)
        entry = {"week": w, "stage": WEEK_STAGES[w], "lessons": [], "quiz": []}
        if wk:
            entry["lessons"] = [dict(l, lesson=i + 1) for i, l in enumerate(wk["lessons"])]
            entry["quiz"] = [{"q": q["q"], "options": q["options"]} for q in wk["quiz"]]
        out["weeks"].append(entry)
    return out
