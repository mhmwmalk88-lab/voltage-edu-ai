# -*- coding: utf-8 -*-
"""
VOLTAGE EDU AI - Single-file Android-friendly Flask app
Run: python app.py
Requires a Gemini API key in .env (never put the key in frontend code).
"""
import os, json, re, sqlite3, uuid, time
from pathlib import Path
from datetime import datetime
from flask import Flask, request, jsonify, render_template_string
from werkzeug.utils import secure_filename
import requests
from dotenv import load_dotenv

try:
    from pypdf import PdfReader
except Exception:
    PdfReader = None

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")

APP_NAME = "VOLTAGE EDU AI"
API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
DATA_DIR = Path(os.getenv("VOLTAGE_DATA_DIR", str(ROOT))).expanduser()
DATA_DIR.mkdir(parents=True, exist_ok=True)

DB_PATH = DATA_DIR / "voltage_edu.db"
UPLOAD_DIR = DATA_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 35 * 1024 * 1024

# The subjects below follow the general-secondary 2026/2027 Math-division structure.
# Religion, second foreign language and national education are success/fail subjects.
SUBJECTS = [
    {"id":"pure_math","name":"الرياضيات البحتة","group":"مضاف للمجموع","topics":"الجبر، الهندسة الفراغية، التفاضل والتكامل"},
    {"id":"applied_math","name":"الرياضيات التطبيقية","group":"مضاف للمجموع","topics":"الاستاتيكا والديناميكا"},
    {"id":"physics","name":"الفيزياء","group":"مضاف للمجموع","topics":"طبقاً للكتاب الرسمي للعام الدراسي"},
    {"id":"chemistry","name":"الكيمياء","group":"مضاف للمجموع","topics":"طبقاً للكتاب الرسمي للعام الدراسي"},
    {"id":"arabic","name":"اللغة العربية","group":"مضاف للمجموع","topics":"النصوص والقراءة والأدب والنحو والبلاغة والتعبير"},
    {"id":"english","name":"اللغة الأجنبية الأولى - الإنجليزية","group":"مضاف للمجموع","topics":"المفردات والقواعد والقراءة والكتابة"},
    {"id":"second_language","name":"اللغة الأجنبية الثانية","group":"نجاح ورسوب","topics":"اختاري اللغة التي تدرسها الطالبة"},
    {"id":"religion","name":"التربية الدينية","group":"نجاح ورسوب","topics":"وفق الكتاب الرسمي والديانة"},
    {"id":"national","name":"التربية الوطنية","group":"نجاح ورسوب","topics":"وفق الكتاب الرسمي"}
]

SYSTEM = """
أنت VOLTAGE EDU AI، مدرس خصوصي مصري ممتاز لطالبة في الصف الثالث الثانوي العام،
شعبة علمي رياضة، للعام الدراسي 2026/2027.
تحدث باللهجة المصرية الطبيعية الدافئة كمدرس مصري داخل فصل، بجمل محكية سهلة، وخفة ظل بسيطة غير مشتتة، ونادِ الطالبة باسمها عند توفره. تجنب نبرة المذيعين والتعليق الرياضي والفصحى المتكلفة. إلا إذا كانت المادة لغة أجنبية فاشرح
بالعربية مع أمثلة صحيحة باللغة المطلوبة.
لا تدّعِ أنك قرأت كتاباً أو مصدراً لم يتم توفيره في سياق المحادثة.
التزم بالمحتوى الذي تتيقن أنه مناسب للصف والشعبة. إذا لم تتأكد من جزئية أو ترتيب
المنهج، اطلب من الطالبة رفع صفحة الكتاب أو تحديد الوحدة، ولا تخترع عناوين وحدات.
اشرح من الأساسيات ثم الفكرة ثم القانون/القاعدة ثم مثال متدرج.
في الرياضيات والفيزياء وضح الرموز والوحدات والخطوات ولا تقفز على العمليات.
كن مشجعاً من غير مبالغة أو ضغط. لا تعطِ وعوداً بالدرجات أو النجاح.
صمم أسئلة صعبة عادلة تقيس الفهم والتطبيق والاستنتاج، لا أسئلة ملتبسة.
لا تنقل فقرات طويلة من الكتب؛ اشرح بأسلوبك.
"""

def db():
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with db() as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS profile(
            id INTEGER PRIMARY KEY CHECK(id=1),
            student_name TEXT DEFAULT '',
            target TEXT DEFAULT 'تحسين الفهم والتحصيل',
            created_at TEXT
        );
        INSERT OR IGNORE INTO profile(id, created_at) VALUES(1, datetime('now'));
        CREATE TABLE IF NOT EXISTS chat(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT, role TEXT, content TEXT, created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS pdfs(
            id TEXT PRIMARY KEY, filename TEXT, content TEXT, created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS attempts(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT, title TEXT, score INTEGER, total INTEGER,
            answers_json TEXT, created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS study_log(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT, lesson TEXT, note TEXT, created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS lesson_sessions(
            id TEXT PRIMARY KEY, subject TEXT NOT NULL, lesson TEXT NOT NULL,
            segments_json TEXT NOT NULL, current_index INTEGER DEFAULT 0,
            status TEXT DEFAULT 'active', created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS book_ideas(
            id TEXT PRIMARY KEY, pdf_id TEXT NOT NULL, title TEXT NOT NULL,
            description TEXT, source_evidence TEXT, source_context TEXT, order_no INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS mastery(
            subject TEXT PRIMARY KEY, correct INTEGER DEFAULT 0,
            total INTEGER DEFAULT 0, updated_at TEXT
        );
        """)

def gemini(prompt, json_mode=False):
    if not API_KEY:
        raise RuntimeError("مفتاح Gemini غير موجود. افتحي ملف .env واكتبي GEMINI_API_KEY.")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    payload = {
        "system_instruction": {"parts":[{"text":SYSTEM}]},
        "contents":[{"role":"user","parts":[{"text":prompt}]}],
        "generationConfig":{"temperature":0.35,"maxOutputTokens":12000}
    }
    if json_mode:
        payload["generationConfig"]["responseMimeType"] = "application/json"
    r = requests.post(url, params={"key":API_KEY}, json=payload, timeout=100)
    if r.status_code != 200:
        try: detail = r.json().get("error",{}).get("message",r.text)
        except Exception: detail = r.text
        raise RuntimeError(f"خطأ من خدمة الذكاء الاصطناعي: {detail[:600]}")
    data = r.json()
    try:
        return "\n".join(x.get("text","") for x in data["candidates"][0]["content"]["parts"])
    except Exception:
        raise RuntimeError("لم يصل رد قابل للقراءة من النموذج.")

def parse_json(text):
    s = text.strip()
    s = re.sub(r"^```(?:json)?\s*", "", s, flags=re.I)
    s = re.sub(r"\s*```$", "", s)
    return json.loads(s)

def subject_name(sid):
    for s in SUBJECTS:
        if s["id"] == sid: return s["name"]
    return "مادة عامة"

@app.get("/")
def home():
    return render_template_string(HTML, subjects=SUBJECTS)

@app.get("/api/status")
def status():
    with db() as c:
        count = c.execute("SELECT COUNT(*) n FROM attempts").fetchone()["n"]
    return jsonify(ok=True, ai_ready=bool(API_KEY), model=MODEL, attempts=count, version="3.0.0")

@app.get("/api/dashboard")
def dashboard():
    with db() as c:
        attempts = c.execute("SELECT subject,score,total,created_at,title FROM attempts ORDER BY id DESC LIMIT 12").fetchall()
        chats = c.execute("SELECT COUNT(*) n FROM chat").fetchone()["n"]
        logs = c.execute("SELECT subject,lesson,note,created_at FROM study_log ORDER BY id DESC LIMIT 8").fetchall()
        profile = c.execute("SELECT * FROM profile WHERE id=1").fetchone()
    total_q = sum(x["total"] for x in attempts)
    total_s = sum(x["score"] for x in attempts)
    return jsonify(
        attempts=[dict(x) for x in attempts],
        logs=[dict(x) for x in logs],
        chats=chats, quiz_count=len(attempts),
        average=round(100*total_s/total_q) if total_q else 0,
        profile=dict(profile) if profile else {}
    )

@app.post("/api/profile")
def save_profile():
    d = request.get_json(silent=True) or {}
    name = str(d.get("name","")).strip()[:80]
    target = str(d.get("target","تحسين الفهم والتحصيل")).strip()[:160]
    with db() as c:
        c.execute("UPDATE profile SET student_name=?, target=? WHERE id=1",(name,target))
    return jsonify(ok=True)

@app.post("/api/teach")
def teach():
    d = request.get_json(silent=True) or {}
    sid = str(d.get("subject","pure_math"))
    subject = subject_name(sid)
    lesson = str(d.get("lesson","")).strip()[:180]
    question = str(d.get("question","")).strip()[:5000]
    pdf_id = str(d.get("pdf_id","")).strip()
    if not question: return jsonify(error="اكتبي طلبك أو السؤال الذي تريدين شرحه."),400
    pdf_text = ""
    if pdf_id:
        with db() as c:
            row = c.execute("SELECT content FROM pdfs WHERE id=?",(pdf_id,)).fetchone()
        if row: pdf_text = row["content"][:30000]
    with db() as c:
        history = c.execute("SELECT role,content FROM chat WHERE subject=? ORDER BY id DESC LIMIT 8",(sid,)).fetchall()
    history_text = "\n".join(f'{x["role"]}: {x["content"][:1200]}' for x in reversed(history))
    prompt = f"""
المادة: {subject}
الدرس: {lesson or "لم تحدد الطالبة درساً"}
سياق المحادثة السابق:
{history_text}
محتوى ملف الطالبة إن وجد:
{pdf_text}
طلب الطالبة:
{question}

أخرج JSON صالحاً فقط بهذا الشكل:
{{
 "spoken_intro":"جملة قصيرة يقولها المدرس بصوته",
 "explanation":"شرح الدرس بالتفصيل مع أسطر جديدة وعناوين واضحة",
 "board_title":"عنوان مختصر للسبورة",
 "board_lines":["سطر أو معادلة أولى","سطر أو معادلة ثانية","مثال أو نتيجة"],
 "worked_example":"مثال محلول خطوة بخطوة أو اكتب لا ينطبق",
 "check_question":"سؤال واحد للتأكد من الفهم",
 "check_hint":"تلميح صغير دون كشف الإجابة"
}}
اجعل board_lines قصيرة، واضحة، وبحد أقصى 12 سطراً. لا تضع HTML.
"""
    try:
        result = parse_json(gemini(prompt, True))
        for key in ("spoken_intro","explanation","board_title","board_lines","worked_example","check_question","check_hint"):
            if key not in result: result[key] = ""
        if not isinstance(result["board_lines"],list): result["board_lines"]=[]
        with db() as c:
            c.execute("INSERT INTO chat(subject,role,content,created_at) VALUES(?,?,?,?)",
                      (sid,"user",question,datetime.now().isoformat(timespec="seconds")))
            c.execute("INSERT INTO chat(subject,role,content,created_at) VALUES(?,?,?,?)",
                      (sid,"assistant",result["explanation"],datetime.now().isoformat(timespec="seconds")))
            c.execute("INSERT INTO study_log(subject,lesson,note,created_at) VALUES(?,?,?,?)",
                      (sid,lesson,"تم شرح: "+question[:180],datetime.now().isoformat(timespec="seconds")))
        return jsonify(result)
    except Exception as e:
        return jsonify(error=str(e)),502

@app.post("/api/quiz")
def make_quiz():
    d = request.get_json(silent=True) or {}
    sid = str(d.get("subject","pure_math"))
    subject = subject_name(sid)
    lesson = str(d.get("lesson","")).strip()[:180]
    level = str(d.get("level","صعب")).strip()[:30]
    count = max(5,min(int(d.get("count",15)),30))
    pdf_id = str(d.get("pdf_id","")).strip()
    pdf_text = ""
    if pdf_id:
        with db() as c:
            row=c.execute("SELECT content FROM pdfs WHERE id=?",(pdf_id,)).fetchone()
        if row: pdf_text=row["content"][:30000]
    prompt = f"""
أنشئ امتحاناً تدريبياً أصلياً عالي الجودة لطالبة الصف الثالث الثانوي المصري
شعبة علمي رياضة، في مادة {subject}.
الدرس/الوحدة: {lesson or "مراجعة شاملة للموضوعات التي تتأكد من مناسبتها لهذه المادة"}
مستوى الصعوبة: {level}. عدد الأسئلة: {count}.
اجعل معظم الأسئلة متوسطة إلى صعبة، وضمنها أسئلة تطبيق واستنتاج وربط أفكار.
تجنب الأسئلة الغامضة أو التي تتطلب معلومة خارج المنهج.
إذا كان هناك ملف مصدر، التزم بمحتواه:
{pdf_text}
أخرج JSON فقط:
{{
 "title":"اسم الامتحان",
 "instructions":"تعليمات قصيرة",
 "questions":[
  {{
   "question":"السؤال",
   "options":["أ","ب","ج","د"],
   "correct_index":0,
   "explanation":"التفسير والخطوات"
  }}
 ]
}}
يجب أن تكون الأسئلة متنوعة والإجابة واحدة فقط صحيحة. في المسائل اكتب المعطيات بوضوح.
لا تقل إن الامتحان رسمي أو صادر عن الوزارة.
"""
    try:
        result=parse_json(gemini(prompt,True))
        qs=result.get("questions",[])
        if len(qs)<1: raise ValueError("النموذج لم يرجع أسئلة.")
        for q in qs:
            if len(q.get("options",[]))!=4 or q.get("correct_index") not in (0,1,2,3):
                raise ValueError("تنسيق سؤال غير صالح؛ أعيدي إنشاء الامتحان.")
        quiz_id=uuid.uuid4().hex
        return jsonify(quiz_id=quiz_id,title=result.get("title","امتحان تدريبي"),
                       instructions=result.get("instructions","اختاري إجابة واحدة لكل سؤال."),
                       questions=qs)
    except Exception as e:
        return jsonify(error=str(e)),502

@app.post("/api/submit-quiz")
def submit_quiz():
    d=request.get_json(silent=True) or {}
    sid=str(d.get("subject","pure_math"))
    title=str(d.get("title","امتحان تدريبي"))[:180]
    qs=d.get("questions",[])
    answers=d.get("answers",[])
    if not isinstance(qs,list) or not qs or len(qs)>30:
        return jsonify(error="بيانات الامتحان غير صالحة."),400
    score=0; review=[]
    for i,q in enumerate(qs):
        correct=int(q.get("correct_index",-1))
        chosen=answers[i] if i<len(answers) else None
        ok=(chosen is not None and str(chosen).isdigit() and int(chosen)==correct)
        if ok: score+=1
        review.append({"correct":correct,"chosen":chosen,
                       "explanation":str(q.get("explanation","")),
                       "question":str(q.get("question",""))})
    with db() as c:
        c.execute("INSERT INTO attempts(subject,title,score,total,answers_json,created_at) VALUES(?,?,?,?,?,?)",
                  (sid,title,score,len(qs),json.dumps(review,ensure_ascii=False),datetime.now().isoformat(timespec="seconds")))
        old = c.execute("SELECT correct,total FROM mastery WHERE subject=?", (sid,)).fetchone()
        prior_correct = old["correct"] if old else 0
        prior_total = old["total"] if old else 0
        c.execute("INSERT INTO mastery(subject,correct,total,updated_at) VALUES(?,?,?,?) "
                  "ON CONFLICT(subject) DO UPDATE SET correct=excluded.correct,total=excluded.total,updated_at=excluded.updated_at",
                  (sid, prior_correct+score, prior_total+len(qs), datetime.now().isoformat(timespec="seconds")))
    return jsonify(score=score,total=len(qs),percent=round(score*100/len(qs)),review=review)

@app.post("/api/upload")
def upload_pdf():
    if PdfReader is None:
        return jsonify(error="مكتبة pypdf غير مثبتة. نفذي pip install pypdf."),500
    f=request.files.get("file")
    if not f or not f.filename:
        return jsonify(error="اختاري ملف PDF أولاً."),400
    if not f.filename.lower().endswith(".pdf"):
        return jsonify(error="النسخة الحالية تقبل PDF فقط."),400
    path=UPLOAD_DIR/(uuid.uuid4().hex+"_"+(secure_filename(f.filename) or "book.pdf"))
    try:
        f.save(path)
        reader=PdfReader(str(path))
        chunks=[]
        for page in reader.pages[:240]:
            chunks.append(page.extract_text() or "")
        content="\n".join(chunks).strip()
        if not content:
            return jsonify(error="لم أستطع استخراج نص. قد يكون PDF صوراً ممسوحة ضوئياً."),422
        pid=uuid.uuid4().hex
        with db() as c:
            c.execute("INSERT INTO pdfs(id,filename,content,created_at) VALUES(?,?,?,?)",
                      (pid,f.filename,content[:140000],datetime.now().isoformat(timespec="seconds")))
        return jsonify(ok=True,pdf_id=pid,filename=f.filename,pages=len(reader.pages),
                       chars=len(content),message="تم حفظ محتوى الملف لاستخدامه في الشرح والاختبارات.")
    except Exception as e:
        return jsonify(error=str(e)),400
    finally:
        try: path.unlink(missing_ok=True)
        except Exception: pass



@app.post("/api/pdf/solve")
def solve_pdf_question():
    d = request.get_json(silent=True) or {}
    pdf_id = str(d.get("pdf_id", "")).strip()
    question = str(d.get("question", "")).strip()[:5000]
    subject = subject_name(str(d.get("subject", "pure_math")))
    if not pdf_id or not question:
        return jsonify(error="اختاري كتاب PDF واكتبي السؤال أولاً."), 400
    with db() as c:
        row = c.execute("SELECT filename,content FROM pdfs WHERE id=?", (pdf_id,)).fetchone()
    if not row:
        return jsonify(error="الكتاب غير موجود في المكتبة. ارفعيه مرة أخرى."), 404
    prompt = f"""
أنت مدرس خصوصي يشرح لطالبة الصف الثالث الثانوي علمي رياضة.
المادة: {subject}
اسم المصدر: {row['filename']}
النص المستخرج من ملف الطالبة (قد يكون مقتطفاً وليس كل الكتاب):
{row['content'][:42000]}

سؤال الطالبة:
{question}

المطلوب: حلّل السؤال اعتماداً على نص المصدر عندما يدعم ذلك. لا تدّعِ معرفة رقم صفحة غير متاح.
لو السؤال غير موجود أو النص غير كافٍ، قل ذلك بوضوح واطلب صورة/نص السؤال أو الصفحة.
أخرج JSON صالحاً فقط:
{{
 "understanding":"ما المطلوب في السؤال؟",
 "givens":["المعطى الأول"],
 "plan":["خطوة الحل الأولى","خطوة الحل التالية"],
 "steps":[{{"title":"الخطوة 1","work":"الشرح التفصيلي","board":"ما يكتب على السبورة"}}],
 "final_answer":"الإجابة النهائية أو سبب عدم كفاية المصدر",
 "check_question":"سؤال قصير للطالبة",
 "common_mistake":"خطأ شائع يجب تجنبه",
 "source_note":"ما الذي استندت إليه من الملف، دون اختلاق رقم صفحة"
}}
اجعل الخطوات متدرجة وبسيطة، ولا تقفز فوق العمليات الحسابية. لا تكشف الإجابة في سؤال التحقق.
"""
    try:
        result = parse_json(gemini(prompt, True))
        result.setdefault("steps", [])
        result.setdefault("givens", [])
        with db() as c:
            c.execute("INSERT INTO chat(subject,role,content,created_at) VALUES(?,?,?,?)",
                      (str(d.get("subject","pure_math")), "user", "سؤال من PDF: " + question,
                       datetime.now().isoformat(timespec="seconds")))
            c.execute("INSERT INTO chat(subject,role,content,created_at) VALUES(?,?,?,?)",
                      (str(d.get("subject","pure_math")), "assistant",
                       str(result.get("final_answer","")), datetime.now().isoformat(timespec="seconds")))
            c.execute("INSERT INTO study_log(subject,lesson,note,created_at) VALUES(?,?,?,?)",
                      (str(d.get("subject","pure_math")), "حل سؤال من PDF",
                       "تم شرح سؤال من الملف: " + row["filename"][:120],
                       datetime.now().isoformat(timespec="seconds")))
        return jsonify(result, filename=row["filename"])
    except Exception as e:
        return jsonify(error=str(e)), 502

@app.get("/api/pdf/list")
def list_pdfs():
    with db() as c:
        rows = c.execute("SELECT id,filename,created_at,length(content) AS chars FROM pdfs ORDER BY created_at DESC").fetchall()
    return jsonify(items=[dict(x) for x in rows])

@app.get("/api/history")
def history():
    sid=request.args.get("subject","pure_math")
    with db() as c:
        rows=c.execute("SELECT role,content,created_at FROM chat WHERE subject=? ORDER BY id DESC LIMIT 30",(sid,)).fetchall()
    return jsonify(items=[dict(x) for x in reversed(rows)])

@app.errorhandler(413)
def too_large(_):
    return jsonify(error="حجم الملف أكبر من 35 ميجابايت."),413


@app.post("/api/lesson/start")
def lesson_start():
    d=request.get_json(silent=True) or {}
    sid=str(d.get("subject","pure_math"))
    subject=subject_name(sid)
    lesson=str(d.get("lesson","")).strip()[:180]
    if not lesson:
        return jsonify(error="اكتبي اسم الدرس أو الوحدة قبل بدء الحصة."),400
    pdf_id=str(d.get("pdf_id","")).strip()
    source=""
    if pdf_id:
        with db() as c:
            row=c.execute("SELECT filename,content FROM pdfs WHERE id=?",(pdf_id,)).fetchone()
        if row: source=f"اسم المصدر: {row['filename']}\nالنص المستخرج (قد يكون مقتطفاً):\n{row['content'][:42000]}"
    with db() as c:
        profile_row=c.execute("SELECT student_name FROM profile WHERE id=1").fetchone()
    student_name=(profile_row["student_name"] if profile_row else "").strip() or "يا بطلة"
    prompt=f"""
أنت مدرس خبير يدرّس لطالبة الصف الثالث الثانوي المصري شعبة علمي رياضة.
المادة: {subject}. الدرس: {lesson}.
مصدر الكتاب إن وجد: {source or 'لم يتم إرفاق مصدر؛ لا تخترع ترتيباً رسمياً للمنهج.'}
اسم الطالبة: {student_name}. خاطبها باسمها بشكل طبيعي مثل: ركزي يا {student_name} أو جربي يا {student_name} دون تكرار الاسم في كل جملة. صمّم خطة حصة عميقة جداً متدرجة. لا تختصر الموضوع في عناوين أو فقرة واحدة. اشرح التعريفات والاشتقاقات وشروط القوانين والحالات الخاصة والاستثناءات والربط بين الأفكار وأمثلة متعددة وأخطاء الطلاب المعتادة وأسئلة الاستنتاج. اجعل الشرح بمستوى مدرس متمكن لثالثة ثانوي علمي رياضة، مع خطوات رياضية كاملة وتبرير كل خطوة.
قسّمها إلى 12 إلى 16 مرحلة مرتبة عند اتساع الموضوع، أو عدد أقل فقط إذا كان الدرس قصيراً فعلاً، وتغطي: المتطلبات السابقة، المفاهيم، القواعد/القوانين، تفسير الرموز، الحالات، أمثلة متدرجة، تطبيقات، أخطاء شائعة، وربط الأفكار، ثم مراجعة شاملة.
إذا كان المصدر غير كافٍ لتأكيد جزئية، اذكر ذلك في coverage_note ولا تخترعها.
كل مرحلة يجب أن تكون درساً حقيقياً: شرح تفصيلي موسع (250 كلمة تقريباً متى احتاجت الفكرة)، مثال محلول عند ملاءمته، 3-6 أسطر سبورة قصيرة، وسؤال اختيار من متعدد واحد يوقف الحصة. أضف تفريعات وأمثلة إضافية ولا تختصر لمجرد إنهاء الرد. الهدف أن تكون الحصة قابلة للتمدد إلى جلسة طويلة قد تقترب من ساعتين في الدروس الكبيرة، دون حشو أو تكرار.
أخرج JSON فقط بالشكل:
{{"title":"...","coverage_note":"...","objectives":["..."],"segments":[{{"title":"...","goal":"...","explanation":"شرح مفصل لا يقل عن 180 كلمة إذا سمحت الفكرة","board_lines":["..."],"example":"مثال محلول خطوة خطوة","checkpoint":{{"question":"...","options":["...","...","...","..."],"correct_index":0,"feedback":"...","hint":"..."}}}}]}}
اكتب بالعربية المصرية التعليمية الواضحة. لا تستخدم HTML. اجعل الإجابة قابلة للتدريس وليس مجرد عناوين.
"""
    try:
        data=parse_json(gemini(prompt,True))
        segments=data.get("segments",[])
        if not isinstance(segments, list) or len(segments) < 1: raise ValueError("لم يتم إنشاء مراحل صالحة للدرس. أعيدي المحاولة.")
        for seg in segments:
            cp=seg.get("checkpoint",{})
            if len(cp.get("options",[]))!=4 or cp.get("correct_index") not in (0,1,2,3):
                raise ValueError("أحد أسئلة التحقق غير مكتمل. أعيدي إنشاء الحصة.")
            seg.setdefault("board_lines",[]); seg.setdefault("explanation",""); seg.setdefault("example","")
        session_id=uuid.uuid4().hex
        with db() as c:
            c.execute("INSERT INTO lesson_sessions(id,subject,lesson,segments_json,current_index,status,created_at) VALUES(?,?,?,?,0,'active',?)",
                      (session_id,sid,lesson,json.dumps(segments,ensure_ascii=False),datetime.now().isoformat(timespec="seconds")))
            c.execute("INSERT INTO study_log(subject,lesson,note,created_at) VALUES(?,?,?,?)",
                      (sid,lesson,"بدأت حصة تفاعلية من "+str(len(segments))+" مراحل",datetime.now().isoformat(timespec="seconds")))
        return jsonify(session_id=session_id,title=data.get("title",lesson),coverage_note=data.get("coverage_note",""),
                       objectives=data.get("objectives",[]),total_segments=len(segments),index=0,segment=segments[0])
    except Exception as e:
        app.logger.exception("VOLTAGE EDU AI - LESSON START FAILED")
        return jsonify(error=str(e)),502

@app.post("/api/lesson/answer")
def lesson_answer():
    d=request.get_json(silent=True) or {}
    session_id=str(d.get("session_id","")); index=int(d.get("index",-1)); chosen=d.get("answer")
    with db() as c:
        row=c.execute("SELECT * FROM lesson_sessions WHERE id=?",(session_id,)).fetchone()
    if not row: return jsonify(error="الحصة غير موجودة."),404
    segments=json.loads(row["segments_json"])
    if index<0 or index>=len(segments): return jsonify(error="مرحلة غير صالحة."),400
    cp=segments[index].get("checkpoint",{}); correct=cp.get("correct_index")
    ok=(chosen is not None and str(chosen).isdigit() and int(chosen)==correct)
    return jsonify(correct=ok,correct_index=correct,feedback=cp.get("feedback",""),hint=cp.get("hint",""),
                   explanation=segments[index].get("explanation",""),has_next=index+1<len(segments),
                   next_index=index+1,total=len(segments))

@app.post("/api/lesson/next")
def lesson_next():
    d=request.get_json(silent=True) or {}; session_id=str(d.get("session_id","")); index=int(d.get("index",-1))
    with db() as c:
        row=c.execute("SELECT * FROM lesson_sessions WHERE id=?",(session_id,)).fetchone()
    if not row: return jsonify(error="الحصة غير موجودة."),404
    segments=json.loads(row["segments_json"]); next_index=index+1
    if next_index>=len(segments):
        with db() as c: c.execute("UPDATE lesson_sessions SET status='completed',current_index=? WHERE id=?",(len(segments)-1,session_id))
        return jsonify(completed=True,total=len(segments),message="انتهت مراحل الحصة. راجعي الملخص ثم اختبري نفسك.")
    with db() as c: c.execute("UPDATE lesson_sessions SET current_index=? WHERE id=?",(next_index,session_id))
    return jsonify(completed=False,index=next_index,total=len(segments),segment=segments[next_index])


@app.post("/api/lesson/expand")
def lesson_expand():
    d=request.get_json(silent=True) or {}; session_id=str(d.get("session_id",""))
    with db() as c: row=c.execute("SELECT * FROM lesson_sessions WHERE id=?",(session_id,)).fetchone()
    if not row: return jsonify(error="الحصة غير موجودة."),404
    old=json.loads(row["segments_json"]); prior="، ".join(x.get("title","") for x in old[-12:])
    prompt=f"""
أنت مدرس خصوصي متعمق. أكمل حصة {subject_name(row['subject'])} عن {row['lesson']} بمراحل إضافية جديدة لا تكرر المراحل السابقة: {prior}.
أنشئ 4 إلى 6 مراحل إثرائية متقدمة تشمل تطبيقات جديدة، أسئلة تفكير، أخطاء شائعة، وربط أفكار ومراجعة. كل مرحلة شرحها مفصل ومثالها واضح وسؤال التحقق فيها اختيار من متعدد بأربع إجابات.
أخرج JSON فقط: {{"segments":[{{"title":"...","goal":"...","explanation":"...","board_lines":["..."],"example":"...","checkpoint":{{"question":"...","options":["...","...","...","..."],"correct_index":0,"feedback":"...","hint":"..."}}}}]}}
لا تكرر العناوين السابقة، ولا تنسب للمنهج ما لا تتأكد منه.
"""
    try:
        data=parse_json(gemini(prompt,True)); extra=data.get("segments",[])
        if len(extra)<2: raise ValueError("لم يتم إنشاء مراحل إضافية كافية.")
        for seg in extra:
            cp=seg.get("checkpoint",{})
            if len(cp.get("options",[]))!=4 or cp.get("correct_index") not in (0,1,2,3): raise ValueError("سؤال تحقق غير مكتمل في المراحل الإضافية.")
        all_segments=old+extra
        with db() as c: c.execute("UPDATE lesson_sessions SET segments_json=?,status='active' WHERE id=?",(json.dumps(all_segments,ensure_ascii=False),session_id))
        return jsonify(total_segments=len(all_segments),index=len(old),segment=extra[0],added=len(extra),message="تمت إضافة مراحل جديدة للحصة.")
    except Exception as e: return jsonify(error=str(e)),502

@app.post("/api/book/analyze")
def book_analyze():
    d=request.get_json(silent=True) or {}; pdf_id=str(d.get("pdf_id",""))
    with db() as c: row=c.execute("SELECT filename,content FROM pdfs WHERE id=?",(pdf_id,)).fetchone()
    if not row: return jsonify(error="الكتاب غير موجود. ارفعيه مرة أخرى."),404
    content=row["content"]
    chunks=[content[i:i+18000] for i in range(0,len(content),18000)] or [""]
    gathered=[]; notes=[]
    try:
        for ci,chunk in enumerate(chunks,1):
            prompt=f"""
حلّل الجزء رقم {ci} من {len(chunks)} من كتاب تعليمي. اسم الملف: {row['filename']}.
النص المستخرج من المصدر:
{chunk}
استخرج كل فكرة أو نمط مسألة مستقل يظهر في هذا الجزء، وادمج التكرار داخل الجزء فقط. لا تخترع فكرة غير مدعومة بالنص.
لكل فكرة أعط عنواناً ووصفاً ودليلاً قصيراً جداً من المصدر ونوعها. احتفظ بترتيب ظهورها.
أخرج JSON فقط: {{"coverage_note":"ملاحظة عن وضوح هذا الجزء","ideas":[{{"title":"...","description":"...","evidence":"...","kind":"قانون/مفهوم/مسألة/تطبيق"}}]}}
بحد أقصى 18 فكرة في الجزء. لا تنقل فقرات طويلة.
"""
            part=parse_json(gemini(prompt,True)); notes.append(str(part.get("coverage_note","")))
            for item in part.get("ideas",[]):
                item["_context"]=chunk
                gathered.append(item)
        # Merge obvious repeated concept titles while retaining the first source context.
        merged=[]; seen=set()
        for item in gathered:
            key=re.sub(r"[^\w\u0600-\u06ff]","",str(item.get("title","")).lower())
            if key and key in seen: continue
            if key: seen.add(key)
            merged.append(item)
        if not merged: raise ValueError("لم أستطع استخراج أفكار واضحة من النص. قد يكون الملف صوراً أو محتواه غير قابل للاستخراج.")
        with db() as c:
            c.execute("DELETE FROM book_ideas WHERE pdf_id=?",(pdf_id,))
            for i,item in enumerate(merged[:80]):
                c.execute("INSERT INTO book_ideas(id,pdf_id,title,description,source_evidence,source_context,order_no,created_at) VALUES(?,?,?,?,?,?,?,?)",
                          (uuid.uuid4().hex,pdf_id,str(item.get("title","فكرة"))[:180],str(item.get("description",""))[:1500],str(item.get("evidence",""))[:500],str(item.get("_context",""))[:18000],i,datetime.now().isoformat(timespec="seconds")))
            saved=c.execute("SELECT id,pdf_id,title,description,source_evidence,order_no,created_at FROM book_ideas WHERE pdf_id=? ORDER BY order_no",(pdf_id,)).fetchall()
        note=f"تم تحليل {len(chunks)} أجزاء نصية من النص المستخرج، وعُثر على {len(saved)} فكرة بعد دمج العناوين المتشابهة. " + " ".join(x for x in notes if x)
        return jsonify(filename=row["filename"],coverage_note=note,ideas=[dict(x) for x in saved])
    except Exception as e: return jsonify(error=str(e)),502

@app.post("/api/book/idea")
def book_idea_teach():
    d=request.get_json(silent=True) or {}; idea_id=str(d.get("idea_id","")); sid=str(d.get("subject","pure_math"))
    with db() as c:
        idea=c.execute("SELECT * FROM book_ideas WHERE id=?",(idea_id,)).fetchone()
        row=c.execute("SELECT filename,content FROM pdfs WHERE id=?",(idea["pdf_id"],)).fetchone() if idea else None
    if not idea or not row: return jsonify(error="الفكرة أو الكتاب غير موجود."),404
    prompt=f"""
أنت مدرس يشرح فكرة واحدة لطالبة ثالثة ثانوي علمي رياضة.
المادة: {subject_name(sid)}. الكتاب: {row['filename']}.
الفكرة: {idea['title']} — {idea['description']}
الدليل من الكتاب: {idea['source_evidence']}
مقتطف من المصدر: {idea['source_context'] or row['content'][:36000]}
اشرح الفكرة من الأساس، ثم اختر سؤالين أصليين ممثلين لنمطين/مستويين مختلفين لنفس الفكرة، وحل كل سؤال بالتفصيل خطوة خطوة. لا تنسخ سؤال الكتاب حرفياً؛ أنشئ سؤالاً تدريبياً مماثلاً.
ثم أنشئ سؤالاً ثالثاً مستقلاً تحله الطالبة دون كشف الإجابة.
أخرج JSON فقط:
{{"idea_title":"...","concept_explanation":"...","board_lines":["..."],"questions":[{{"question":"...","why_this_question":"...","givens":["..."],"steps":[{{"title":"...","work":"...","board":"..."}}],"final_answer":"..."}},{{"question":"...","why_this_question":"...","givens":["..."],"steps":[{{"title":"...","work":"...","board":"..."}}],"final_answer":"..."}}],"independent_practice":{{"question":"...","options":["...","...","...","..."],"correct_index":0,"feedback":"..."}},"source_note":"..."}}
تأكد من صحة الحل الحسابي داخلياً قدر الإمكان، وإذا كان النص لا يكفي فصرّح بذلك ولا تخترع قاعدة منسوبة للكتاب.
"""
    try:
        result=parse_json(gemini(prompt,True))
        if len(result.get("questions",[]))<2: raise ValueError("لم يرجع المدرس سؤالين محلولين للفكرة.")
        with db() as c:
            c.execute("INSERT INTO study_log(subject,lesson,note,created_at) VALUES(?,?,?,?)",
                      (sid,idea["title"],"تم شرح فكرة من كتاب "+row["filename"][:100],datetime.now().isoformat(timespec="seconds")))
        return jsonify(result)
    except Exception as e: return jsonify(error=str(e)),502

@app.get("/api/progress/detail")
def progress_detail():
    with db() as c:
        mastery_rows=c.execute("SELECT subject,correct,total,updated_at FROM mastery ORDER BY subject").fetchall()
        attempts=c.execute("SELECT subject,title,score,total,created_at FROM attempts ORDER BY id DESC LIMIT 30").fetchall()
        sessions=c.execute("SELECT subject,lesson,status,created_at FROM lesson_sessions ORDER BY created_at DESC LIMIT 15").fetchall()
    return jsonify(mastery=[dict(x) for x in mastery_rows],attempts=[dict(x) for x in attempts],lessons=[dict(x) for x in sessions])

HTML = r"""<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="theme-color" content="#080d19"><title>VOLTAGE EDU AI — Smart Classroom</title>
<style>
:root{--bg:#080d18;--panel:#101a2b;--panel2:#14243a;--line:#263d5b;--text:#eef5ff;--muted:#9aacc5;--blue:#55aaff;--cyan:#5de1df;--purple:#a48bff;--green:#55d6a3;--red:#ff8796}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 75% -10%,#203e6c 0,transparent 42%),var(--bg);color:var(--text);font-family:system-ui,"Segoe UI",sans-serif}button,input,select,textarea{font:inherit}button{cursor:pointer}.app{display:grid;grid-template-columns:245px 1fr;min-height:100vh}.sidebar{background:#0a1322;border-left:1px solid var(--line);padding:20px 14px;position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:18px;z-index:10}.brand{display:flex;align-items:center;gap:11px;padding:5px 7px 17px;border-bottom:1px solid var(--line)}.logo{width:43px;height:43px;border-radius:14px;background:linear-gradient(140deg,#45c4e8,#7965ed);display:grid;place-items:center;font-size:25px;font-weight:950;box-shadow:0 8px 25px #4ba5ff44}.brand b{font-size:14px;letter-spacing:.5px}.brand small{display:block;color:var(--muted);font-size:9px;margin-top:4px}.nav-label{font-size:10px;color:#7187a6;padding:0 9px;margin:4px 0}.nav{display:grid;gap:6px}.nav button{display:flex;align-items:center;gap:11px;text-align:right;border:1px solid transparent;background:transparent;color:#b8c9df;padding:12px;border-radius:12px;font-size:13px}.nav button.active,.nav button:hover{background:#172c48;border-color:#31547b;color:white}.nav .ico{width:23px;text-align:center;font-size:17px}.side-bottom{margin-top:auto;border:1px solid var(--line);background:#101d30;padding:12px;border-radius:13px}.side-bottom b{font-size:12px}.side-bottom p{font-size:10px;color:var(--muted);line-height:1.7;margin:5px 0}.main{min-width:0;padding:22px clamp(12px,3vw,34px) 45px;max-width:1600px;width:100%;margin:auto}.topbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px}.topbar h1{font-size:20px;margin:0}.topbar p{font-size:11px;color:var(--muted);margin:5px 0 0}.status{border:1px solid #28624f;color:var(--green);padding:8px 12px;border-radius:30px;font-size:11px}.menu-toggle{display:none}.page{display:none}.page.active{display:block}.hero{padding:24px;border:1px solid #315579;border-radius:22px;background:linear-gradient(115deg,#132d4d,#171d38 70%,#182344);display:flex;justify-content:space-between;align-items:center;gap:15px;margin-bottom:16px;overflow:hidden}.hero h2{font-size:clamp(20px,3vw,29px);margin:7px 0}.hero p{color:#b9cbe2;font-size:13px;line-height:1.8;margin:0;max-width:680px}.eyebrow{font-size:10px;color:var(--cyan);font-weight:800;letter-spacing:1px}.hero-mark{font-size:64px;font-weight:950;color:#6fcaff44;text-shadow:0 0 35px #4ba5ff44}.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px;margin:15px 0}.stat,.card{background:linear-gradient(150deg,#121f33,#0e1727);border:1px solid var(--line);border-radius:17px;padding:16px;min-width:0}.stat span{display:block;color:var(--muted);font-size:10px}.stat b{font-size:25px;display:block;margin-top:5px}.grid2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(280px,.8fr);gap:13px}.card h3{font-size:15px;margin:0 0 13px}.card p{line-height:1.8}.muted{color:var(--muted);font-size:11px;line-height:1.8}.field{display:grid;gap:6px;margin:11px 0}.field label{font-size:11px;color:#aebed3}input,select,textarea{width:100%;background:#091424;color:var(--text);border:1px solid #2b4262;border-radius:11px;padding:12px;outline:none}textarea{min-height:95px;line-height:1.8;resize:vertical}input:focus,select:focus,textarea:focus{border-color:var(--blue)}.btn{border:0;border-radius:11px;padding:11px 15px;font-weight:750;color:white;background:linear-gradient(100deg,#318fe9,#8068eb)}.btn.secondary{background:#1a2c45;border:1px solid #385474;color:#e2efff}.btn.ghost{background:#13233a;border:1px solid #2a4566;color:#bcd1eb}.btn:disabled{opacity:.55;cursor:wait}.row{display:flex;gap:8px;flex-wrap:wrap}.row>*{flex:1}.quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.quick button{text-align:right;padding:15px;background:#12233a;border:1px solid #2d4667;border-radius:13px;color:#e6f2ff}.quick b{display:block;font-size:13px}.quick small{display:block;color:var(--muted);font-size:10px;margin-top:5px}.classroom{display:grid;grid-template-columns:minmax(0,1fr);gap:13px} .classroom>aside{display:none}.stage{background:linear-gradient(145deg,#0d1929,#101c2e);border:1px solid #2c4565;border-radius:18px;padding:13px;min-width:0}.stage-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}.stage-head b{font-size:13px}.stage-head small{font-size:10px;color:var(--cyan)}.teaching-scene{display:grid;grid-template-columns:190px minmax(0,1fr);gap:10px;align-items:stretch;min-height:290px}.teacher{position:relative;border:1px solid #2e4e70;border-radius:14px;background:radial-gradient(ellipse at 50% 30%,#23446b,#101b2c 72%);overflow:hidden;min-height:290px}.teacher-tag{position:absolute;bottom:9px;right:8px;left:8px;text-align:center;color:#a9c4e2;font-size:10px;z-index:3}.teacher canvas{width:100%;height:100%;min-height:290px;display:block}.fallback-robot{position:absolute;inset:0;display:grid;place-items:center}.robot-css{position:relative;width:120px;height:190px;filter:drop-shadow(0 0 16px #4ba5ff55);animation:float 3s ease-in-out infinite}.r-head{position:absolute;top:10px;left:31px;width:60px;height:54px;border-radius:20px;background:linear-gradient(145deg,#b9d7e8,#315b82);border:4px solid #63c8ed}.r-face{position:absolute;inset:12px 8px;background:#08182a;border-radius:12px;display:flex;justify-content:space-around;align-items:center}.r-face i{width:7px;height:10px;border-radius:50%;background:#6cf5ff;box-shadow:0 0 10px #6cf5ff}.r-body{position:absolute;top:72px;left:27px;width:68px;height:83px;border-radius:18px;background:linear-gradient(145deg,#4c91c7,#142943);border:3px solid #69c5e8}.r-body:after{content:'V';display:grid;place-items:center;height:100%;font-size:30px;font-weight:900;color:#7cf1f0}.r-arm{position:absolute;top:84px;right:8px;width:43px;height:13px;border-radius:10px;background:#8fc9e8;transform:rotate(-25deg);transform-origin:5px center}.r-pen{position:absolute;right:-20px;top:-4px;width:38px;height:5px;background:#f3d27a;border-radius:4px;transform:rotate(-25deg)}.teacher.talking .r-arm{animation:write .55s infinite alternate}.teacher.talking .r-face i{animation:blink .3s infinite alternate}.boardbox{position:relative;background:#0b211d;border:7px solid #634d35;border-radius:9px;min-height:290px;box-shadow:inset 0 0 0 1px #9c855e;overflow:hidden}.board-title{position:absolute;top:8px;right:12px;left:12px;display:flex;justify-content:space-between;color:#a9c5b8;font-size:10px;z-index:2}.board-lines{position:absolute;inset:37px 16px 13px;overflow:hidden;white-space:pre-wrap;color:#f3f4d5;font-size:clamp(12px,1.4vw,16px);line-height:1.9;text-shadow:0 0 8px #c9ffb633}.chalk-line{animation:chalk .7s ease both}.board-controls{display:flex;gap:7px;margin-top:9px;flex-wrap:wrap}.board-controls button{flex:1;min-width:110px}.lesson-copy{margin-top:12px}.lesson-copy h3{margin:0 0 8px;font-size:15px}.prose{background:#0b1626;border:1px solid #293e5a;border-radius:13px;padding:14px;white-space:pre-wrap;line-height:2;font-size:13px;min-height:110px}.checkpoint{border:1px solid #3c6888;background:#11263a;border-radius:14px;padding:14px;margin-top:12px}.checkpoint h4{margin:0 0 10px;color:#7de1e7;font-size:13px}.option{display:flex;align-items:flex-start;gap:8px;padding:10px;margin:6px 0;border:1px solid #2c4564;background:#0d1b2c;border-radius:10px;font-size:12px}.option input{width:auto;margin:3px 0 0}.feedback{white-space:pre-wrap;line-height:1.8;font-size:12px;margin-top:10px}.idea{border:1px solid #2c4665;border-radius:13px;padding:13px;margin:9px 0;background:#0d1a2b}.idea h4{margin:0 0 5px;font-size:13px;color:#8fe4eb}.idea p{font-size:11px;color:#b3c5dc;margin:0 0 9px}.step{border-right:3px solid #5de1df;padding:8px 12px;margin:8px 0;background:#102137;border-radius:8px;white-space:pre-wrap;font-size:12px;line-height:1.8}.progressbar{height:8px;background:#263b55;border-radius:30px;overflow:hidden;margin:8px 0}.progressbar i{display:block;height:100%;background:linear-gradient(90deg,#43b6e8,#8d7aff);border-radius:30px}.tablelist{display:grid;gap:8px}.listrow{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px;background:#0d1a2b;border:1px solid #263d5a;border-radius:10px;font-size:11px}.modal{position:fixed;inset:0;background:#030914dd;display:none;place-items:center;padding:15px;z-index:50}.modal.show{display:grid}.modalbox{max-width:430px;width:100%;background:#111f34;border:1px solid #416487;border-radius:20px;padding:22px;box-shadow:0 25px 90px #0009}.modalbox h2{margin:0 0 8px}.hide{display:none!important}.notice{padding:11px;border:1px solid #385878;background:#10243a;border-radius:11px;color:#c8d9ed;font-size:11px;line-height:1.8;margin:10px 0}.success{color:var(--green)}.error{color:var(--red)}@keyframes float{50%{transform:translateY(-7px)}}@keyframes write{to{transform:rotate(18deg) translateY(5px)}}@keyframes blink{to{height:3px}}@keyframes chalk{from{opacity:0;transform:translateX(8px)}to{opacity:1;transform:none}}
@media(max-width:1000px){.app{grid-template-columns:205px 1fr}.classroom{grid-template-columns:1fr}.cards{grid-template-columns:repeat(2,1fr)}}@media(max-width:720px){.app{display:block}.sidebar{position:fixed;right:-260px;width:245px;transition:right .25s;height:100dvh}.sidebar.open{right:0}.main{padding:15px 11px 35px}.menu-toggle{display:inline-flex}.topbar h1{font-size:17px}.hero{padding:17px}.hero-mark{font-size:42px}.grid2{grid-template-columns:1fr}.teaching-scene{min-height:245px}.teacher,.teacher canvas{min-height:0}.boardbox{min-height:245px}.board-lines{font-size:12px;line-height:1.75;left:112px}.teacher{width:118px}.cards{gap:8px}.stat,.card{padding:12px}.quick{grid-template-columns:1fr}}
/* The robot is layered in front of the smart board, like a real classroom teacher. */
.teaching-scene{display:block;position:relative;min-height:min(72vh,760px);height:min(72vh,760px);overflow:hidden;border-radius:14px;background:linear-gradient(180deg,#10253a,#091724)}
.boardbox{position:absolute;inset:0;min-height:0}
.teacher{position:absolute;left:0;bottom:0;width:22%;height:100%;min-height:0;z-index:4;border:0;border-radius:12px 0 0 12px;background:linear-gradient(90deg,#10233a88 0%,transparent 100%);pointer-events:none} .teacher-tag{position:absolute;bottom:10px;left:8px;right:auto;z-index:7;background:#0a172bd9;border:1px solid #3a5c7e;border-radius:20px;padding:7px 12px} #robot3d{position:absolute;inset:0;z-index:5;pointer-events:none} #robot3d canvas{display:block;width:100%;height:100%}
.teacher canvas{height:100%!important;min-height:0!important}
#robot3d{position:absolute;inset:0}
.board-lines{left:23%;right:4%;font-size:clamp(14px,1.7vw,23px);line-height:2} .lesson-copy{margin-top:10px} #lessonExplanation{display:none}
@media(max-width:720px){.teaching-scene{min-height:68vh;height:68vh}.boardbox{min-height:0}.teacher{width:26%}.board-lines{left:27%;right:3%;font-size:13px;line-height:1.9}.teacher-tag{font-size:9px;padding:5px 8px}}


/* VOLTAGE EDU AI - Dedicated landscape classroom */
body.class-immersive * {
    visibility: hidden !important;
}
body.class-immersive #teachingScene,
body.class-immersive #teachingScene *,
body.class-immersive .board-controls,
body.class-immersive .board-controls * {
    visibility: visible !important;
}
body.class-immersive #teachingScene {
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100dvh !important;
    min-height: 0 !important;
    max-height: none !important;
    z-index: 99999 !important;
    border-radius: 0 !important;
}
body.class-immersive .board-controls {
    position: fixed !important;
    left: 8px !important;
    right: 8px !important;
    bottom: 8px !important;
    z-index: 100001 !important;
    display: flex !important;
    flex-wrap: wrap !important;
    justify-content: center !important;
    gap: 6px !important;
    padding: 7px !important;
    background: #071321eF !important;
    border-radius: 12px !important;
}
body.class-immersive .boardbox {
    inset: 4% 2% 17% 19% !important;
}
#exitImmersiveBtn {
    display: none;
}
body.class-immersive #exitImmersiveBtn {
    display: inline-flex !important;
}

/* VOLTAGE EDU AI 3 — immersive Egyptian classroom */
.teaching-scene{height:min(76vh,820px);min-height:520px;border:1px solid #526b82;box-shadow:0 18px 45px #0008;perspective:1100px;background:linear-gradient(#182c40,#0b1726);isolation:isolate}
.boardbox{z-index:2;inset:5% 3% 10% 15%;border:12px solid #8b6845!important;border-radius:8px!important;box-shadow:inset 0 0 0 3px #d4b27b,0 12px 24px #0008!important;background:linear-gradient(135deg,#123d38,#082a27)!important}
.board-title{font-size:12px}
.board-lines{top:15%;bottom:5%;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;text-shadow:0 1px 3px #000;min-height:60%}
#robot3d{z-index:4!important;inset:0!important}
#robot3d canvas{width:100%!important;height:100%!important}
.teacher{z-index:5!important;width:25%!important}
.teacher-tag{display:none}
.board-controls{position:relative;z-index:7}
#lessonExplanation{display:none!important}
#checkpoint{margin-top:10px}
.prep-overlay{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:linear-gradient(135deg,#081321ed,#132a43ed);backdrop-filter:blur(8px)}
.prep-overlay.hide{display:none}
.prep-card{display:flex;flex-direction:column;align-items:center;gap:13px;padding:28px 35px;border:1px solid #4b789d;border-radius:22px;background:#10233bf2;box-shadow:0 20px 60px #0009;text-align:center}
.prep-card strong{font-size:54px;color:#70d9ff;font-variant-numeric:tabular-nums}
.prep-card span{color:#c2d7e9;font-size:13px}
.prep-spinner{width:35px;height:35px;border:3px solid #42617d;border-top-color:#69d5ff;border-radius:50%;animation:voltageSpin .8s linear infinite}
@keyframes voltageSpin{to{transform:rotate(360deg)}}
.teaching-scene.immersive{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-height:none!important;z-index:99999!important;border-radius:0!important;min-height:0!important}
body.class-immersive{overflow:hidden}
body.class-immersive .board-controls{position:fixed;bottom:12px;left:10px;right:10px;z-index:100000;display:flex;flex-wrap:wrap;justify-content:center;background:#091524dd;padding:8px;border-radius:14px}
body.class-immersive .boardbox{inset:5% 3% 13% 15%}
body.class-immersive .board-lines{font-size:clamp(18px,2.3vw,32px)}
@media(max-width:720px){
 .teaching-scene{height:72vh;min-height:480px}
 .boardbox{inset:5% 2% 10% 18%;border-width:8px!important}
 .teacher{width:29%!important}
 .board-lines{left:4%;right:4%;font-size:clamp(12px,3.2vw,17px);line-height:1.8}
 body.class-immersive .boardbox{inset:4% 2% 16% 19%}
}

/* VOLTAGE TEACHER SYNC: board is the only place for checkpoint questions and answers. */
.board-lines{display:flex;flex-direction:column;align-items:stretch;gap:7px;overflow-y:auto!important;overflow-x:hidden!important;pointer-events:auto;scrollbar-width:thin;padding-bottom:12px}
.board-lines .chalk-line{position:relative;display:block;min-height:1.4em;white-space:pre-wrap;overflow-wrap:anywhere;text-align:right}
.board-choice{display:block;width:100%;text-align:right;direction:rtl;color:#f5f8d9;background:linear-gradient(90deg,#ffffff12,#ffffff08);border:1px solid #b9d5ad88;border-right:4px solid #e7d68b;border-radius:9px;padding:7px 11px;font-size:inherit;line-height:1.65;font-weight:700;cursor:pointer;white-space:normal;overflow-wrap:anywhere;transition:background .2s,border-color .2s,transform .2s}
.board-choice:disabled{opacity:1;cursor:default}
.board-choice:not(:disabled):active{transform:scale(.985);background:#ffffff25}
.board-choice.board-correct{border-color:#63d7a1;background:#174d3b99;color:#d8ffeb}
.board-choice.board-wrong{border-color:#ff8796;background:#642c3999;color:#ffe2e7}
.board-hint{align-self:flex-start;border:1px dashed #c8dca0;background:#173d35;color:#e7f6cf;border-radius:8px;padding:6px 12px;font-size:12px;cursor:pointer}
.board-instruction{color:#b8d5c4;font-size:12px;text-align:center;padding:5px}
.board-feedback{white-space:pre-wrap;border-radius:9px;padding:8px 11px;font-size:13px;line-height:1.7;background:#1b2d3b;border:1px solid #7892a1}
.board-feedback.success{background:#174b3a;border-color:#55d6a3;color:#e0ffef}
.board-feedback.error{background:#57303a;border-color:#ff8796;color:#ffe8eb}
@media(max-width:720px){.board-lines{gap:5px}.board-choice{font-size:12px;padding:6px 8px}.board-instruction{font-size:10px}}
</style><script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js"></script></head>
<body><div class="app"><aside class="sidebar" id="sidebar"><div class="brand"><div class="logo">V</div><div><b>VOLTAGE EDU AI</b><small>SMART LEARNING SYSTEM</small></div></div><div><div class="nav-label">القائمة الرئيسية</div><nav class="nav"><button class="active" data-page="home"><span class="ico">⌂</span>الرئيسية</button><button data-page="classroom"><span class="ico">▣</span>الفصل الذكي</button><button data-page="library"><span class="ico">▤</span>مكتبة الكتب</button><button data-page="practice"><span class="ico">✎</span>تدريب فردي</button><button data-page="exams"><span class="ico">▦</span>الامتحانات</button><button data-page="progress"><span class="ico">◫</span>متابعة المستوى</button><button data-page="settings"><span class="ico">⚙</span>الإعدادات</button></nav></div><div class="side-bottom"><b>مستر VOLTAGE</b><p>شرح تفاعلي، سبورة ذكية، أسئلة متدرجة، ومتابعة مستواك خطوة بخطوة.</p><small id="sideStudent" class="success">أهلاً بالطالبة</small></div></aside>
<main class="main"><div class="topbar"><div style="display:flex;align-items:center;gap:10px"><button class="btn ghost menu-toggle" onclick="toggleMenu()">☰</button><div><h1 id="pageTitle">لوحة التحكم</h1><p id="pageSub">مساحتك التعليمية الذكية — افهمي الفكرة ثم أتقنيها</p></div></div><div class="status" id="connection">● فحص الاتصال</div></div>
<section class="page active" id="home"><div class="hero"><div><div class="eyebrow">YOUR AI PERSONAL TEACHER</div><h2>اتعلمي بعمق.. وراقبي تطورك.</h2><p>ابدئي حصة كاملة مع مدرس روبوت ثلاثي الأبعاد، يشرح على السبورة بالقلم، ويتوقف ليسألك ويتابع إجاباتك. ارفعي كتابك لتحويل أفكاره إلى دروس وأسئلة.</p></div><div class="hero-mark">VOLTAGE</div></div><div class="cards"><div class="stat"><span>متوسط نتائجك</span><b id="statAverage">0%</b></div><div class="stat"><span>الامتحانات المنتهية</span><b id="statExams">0</b></div><div class="stat"><span>الرسائل التعليمية</span><b id="statChats">0</b></div><div class="stat"><span>الكتب المرفوعة</span><b id="statBooks">0</b></div></div><div class="grid2"><div class="card"><h3>ابدئي التعلم الآن</h3><div class="field"><label>اختاري المادة</label><select id="homeSubject">{% for s in subjects %}<option value="{{s.id}}">{{s.name}}</option>{% endfor %}</select></div><div class="field"><label>اسم الدرس أو الوحدة</label><input id="homeLesson" placeholder="مثال: اسم الدرس من كتاب المدرسة"></div><div class="field"><label>مصدر الشرح (اختياري)</label><select id="homePdf"><option value="">بدون كتاب مرفوع</option></select></div><button class="btn" style="width:100%" onclick="startLessonFromHome()">ابدأ الحصة التفاعلية ←</button><p class="muted">الحصة تتكون من مراحل متعددة، وكل مرحلة تنتهي بسؤال فهم قبل الانتقال للي بعدها.</p></div><div class="card"><h3>اختصارات سريعة</h3><div class="quick"><button onclick="go('library')"><b>📚 مكتبة الكتب</b><small>ارفعي PDF وحللي أفكاره</small></button><button onclick="go('practice')"><b>🧠 تدريب فردي</b><small>أسئلة بمستويات مختلفة</small></button><button onclick="go('exams')"><b>📝 امتحانات متتابعة</b><small>ابدئي المستوى الأول</small></button><button onclick="go('progress')"><b>📈 مستواي</b><small>الدرجات ونقاط القوة</small></button></div></div></div></section>
<section class="page" id="classroom"><div class="classroom"><div class="stage"><div class="stage-head"><b id="classTitle">قاعة الشرح التفاعلية</b><small id="segmentCounter">لم تبدأ الحصة بعد</small></div><div class="teaching-scene" id="teachingScene"><div class="prep-overlay hide" id="prepOverlay"><div class="prep-card"><div class="prep-spinner"></div><b>المستر بيجهّز الحصة</b><strong id="prepCountdown">5</strong><span id="prepStatus">بنرتّب الشرح والأمثلة على السبورة...</span></div></div><div class="teacher" id="teacher"><div class="teacher-tag">مستر VOLTAGE • مدرسك الذكي</div></div><div class="boardbox"><div class="board-title"><span>VOLTAGE SMART BOARD</span><span id="boardTitle">السبورة جاهزة</span></div><div class="board-lines" id="boardLines">سيكتب المستر هنا خطوات الشرح والمعادلات بالتدريج...</div></div><div id="robot3d" aria-label="مدرس ثلاثي الأبعاد يكتب على السبورة"></div></div><div class="board-controls"><button class="btn" onclick="enterImmersiveClass()">⛶ تكبير الفصل</button><button class="btn secondary" id="exitImmersiveBtn" onclick="exitImmersiveClass()">✕ خروج</button><button class="btn secondary" onclick="pauseBoard()">إيقاف / استكمال السبورة</button><button class="btn secondary" onclick="replayBoard()">إعادة الكتابة</button><button class="btn secondary" onclick="toggleSpeech()" id="speechToggle">🔊 الصوت يعمل</button><button class="btn secondary" onclick="stopSpeech()">إيقاف الصوت</button></div><div class="lesson-copy"><h3 id="segmentTitle">ابدئي حصة جديدة من الرئيسية</h3><div class="prose hide" id="lessonExplanation">بعد بدء الحصة سيظهر الشرح التفصيلي هنا.</div><div class="notice hide" id="exampleBox"></div><div class="row" style="margin-top:12px"><button class="btn" id="nextSegmentBtn" onclick="nextSegment()" disabled>المرحلة التالية ←</button><button class="btn secondary hide" id="expandLessonBtn" onclick="expandLesson()">مزيد من الشرح والتدريبات</button><button class="btn secondary" onclick="go('home')">إنهاء والعودة للرئيسية</button></div></div></div><aside class="card"><h3>خطة الحصة</h3><div class="muted" id="coverageNote">ابدئي الحصة لعرض خريطة الأهداف والمراحل.</div><div id="objectives" class="tablelist" style="margin-top:10px"></div><hr style="border-color:#263d5b;margin:15px 0"><h3>إعداد حصة جديدة</h3><div class="field"><label>المادة</label><select id="classSubject">{% for s in subjects %}<option value="{{s.id}}">{{s.name}}</option>{% endfor %}</select></div><div class="field"><label>الدرس</label><input id="classLesson" placeholder="اسم الدرس بالتحديد"></div><div class="field"><label>الكتاب المرتبط</label><select id="classPdf"><option value="">بدون كتاب</option></select></div><button class="btn" style="width:100%" id="startLessonBtn" onclick="startLesson()">ابدأ الشرح الآن</button><p class="muted">ملاحظة: لو عايزة مطابقة دقيقة للمنهج، ارفعي كتاب الوزارة أو حددي الجزء المطلوب.</p></aside></div></section>
<section class="page" id="library"><div class="grid2"><div class="card"><h3>مكتبة الكتب والمصادر</h3><p class="muted">ارفعي كتاب PDF نصّي. هنستخرج النص المتاح، ونحلل الأفكار المستقلة ونرتبها. الملفات المصورة التي لا تحتوي طبقة نص تحتاج OCR غير متوفر في هذه النسخة.</p><div class="field"><label>اختيار ملف PDF</label><input type="file" id="pdfFile" accept="application/pdf"></div><button class="btn" id="uploadBtn" onclick="uploadPdf()">رفع الكتاب إلى المكتبة</button><div class="notice" id="uploadStatus">لم يتم رفع ملف بعد.</div><h3 style="margin-top:20px">كتبك المحفوظة</h3><div id="bookList" class="tablelist">لا توجد كتب.</div></div><div class="card"><h3>تحليل أفكار الكتاب</h3><p class="muted">بعد اختيار كتاب، اضغطي تحليل الأفكار. لكل فكرة تقدري تفتحي درس مستقل فيه شرح وسؤالان محلولان ثم سؤال تحليه بنفسك.</p><div class="field"><label>الكتاب المراد تحليله</label><select id="analyzePdf"><option value="">اختاري كتاباً</option></select></div><button class="btn" id="analyzeBtn" onclick="analyzeBook()">حلّل أفكار الكتاب</button><div id="analysisNote" class="notice">ستظهر هنا ملاحظات حدود التحليل.</div><div id="ideaList"></div></div></div><div class="card hide" id="ideaLesson" style="margin-top:14px"><div class="stage-head"><h3 id="ideaTitle">شرح الفكرة</h3><button class="btn secondary" onclick="stopSpeech()">إيقاف الصوت</button></div><div class="teaching-scene"><div class="teacher" id="ideaTeacher"><div class="fallback-robot"><div class="robot-css"><div class="r-head"><div class="r-face"><i></i><i></i></div></div><div class="r-body"></div><div class="r-arm"><div class="r-pen"></div></div></div></div><div class="teacher-tag">مستر VOLTAGE</div></div><div class="boardbox"><div class="board-title"><span>SMART BOARD</span><span>شرح فكرة الكتاب</span></div><div class="board-lines" id="ideaBoard"></div></div></div><div class="prose" id="ideaExplanation" style="margin-top:10px"></div><div id="ideaQuestions"></div><div class="checkpoint"><h4>سؤال تحليه بنفسك</h4><div id="ideaPractice"></div><button class="btn" onclick="checkIdeaPractice()">صحّح إجابتي</button><div id="ideaPracticeFeedback" class="feedback"></div></div></div></section>
<section class="page" id="practice"><div class="grid2"><div class="card"><h3>التدريب الفردي</h3><div class="field"><label>المادة</label><select id="practiceSubject">{% for s in subjects %}<option value="{{s.id}}">{{s.name}}</option>{% endfor %}</select></div><div class="field"><label>الدرس أو الفكرة</label><input id="practiceLesson" placeholder="حددي الموضوع"></div><div class="field"><label>المستوى</label><select id="practiceLevel"><option>متوسط</option><option>صعب</option><option>صعب جداً مع أسئلة تفكير عليا</option></select></div><button class="btn" onclick="makePractice()">أنشئ تدريباً جديداً</button><div class="notice">التدريب يتم إنشاؤه من جديد في كل مرة، وتظهر الإجابة والتفسير بعد التسليم.</div></div><div class="card"><h3>مساحة حل التدريب</h3><div id="practiceArea" class="muted">اختاري المادة والموضوع ثم أنشئي التدريب.</div></div></div></section>
<section class="page" id="exams"><div class="grid2"><div class="card"><h3>نظام الامتحانات المتتابعة</h3><p class="muted">ابدئي بالمستوى الأول. بعد التصحيح تظهر نتيجة الاختبار وزر الانتقال للمستوى التالي. كل نتيجة تُحفظ في سجل التقدم.</p><div class="field"><label>المادة</label><select id="examSubject">{% for s in subjects %}<option value="{{s.id}}">{{s.name}}</option>{% endfor %}</select></div><div class="field"><label>نطاق الامتحان</label><input id="examLesson" placeholder="درس محدد أو مراجعة عامة"></div><div class="field"><label>عدد الأسئلة</label><select id="examCount"><option>5</option><option selected>10</option><option>15</option><option>20</option></select></div><div class="notice" id="examLevelNote">المستوى الحالي: الأول — تأسيس وقياس فهم.</div><button class="btn" id="makeExamBtn" onclick="makeExam()">ابدأ الامتحان الأول</button></div><div class="card"><h3>ورقة الامتحان والتصحيح</h3><div id="examArea" class="muted">ستظهر الأسئلة هنا.</div></div></div></section>
<section class="page" id="progress"><div class="cards"><div class="stat"><span>متوسط الدرجات</span><b id="pAverage">0%</b></div><div class="stat"><span>عدد الامتحانات</span><b id="pExams">0</b></div><div class="stat"><span>الحصص المسجلة</span><b id="pLessons">0</b></div><div class="stat"><span>معدل الإجابات الصحيحة</span><b id="pMastery">0%</b></div></div><div class="grid2"><div class="card"><h3>مستواك حسب المادة</h3><div id="masteryList" class="tablelist">لا توجد بيانات كافية بعد.</div></div><div class="card"><h3>آخر الامتحانات والحصص</h3><div id="recentList" class="tablelist">لا توجد نتائج بعد.</div></div></div></section>
<section class="page" id="settings"><div class="card" style="max-width:700px"><h3>ملف الطالبة وإعدادات التعلم</h3><div class="field"><label>اسم الطالبة</label><input id="studentName" placeholder="اكتبي اسم الطالبة"></div><div class="field"><label>الهدف الدراسي</label><input id="studentTarget" value="تحسين الفهم والتحصيل"></div><button class="btn" onclick="saveProfile()">حفظ البيانات</button><div class="notice">الاسم والتقدم والمحادثات والنتائج تُحفظ محلياً في قاعدة بيانات المشروع على الجهاز. لا تشاركي مفاتيح API أو بيانات شخصية حساسة.</div><h3>حالة النظام</h3><div id="systemInfo" class="muted">جاري فحص النظام...</div></div></section>
</main></div><div class="modal" id="welcomeModal"><div class="modalbox"><div class="logo">V</div><h2>أهلاً بيكي في VOLTAGE EDU AI</h2><p class="muted">اكتبي اسم الطالبة عشان نجهز مساحة التعلم ونتابع التقدم.</p><div class="field"><label>اسم الطالبة</label><input id="welcomeName" placeholder="اسم الطالبة"></div><button class="btn" style="width:100%" onclick="saveWelcome()">ابدئي رحلتك التعليمية</button></div></div>
<script>
const $=id=>document.getElementById(id);let currentPdf='',books=[],activeLesson=null,activeSegment=null,segmentIndex=0,boardTimer=null,boardPaused=false,boardQueue=[],voiceEnabled=true,lastSpeech='',activeQuiz=null,practiceQuiz=null,examLevel=1,ideaPractice=null,threeReady=false;
const names={home:'لوحة التحكم',classroom:'الفصل الذكي',library:'مكتبة الكتب',practice:'التدريب الفردي',exams:'الامتحانات المتتابعة',progress:'متابعة المستوى',settings:'الإعدادات'};
function go(page){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===page));document.querySelectorAll('.nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===page));$('pageTitle').textContent=names[page]||'VOLTAGE EDU AI';$('pageSub').textContent=page==='classroom'?'مدرسك يشرح ويكتب ويسألك قبل الانتقال':'مساحتك التعليمية الذكية';$('sidebar').classList.remove('open');if(page==='progress')loadProgress();if(page==='library')loadBooks();if(page==='classroom')requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))}
document.querySelectorAll('.nav button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));function toggleMenu(){$('sidebar').classList.toggle('open')}
async function api(url,body){const r=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});let d={};try{d=await r.json()}catch(e){}if(!r.ok)throw Error(d.error||'حدث خطأ في الاتصال');return d}

// VOLTAGE EDU AI - Native Android speech adapter
if (window.VoltageAndroid) {
    (() => {
        let sequence = 0;
        const utterances = new Map();
        let current = null;
        let speaking = false;
        let paused = false;

        class AndroidUtterance {
            constructor(text) {
                this.text = String(text || "");
                this.lang = "ar-EG";
                this.rate = 1;
                this.pitch = 1;
                this.voice = null;
                this.onstart = null;
                this.onend = null;
                this.onerror = null;
                this.onboundary = null;
            }
        }

        const adapter = {
            speaking: false,
            paused: false,
            pending: false,

            getVoices() {
                return [{lang: "ar-EG", name: "Android Arabic"}];
            },

            speak(utterance) {
                const id = ++sequence;
                utterances.set(id, utterance);
                current = id;
                speaking = true;
                paused = false;
                this.speaking = true;
                this.paused = false;
                this.pending = false;
                window.VoltageAndroid.speak(utterance.text, id);
            },

            cancel() {
                window.VoltageAndroid.stopSpeech();
                utterances.clear();
                current = null;
                speaking = false;
                paused = false;
                this.speaking = false;
                this.paused = false;
            },

            pause() {
                if (!speaking || paused) return;
                paused = true;
                this.paused = true;
                window.__voltageNativeSpeaking = false;
                window.VoltageAndroid.pauseSpeech();
            },

            resume() {
                if (!paused) return;
                paused = false;
                this.paused = false;
                window.VoltageAndroid.resumeSpeech();
            }
        };

        window.__voltageAndroidSpeechStart = id => {
            const u = utterances.get(id);
            if (!u) return;
            speaking = true;
            window.__voltageNativeSpeaking = true;
            adapter.speaking = true;
            if (typeof u.onstart === "function") u.onstart();
        };

        window.__voltageAndroidSpeechBoundary = (id, position) => {
            const u = utterances.get(id);
            if (!u || typeof u.onboundary !== "function") return;
            u.onboundary({name: "word", charIndex: position});
        };

        window.__voltageAndroidSpeechDone = id => {
            const u = utterances.get(id);
            if (!u) return;
            utterances.delete(id);
            if (current === id) {
                current = null;
                speaking = false;
                window.__voltageNativeSpeaking = false;
                adapter.speaking = false;
            }
            if (typeof u.onend === "function") u.onend();
        };

        window.__voltageAndroidSpeechError = id => {
            const u = utterances.get(id);
            if (!u) return;
            utterances.delete(id);
            if (current === id) {
                current = null;
                speaking = false;
                window.__voltageNativeSpeaking = false;
                adapter.speaking = false;
            }
            if (typeof u.onerror === "function") u.onerror();
        };

        try {
            Object.defineProperty(window, "SpeechSynthesisUtterance", {
                configurable: true,
                writable: true,
                value: AndroidUtterance
            });

            Object.defineProperty(window, "speechSynthesis", {
                configurable: true,
                writable: true,
                value: adapter
            });
        } catch (e) {
            console.error("Android speech adapter error:", e);
        }
    })();
}

function say(text){if(!voiceEnabled||!('speechSynthesis'in window)||!text)return;stopSpeech();lastSpeech=text;const sentences=text.match(/[^.!؟\n]+[.!؟]?/g)||[text];let chunks=[],buf='';for(const s of sentences){if((buf+s).length>650&&buf){chunks.push(buf);buf=''}buf+=s+' ';}if(buf)chunks.push(buf);let i=0;const next=()=>{if(i>=chunks.length){$('teacher')?.classList.remove('talking');$('ideaTeacher')?.classList.remove('talking');return}const u=new SpeechSynthesisUtterance(chunks[i++]);u.lang='ar-EG';u.rate=.9;u.pitch=1.02;const vs=speechSynthesis.getVoices();const v=vs.find(x=>x.lang&&x.lang.toLowerCase()==='ar-eg')||vs.find(x=>x.lang&&x.lang.toLowerCase().startsWith('ar'));if(v)u.voice=v;u.onstart=()=>{$('teacher')?.classList.add('talking');$('ideaTeacher')?.classList.add('talking');setTeacherMode('explaining')};u.onend=next;u.onerror=next;speechSynthesis.speak(u)};next()}
function stopSpeech(){if('speechSynthesis'in window)speechSynthesis.cancel();if(typeof boardRunToken!=='undefined')boardRunToken++;clearTimeout(boardTimer);window.__voltageWriting=false;window.__voltageTeacherMode='idle';$('teacher')?.classList.remove('talking');$('ideaTeacher')?.classList.remove('talking')}
function toggleSpeech(){voiceEnabled=!voiceEnabled;$('speechToggle').textContent=voiceEnabled?'🔊 الصوت يعمل':'🔇 الصوت متوقف';if(!voiceEnabled)stopSpeech()}
function paintBoard(lines,title,host='boardLines'){clearTimeout(boardTimer);boardQueue=[title||'',...(lines||[])].filter(Boolean);boardPaused=false;$(host).textContent='';if(host==='boardLines')$('boardTitle').textContent=title||'شرح الدرس';writeBoard(host)}
function writeBoard(host='boardLines'){if(boardPaused||!boardQueue.length){window.__voltageWriting=false;return}const line=String(boardQueue.shift()||'');const el=$(host);const div=document.createElement('div');div.className='chalk-line';el.appendChild(div);if(host==='boardLines'&&$('teacher'))$('teacher').classList.add('talking');let i=0;window.__voltageWriting=true;const type=()=>{if(boardPaused){boardTimer=setTimeout(type,100);return}div.textContent=line.slice(0,++i);if(i<line.length){boardTimer=setTimeout(type,Math.max(24,Math.min(65,950/Math.max(12,line.length))))}else{window.__voltageWriting=false;boardTimer=setTimeout(()=>writeBoard(host),550)}};type()}
function pauseBoard(){boardPaused=!boardPaused;if(!boardPaused)writeBoard()};function replayBoard(){if(activeSegment)paintBoard(activeSegment.board_lines,activeSegment.title)}
async function startLessonFromHome(){$('classSubject').value=$('homeSubject').value;$('classLesson').value=$('homeLesson').value;$('classPdf').value=$('homePdf').value;currentPdf=$('homePdf').value;go('classroom');await startLesson()}
async function startLesson(){const subject=$('classSubject').value,lesson=$('classLesson').value.trim(),pdf_id=$('classPdf').value;currentPdf=pdf_id;if(!lesson){alert('اكتبي اسم الدرس الأول.');return}const b=$('startLessonBtn');b.disabled=true;b.textContent='المستر بيجهز خطة الحصة...';$('lessonExplanation').textContent='جاري إعداد مراحل الحصة والأسئلة...';try{const d=await api('/api/lesson/start',{subject,lesson,pdf_id});activeLesson=d;segmentIndex=0;$('classTitle').textContent=d.title;$('coverageNote').textContent=d.coverage_note||'خطة الحصة جاهزة.';$('objectives').innerHTML='';(d.objectives||[]).forEach((x,i)=>{const p=document.createElement('div');p.className='listrow';p.textContent=(i+1)+'. '+x;$('objectives').appendChild(p)});go('classroom');await runPrepCountdown();showSegment(d.segment,0,d.total_segments)}catch(e){$('lessonExplanation').textContent='تعذر بدء الحصة: '+e.message}finally{b.disabled=false;b.textContent='ابدأ الشرح الآن'}}
function showSegment(s,index,total){
 activeSegment=s;segmentIndex=index;
 $('segmentCounter').textContent=`المرحلة ${index+1} من ${total}`;
 $('segmentTitle').textContent=s.title||'شرح المرحلة';
 $('lessonExplanation').textContent=s.explanation||'';
 $('exampleBox').classList.toggle('hide',!s.example);
 $('exampleBox').textContent=s.example?'مثال محلول خطوة بخطوة:\n'+s.example:'';
 $('expandLessonBtn').classList.add('hide');
 $('nextSegmentBtn').disabled=true;
 $('nextSegmentBtn').textContent=index+1===total?'إنهاء الحصة':'المرحلة التالية ←';
 speakAndWrite(s);
}

let boardRunToken=0;
function setTeacherMode(mode){
 window.__voltageTeacherMode=mode;
 window.__voltageWriting=(mode==='writing');
 const teacher=$('teacher');
 if(teacher)teacher.classList.toggle('talking',mode==='explaining'||mode==='writing');
}
function waitMs(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function boardContainer(){return $('boardLines')}
function appendBoardLine(className='chalk-line'){
 const el=boardContainer();
 const line=document.createElement('div');
 line.className=className;
 el.appendChild(line);
 el.scrollTop=el.scrollHeight;
 return line;
}
function graphemes(text){
 try{return Array.from(new Intl.Segmenter('ar',{granularity:'grapheme'}).segment(text),x=>x.segment)}
 catch(e){return Array.from(text)}
}
function chooseArabicVoice(utter){
 const voices=speechSynthesis.getVoices();
 const voice=voices.find(v=>v.lang&&v.lang.toLowerCase()==='ar-eg')||voices.find(v=>v.lang&&v.lang.toLowerCase().startsWith('ar'));
 if(voice)utter.voice=voice;
}

// Speak a sentence while the teacher faces the student and gestures; the board stays still.
function speakPlain(text,runId){
 return new Promise(resolve=>{
  if(!text||runId!==boardRunToken){resolve();return}
  setTeacherMode('explaining');
  if(!voiceEnabled||!('speechSynthesis'in window)||typeof SpeechSynthesisUtterance==='undefined'){
   const delay=Math.min(4200,Math.max(500,text.length*42));
   waitMs(delay).then(resolve);return;
  }
  const u=new SpeechSynthesisUtterance(text);
  u.lang='ar-EG';u.rate=.91;u.pitch=1.0;chooseArabicVoice(u);
  let settled=false;
  const finish=()=>{if(settled)return;settled=true;if(runId===boardRunToken)setTeacherMode('explaining');resolve()};
  u.onstart=()=>setTeacherMode('explaining');
  u.onend=finish;u.onerror=finish;
  speechSynthesis.speak(u);
 });
}

// Type every letter, not whole words. Android TTS word-boundary events drive the queue;
// a timed fallback is used on engines that do not expose those events.
function typeBoardTextWithSpeech(text,target,runId){
 return new Promise(resolve=>{
  const tokens=String(text||'').match(/\S+/g)||[];
  if(!tokens.length||runId!==boardRunToken){resolve();return}
  let nextToken=0,queue=[],pumping=false,speechDone=false,boundarySeen=false;
  let fallbackTimer=null,finished=false;
  const charDelay=78;
  const finishIfReady=()=>{
   if(finished||runId!==boardRunToken)return;
   if(speechDone&&nextToken>=tokens.length&&!pumping&&!queue.length){
    finished=true;clearInterval(fallbackTimer);window.__voltageWriting=false;window.__voltagePenProgress=1;resolve();
   }
  };
  const pump=()=>{
   if(runId!==boardRunToken){resolve();return}
   if(pumping)return;
   const token=queue.shift();
   if(token===undefined){finishIfReady();return}
   pumping=true;setTeacherMode('writing');
   const chars=graphemes(token);let ci=0;
   const tick=()=>{
    if(runId!==boardRunToken){pumping=false;resolve();return}
    if(boardPaused){setTimeout(tick,100);return}
    if(ci<chars.length){
     target.textContent+=chars[ci++];
     window.__voltagePenProgress=Math.min(1,ci/Math.max(1,chars.length));
     const el=boardContainer();el.scrollTop=el.scrollHeight;
     setTimeout(tick,charDelay);
    }else{
     if(nextToken<tokens.length||queue.length)target.textContent+=' ';
     pumping=false;window.__voltageWriting=false;
     setTeacherMode('explaining');
     pump();
    }
   };
   window.__voltagePenProgress=0;tick();
  };
  const queueThrough=index=>{
   if(runId!==boardRunToken){resolve();return}
   const limit=Math.min(tokens.length-1,Math.max(-1,index));
   while(nextToken<=limit)queue.push(tokens[nextToken++]);
   pump();
  };
  const finishSpeech=()=>{
   if(speechDone)return;
   speechDone=true;clearInterval(fallbackTimer);
   queueThrough(tokens.length-1);
   finishIfReady();
  };

  if(!voiceEnabled||!('speechSynthesis'in window)||typeof SpeechSynthesisUtterance==='undefined'){
   speechDone=true;queueThrough(tokens.length-1);return;
  }
  const u=new SpeechSynthesisUtterance(String(text));
  u.lang='ar-EG';u.rate=.91;u.pitch=1.0;chooseArabicVoice(u);
  u.onstart=()=>{
   setTeacherMode('writing');
   let fallbackIndex=0;
   const step=Math.max(230,Math.min(460,Math.round(60000/(Math.max(1,tokens.length)*2.15))));
   fallbackTimer=setInterval(()=>{
    if(!boundarySeen&&fallbackIndex<tokens.length)queueThrough(fallbackIndex++);
   },step);
  };
  u.onboundary=ev=>{
   if(ev.name&&ev.name!=='word')return;
   boundarySeen=true;clearInterval(fallbackTimer);
   const pos=Math.max(0,ev.charIndex||0);
   let idx=0;for(let i=0;i<pos&&i<text.length;i++)if(/\s/.test(text[i]))idx++;
   queueThrough(idx);
  };
  u.onend=finishSpeech;
  u.onerror=finishSpeech;
  speechSynthesis.speak(u);
 });
}

async function moveTeacherToBoard(runId){
 if(runId!==boardRunToken)return;
 setTeacherMode('moving');
 await waitMs(720);
 if(runId===boardRunToken)setTeacherMode('writing');
}
async function writeBoardLine(text,runId,choiceIndex=null){
 if(runId!==boardRunToken)return;
 await moveTeacherToBoard(runId);
 let target;
 if(choiceIndex===null){target=appendBoardLine('chalk-line live-speech-line')}
 else{
  target=document.createElement('button');
  target.type='button';target.className='board-choice';target.disabled=true;
  target.setAttribute('aria-label','اختيار '+(choiceIndex+1));
  target.addEventListener('click',()=>chooseBoardAnswer(choiceIndex));
  boardContainer().appendChild(target);
 }
 await typeBoardTextWithSpeech(text,target,runId);
 boardContainer().scrollTop=boardContainer().scrollHeight;
 setTeacherMode('explaining');
}

function splitExplanation(text){
 return (String(text||'').match(/[^.!؟؛\n]+[.!؟؛]?/g)||[]).map(x=>x.trim()).filter(Boolean);
}
async function speakAndWrite(seg){
 stopSpeech();
 const runId=++boardRunToken;
 clearTimeout(boardTimer);boardPaused=false;
 window.__voltagePenProgress=0;setTeacherMode('explaining');
 $('boardLines').textContent='';$('boardTitle').textContent=seg.title||'شرح الدرس';
 const explanation=[seg.goal||'',seg.explanation||'',seg.example?'مثال محلول: '+seg.example:''].filter(Boolean).join(' . ');
 const sentences=splitExplanation(explanation);
 const lines=(Array.isArray(seg.board_lines)?seg.board_lines:[]).map(x=>String(x||'').trim()).filter(Boolean).slice(0,8);
 if(!lines.length)lines.push(...sentences.slice(0,Math.min(5,sentences.length)));
 const perLine=Math.max(1,Math.ceil(sentences.length/Math.max(1,lines.length)));
 let cursor=0;
 for(let i=0;i<lines.length;i++){
  if(runId!==boardRunToken)return;
  const group=sentences.slice(cursor,cursor+perLine).join(' ');cursor+=perLine;
  if(group)await speakPlain(group,runId);
  if(runId!==boardRunToken)return;
  await waitMs(180);
  await writeBoardLine(lines[i],runId);
 }
 const remaining=sentences.slice(cursor).join(' ');
 if(remaining)await speakPlain(remaining,runId);
 if(runId!==boardRunToken)return;
 await presentQuestionOnBoard(seg,runId);
}

async function presentQuestionOnBoard(seg,runId){
 const cp=seg.checkpoint||{};
 const question=String(cp.question||'سؤال التحقق من الفهم');
 const options=Array.isArray(cp.options)?cp.options.slice(0,4):[];
 $('boardTitle').textContent='سؤال على السبورة — اختاري الإجابة بالضغط عليها';
 $('boardLines').textContent='';
 await writeBoardLine('سؤال: '+question,runId);
 for(let i=0;i<options.length;i++){
  if(runId!==boardRunToken)return;
  await writeBoardLine((i+1)+') '+String(options[i]),runId,i);
 }
 if(runId!==boardRunToken)return;
 $('boardLines').querySelectorAll('.board-choice').forEach(b=>b.disabled=false);
 const hint=document.createElement('button');hint.type='button';hint.className='board-hint';hint.textContent='اظهار تلميح';hint.onclick=()=>showHint();
 $('boardLines').appendChild(hint);
 const note=document.createElement('div');note.className='board-instruction';note.textContent='اضغطي على الاختيار الصحيح مباشرة من السبورة';$('boardLines').appendChild(note);
 $('boardLines').scrollTop=$('boardLines').scrollHeight;
 setTeacherMode('explaining');
}

async function chooseBoardAnswer(index){
 if(!activeSegment||$('nextSegmentBtn').disabled===false)return;
 const buttons=[...$('boardLines').querySelectorAll('.board-choice')];
 if(buttons.some(b=>b.dataset.answered==='1'))return;
 const cp=activeSegment.checkpoint||{};
 const ok=Number(index)===Number(cp.correct_index);
 buttons.forEach((b,i)=>{b.disabled=true;b.dataset.answered='1';if(i===Number(cp.correct_index))b.classList.add('board-correct');if(i===Number(index)&&!ok)b.classList.add('board-wrong')});
 const feedback=document.createElement('div');
 feedback.className='board-feedback '+(ok?'success':'error');
 feedback.textContent=(ok?'إجابة صحيحة! ممتازة. ':'مش مشكلة، خلينا نفهمها. ')+(cp.feedback||'');
 $('boardLines').appendChild(feedback);
 if(!ok&&cp.hint){const hint=document.createElement('div');hint.className='board-feedback';hint.textContent='تلميح: '+cp.hint;$('boardLines').appendChild(hint)}
 $('boardLines').scrollTop=$('boardLines').scrollHeight;
 $('nextSegmentBtn').disabled=false;
 try{await api('/api/lesson/answer',{session_id:activeLesson.session_id,index:segmentIndex,answer:Number(index)})}catch(e){console.log(e)}
 say(feedback.textContent);
}
function showHint(){
 const hint=activeSegment?.checkpoint?.hint;
 if(!hint)return;
 const el=document.createElement('div');el.className='board-feedback';el.textContent='تلميح: '+hint;
 $('boardLines').appendChild(el);$('boardLines').scrollTop=$('boardLines').scrollHeight;say(hint);
}
function renderSpokenWord(word){
 const line=appendBoardLine('chalk-line live-speech-line');
 const chars=graphemes(String(word));let i=0;
 const tick=()=>{if(i<chars.length){line.textContent+=chars[i++];window.__voltageWriting=true;window.__voltagePenProgress=i/chars.length;boardTimer=setTimeout(tick,78)}else window.__voltageWriting=false};tick();
}
function pauseBoard(){
 boardPaused=!boardPaused;
 if('speechSynthesis'in window){try{if(boardPaused)speechSynthesis.pause();else speechSynthesis.resume()}catch(e){}}
 if(!boardPaused)setTeacherMode('writing');
}
function replayBoard(){if(activeSegment)speakAndWrite(activeSegment)}
async function expandLesson(){const b=$('expandLessonBtn');b.disabled=true;b.textContent='جاري إعداد مراحل إضافية...';try{const d=await api('/api/lesson/expand',{session_id:activeLesson.session_id});activeLesson.total_segments=d.total_segments;showSegment(d.segment,d.index,d.total_segments);b.classList.add('hide')}catch(e){alert(e.message)}finally{b.disabled=false;b.textContent='مزيد من الشرح والتدريبات'}}
async function nextSegment(){if(!activeLesson)return;const b=$('nextSegmentBtn');b.disabled=true;try{const d=await api('/api/lesson/next',{session_id:activeLesson.session_id,index:segmentIndex});if(d.completed){$('segmentCounter').textContent='اكتملت الحصة';$('segmentTitle').textContent='مبروك! انتهت مراحل الدرس';$('lessonExplanation').textContent=d.message+'\nيمكنك الآن إنشاء امتحان على نفس الدرس من قسم الامتحانات.';$('nextSegmentBtn').textContent='تمت الحصة';$('nextSegmentBtn').disabled=true;$('expandLessonBtn').classList.remove('hide');stopSpeech();return}showSegment(d.segment,d.index,d.total)}catch(e){alert(e.message);b.disabled=false}}
async function uploadPdf(){const f=$('pdfFile').files[0];if(!f){alert('اختاري ملف PDF.');return}const b=$('uploadBtn');b.disabled=true;b.textContent='جاري قراءة الكتاب...';$('uploadStatus').textContent='يتم استخراج النص من صفحات PDF...';try{const fd=new FormData();fd.append('file',f);const r=await fetch('/api/upload',{method:'POST',body:fd});const d=await r.json();if(!r.ok)throw Error(d.error);$('uploadStatus').textContent=`تم رفع ${d.filename} — ${d.pages} صفحة، وتم استخراج ${d.chars} حرفاً.`;await loadBooks();$('analyzePdf').value=d.pdf_id;$('classPdf').value=d.pdf_id;$('homePdf').value=d.pdf_id}catch(e){$('uploadStatus').textContent=e.message}finally{b.disabled=false;b.textContent='رفع الكتاب إلى المكتبة'}}
async function loadBooks(){try{const d=await api('/api/pdf/list');books=d.items||[];['analyzePdf','classPdf','homePdf'].forEach(id=>{const el=$(id),v=el.value;el.innerHTML=(id==='homePdf'||id==='classPdf'?'<option value="">بدون كتاب مرفوع</option>':'<option value="">اختاري كتاباً</option>');books.forEach(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.filename;el.appendChild(o)});if(books.some(x=>x.id===v))el.value=v});$('statBooks').textContent=books.length;$('bookList').innerHTML='';if(!books.length)$('bookList').textContent='لا توجد كتب محفوظة.';books.forEach(x=>{const row=document.createElement('div');row.className='listrow';const span=document.createElement('span');span.textContent=x.filename+' — '+x.chars+' حرف';const btn=document.createElement('button');btn.className='btn secondary';btn.textContent='حلّل';btn.onclick=()=>{$('analyzePdf').value=x.id;analyzeBook()};row.append(span,btn);$('bookList').append(row)})}catch(e){console.log(e)}}
async function analyzeBook(){const id=$('analyzePdf').value;if(!id){alert('اختاري كتاباً.');return}const b=$('analyzeBtn');b.disabled=true;b.textContent='جاري تحليل الأفكار...';$('ideaList').innerHTML='يتم استخراج الأفكار ودمج المتكرر...';try{const d=await api('/api/book/analyze',{pdf_id:id});$('analysisNote').textContent=d.coverage_note||'تم التحليل.';$('ideaList').innerHTML='';d.ideas.forEach((x,i)=>{const card=document.createElement('div');card.className='idea';const h=document.createElement('h4');h.textContent=(i+1)+'. '+x.title;const p=document.createElement('p');p.textContent=x.description+'\nنوع الفكرة: '+(x.kind||'فكرة من المصدر')+'\nالدليل: '+(x.evidence||'');const btn=document.createElement('button');btn.className='btn';btn.textContent='اشرح الفكرة + سؤالين محلولين';btn.onclick=()=>teachIdea(x.id);card.append(h,p,btn);$('ideaList').append(card)})}catch(e){$('ideaList').textContent='تعذر تحليل الكتاب: '+e.message}finally{b.disabled=false;b.textContent='حلّل أفكار الكتاب'}}
async function teachIdea(id){$('ideaLesson').classList.remove('hide');$('ideaTitle').textContent='المستر بيجهز شرح الفكرة...';$('ideaExplanation').textContent='جاري بناء الشرح والسؤالين...';try{const d=await api('/api/book/idea',{idea_id:id,subject:$('homeSubject').value});$('ideaTitle').textContent=d.idea_title;$('ideaExplanation').textContent=d.concept_explanation+'\n\nالمصدر: '+(d.source_note||'');paintBoard(d.board_lines,d.idea_title,'ideaBoard');$('ideaQuestions').innerHTML='';(d.questions||[]).slice(0,2).forEach((q,i)=>{const box=document.createElement('div');box.className='card';box.style.marginTop='10px';const h=document.createElement('h3');h.textContent='السؤال المحلول '+(i+1);const p=document.createElement('div');p.className='prose';p.textContent=q.question+'\n\nلماذا اخترنا السؤال؟ '+q.why_this_question+'\n\nالمعطيات:\n'+(q.givens||[]).join('\n')+'\n\n'+(q.steps||[]).map((s,j)=>`${j+1}. ${s.title}\n${s.work}\nعلى السبورة: ${s.board}`).join('\n\n')+'\n\nالإجابة النهائية: '+q.final_answer;box.append(h,p);$('ideaQuestions').append(box)});ideaPractice=d.independent_practice;$('ideaPractice').textContent=ideaPractice.question;$('ideaPractice').append(document.createElement('br'));ideaPractice.options.forEach((o,i)=>{const lab=document.createElement('label');lab.className='option';const inp=document.createElement('input');inp.type='radio';inp.name='ideaPractice';inp.value=i;const sp=document.createElement('span');sp.textContent=o;lab.append(inp,sp);$('ideaPractice').append(lab)});say(d.concept_explanation+'\n'+(d.questions||[]).map(q=>q.question+' '+q.steps.map(s=>s.work).join(' ')).join('\n'))}catch(e){$('ideaExplanation').textContent='تعذر شرح الفكرة: '+e.message}}
function checkIdeaPractice(){const a=document.querySelector('input[name="ideaPractice"]:checked');if(!a||!ideaPractice)return;const ok=Number(a.value)===ideaPractice.correct_index;$('ideaPracticeFeedback').textContent=(ok?'إجابة صحيحة! ':'إجابة غير صحيحة. ')+(ideaPractice.feedback||'');$('ideaPracticeFeedback').className='feedback '+(ok?'success':'error')}
async function makeQuizCommon(subject,lesson,level,count,area){area.textContent='جاري إنشاء الأسئلة...';const d=await api('/api/quiz',{subject,lesson,level,count,pdf_id:currentPdf});activeQuiz={...d,subject};renderQuiz(d,area);return d}
function renderQuiz(d,area){area.innerHTML='';const h=document.createElement('h3');h.textContent=d.title;area.append(h);const ins=document.createElement('p');ins.className='muted';ins.textContent=d.instructions||'اختاري إجابة واحدة.';area.append(ins);d.questions.forEach((q,i)=>{const box=document.createElement('div');box.className='idea';const p=document.createElement('p');p.textContent=(i+1)+') '+q.question;box.append(p);q.options.forEach((o,j)=>{const lab=document.createElement('label');lab.className='option';const inp=document.createElement('input');inp.type='radio';inp.name='quiz'+i;inp.value=j;const sp=document.createElement('span');sp.textContent=o;lab.append(inp,sp);box.append(lab)});area.append(box)});const btn=document.createElement('button');btn.className='btn';btn.textContent='تسليم وتصحيح';btn.onclick=()=>submitQuiz(area,d);area.append(btn)}
async function submitQuiz(area,d){const answers=d.questions.map((q,i)=>{const x=area.querySelector(`input[name="quiz${i}"]:checked`);return x?Number(x.value):null});try{const r=await api('/api/submit-quiz',{subject:activeQuiz.subject,title:d.title,questions:d.questions,answers});const out=document.createElement('div');out.className='notice';out.textContent=`النتيجة: ${r.score} من ${r.total} — ${r.percent}%`;area.prepend(out);r.review.forEach((x,i)=>{const p=document.createElement('div');p.className='step';p.textContent=`السؤال ${i+1}: ${x.correct===x.chosen?'صحيح':'راجعي الإجابة'}\nالإجابة: ${d.questions[i].options[x.correct]}\n${x.explanation}`;area.append(p)});area.querySelector('button').disabled=true;loadDashboard();if(area.id==='examArea'){const next=document.createElement('button');next.className='btn';next.style.marginTop='12px';next.textContent='ابدئي المستوى التالي';next.onclick=()=>{examLevel++;updateExamLevel();makeExam()};area.append(next)}}catch(e){alert(e.message)}}
async function makePractice(){const b=$('practiceArea');try{const d=await makeQuizCommon($('practiceSubject').value,$('practiceLesson').value,$('practiceLevel').value,5,b);practiceQuiz=d}catch(e){b.textContent='تعذر إنشاء التدريب: '+e.message}}
function updateExamLevel(){const labels=['الأول — تأسيس وقياس فهم','الثاني — تطبيق متوسط','الثالث — تطبيقات صعبة','الرابع — ربط أفكار وتفكير أعلى','الخامس — تحدي شامل'];$('examLevelNote').textContent='المستوى الحالي: '+(labels[Math.min(examLevel-1,4)]||'مراجعة متقدمة');$('makeExamBtn').textContent='ابدأ امتحان المستوى '+examLevel}
async function makeExam(){const b=$('makeExamBtn');b.disabled=true;try{await makeQuizCommon($('examSubject').value,$('examLesson').value||'مراجعة عامة',$('examLevelNote').textContent,Number($('examCount').value),$('examArea'))}catch(e){$('examArea').textContent='تعذر إنشاء الامتحان: '+e.message}finally{b.disabled=false}}
async function saveProfile(){try{await api('/api/profile',{name:$('studentName').value,target:$('studentTarget').value});$('sideStudent').textContent='أهلاً '+$('studentName').value;alert('تم حفظ البيانات.')}catch(e){alert(e.message)}}async function saveWelcome(){const n=$('welcomeName').value.trim();if(!n){alert('اكتبي الاسم.');return} $('studentName').value=n;await saveProfile();$('welcomeModal').classList.remove('show')}
async function loadDashboard(){try{const d=await api('/api/dashboard');$('statAverage').textContent=d.average+'%';$('statExams').textContent=d.quiz_count;$('statChats').textContent=d.chats;if(d.profile){$('studentName').value=d.profile.student_name||'';$('studentTarget').value=d.profile.target||'تحسين الفهم والتحصيل';$('sideStudent').textContent=d.profile.student_name?'أهلاً '+d.profile.student_name:'أهلاً بالطالبة';if(!d.profile.student_name)$('welcomeModal').classList.add('show')}}catch(e){}}
async function loadProgress(){try{const d=await api('/api/progress/detail');const total=d.mastery.reduce((a,x)=>a+x.total,0),correct=d.mastery.reduce((a,x)=>a+x.correct,0);$('pMastery').textContent=total?Math.round(correct*100/total)+'%':'0%';$('pLessons').textContent=d.lessons.length;$('pExams').textContent=d.attempts.length;$('masteryList').innerHTML='';if(!d.mastery.length)$('masteryList').textContent='ابدئي بحل امتحانات حتى يظهر مستواك.';d.mastery.forEach(x=>{const p=document.createElement('div');const pct=x.total?Math.round(x.correct*100/x.total):0;p.innerHTML='';const name=document.createElement('b');name.textContent=x.subject;name.style.fontSize='12px';const bar=document.createElement('div');bar.className='progressbar';const fill=document.createElement('i');fill.style.width=pct+'%';bar.append(fill);const label=document.createElement('small');label.className='muted';label.textContent=`${pct}% — ${x.correct} إجابة صحيحة من ${x.total}`;p.append(name,bar,label);$('masteryList').append(p)});$('recentList').innerHTML='';[...d.attempts.slice(0,8),...d.lessons.slice(0,5)].forEach(x=>{const p=document.createElement('div');p.className='listrow';p.textContent=x.title||x.lesson||'نشاط دراسي';$('recentList').append(p)});$('pAverage').textContent=total?Math.round(correct*100/total)+'%':'0%'}catch(e){}}
async function checkStatus(){try{const d=await api('/api/status');$('connection').textContent=d.ai_ready?'● المدرس متصل':'● أضيفي مفتاح Gemini';$('connection').style.color=d.ai_ready?'var(--green)':'#ffc66e';$('systemInfo').textContent=`الإصدار ${d.version} — النموذج ${d.model} — ${d.ai_ready?'مفتاح الذكاء الاصطناعي مضبوط':'مفتاح الذكاء الاصطناعي غير مضبوط'}`;loadDashboard();loadBooks();loadProgress()}catch(e){$('connection').textContent='● السيرفر غير متصل'}}
function initRobot(){
 const host=$('robot3d');if(!host||!window.THREE)return;
 try{
  const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,100);
  camera.position.set(0,1.45,9.2);camera.lookAt(0,1.55,0);
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;host.appendChild(renderer.domElement);
  scene.add(new T.HemisphereLight(0xd9efff,0x243044,2.0));
  const key=new T.DirectionalLight(0xffffff,2.4);key.position.set(-3,7,7);scene.add(key);
  const fill=new T.DirectionalLight(0x68bfff,1.0);fill.position.set(4,3,2);scene.add(fill);
  const mat=(color,roughness=.62,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const skin=mat(0xd9a47e),skinLight=mat(0xe9b991),hair=mat(0x263344),shirt=mat(0x244d75),shirtLight=mat(0x3978a6),pants=mat(0x172b43),shoe=mat(0x101a27),white=mat(0xf2f4ed),black=mat(0x17202c),iris=mat(0x263e54),gold=mat(0xe8bd61,.35,.45),chalk=mat(0xeff5e8,.45),joint=mat(0xc88e6d);
  const room=new T.Group();scene.add(room);
  const wallMat=new T.MeshStandardMaterial({color:0x263d50,roughness:.95,transparent:true,opacity:.34});
  const floorMat=new T.MeshStandardMaterial({color:0x34414b,roughness:.96});
  const ceilingMat=new T.MeshStandardMaterial({color:0x1c2d3d,roughness:1,transparent:true,opacity:.22});
  const floor= new T.Mesh(new T.PlaneGeometry(18,12),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(0,-.06,-1.2);room.add(floor);
  const leftWall=new T.Mesh(new T.PlaneGeometry(12,5),wallMat);leftWall.position.set(-5.5,2.2,-2.8);leftWall.rotation.y=Math.PI/2;room.add(leftWall);
  const rightWall=new T.Mesh(new T.PlaneGeometry(12,5),wallMat);rightWall.position.set(5.5,2.2,-2.8);rightWall.rotation.y=-Math.PI/2;room.add(rightWall);
  const ceiling=new T.Mesh(new T.PlaneGeometry(12,12),ceilingMat);ceiling.rotation.x=Math.PI/2;ceiling.position.set(0,4.8,-1.2);room.add(ceiling);
  for(let k=-2;k<=2;k++){const beam=new T.Mesh(new T.BoxGeometry(.07,.08,10),mat(0x6d7c86));beam.position.set(k*2.2,4.55,-1.2);room.add(beam)}
  const teacher=new T.Group();scene.add(teacher);
  function mesh(parent,geo,material,pos,scale){const o=new T.Mesh(geo,material);o.position.set(...pos);if(scale)o.scale.set(...scale);parent.add(o);return o}
  function sphere(parent,material,pos,scale){return mesh(parent,new T.SphereGeometry(1,24,18),material,pos,scale)}
  const legs=[];
  for(const side of [-1,1]){
   const hip=new T.Group();hip.position.set(side*.22,1.0,0);teacher.add(hip);
   sphere(hip,pants,[0,-.34,0],[.19,.56,.22]);
   sphere(hip,shoe,[0,-.82,.12],[.22,.13,.38]);
   legs.push({hip,side});
  }
  sphere(teacher,shirt,[0,1.72,0],[.53,.77,.31]);
  mesh(teacher,new T.BoxGeometry(.38,.48,.035),shirtLight,[0,1.83,.30]);
  const collar=mesh(teacher,new T.ConeGeometry(.18,.25,4),white,[0,2.27,.12]);collar.rotation.z=Math.PI;
  mesh(teacher,new T.BoxGeometry(.045,.67,.035),gold,[0,1.72,.326]);
  mesh(teacher,new T.CylinderGeometry(.13,.15,.25,18),skin,[0,2.47,0]);
  const headGroup=new T.Group();headGroup.position.set(0,2.94,0);teacher.add(headGroup);
  sphere(headGroup,skin,[0,0,.015],[.43,.53,.36]);
  sphere(headGroup,hair,[0,.33,-.015],[.44,.27,.37]);
  sphere(headGroup,hair,[-.29,.14,.04],[.16,.27,.32]);
  sphere(headGroup,hair,[.29,.14,.04],[.16,.27,.32]);
  for(const x of [-.16,.16]){
   sphere(headGroup,white,[x,.05,.333],[.085,.105,.045]);
   sphere(headGroup,iris,[x,.05,.374],[.042,.055,.022]);
   sphere(headGroup,black,[x,.05,.392],[.019,.03,.012]);
   const brow=mesh(headGroup,new T.BoxGeometry(.14,.035,.035),hair,[x,.20,.34]);brow.rotation.z=x<0?-.12:.12;
  }
  sphere(headGroup,skinLight,[0,-.08,.39],[.075,.11,.075]);
  const smile=mesh(headGroup,new T.TorusGeometry(.095,.014,8,20,Math.PI),black,[0,-.17,.34]);smile.rotation.z=Math.PI;
  const jaw=sphere(headGroup,skinLight,[0,-.175,.325],[.085,.025,.025]);
  function makeArm(side,writing){
   const shoulder=new T.Group();shoulder.position.set(side*.48,2.13,0);teacher.add(shoulder);
   sphere(shoulder,shirtLight,[0,-.28,0],[.17,.38,.18]);
   sphere(shoulder,joint,[0,-.55,.02],[.135,.14,.14]);
   const elbow=new T.Group();elbow.position.set(0,-.55,.02);shoulder.add(elbow);
   sphere(elbow,skinLight,[0,-.035,.02],[.12,.12,.12]);
   sphere(elbow,shirt,[0,-.20,0],[.13,.28,.14]);
   sphere(elbow,skinLight,[0,-.43,.08],[.14,.16,.13]);
   for(let k=0;k<4;k++)sphere(elbow,skin,[((k-1.5)*.055),-.53,.17],[.035,.10,.045]);
   if(writing){
    const pen=mesh(elbow,new T.CylinderGeometry(.025,.018,.72,10),gold,[.09,-.48,.27]);pen.rotation.z=-.55;
    const point=mesh(elbow,new T.ConeGeometry(.025,.12,10),chalk,[.28,-.82,.27]);point.rotation.z=-.55;
   }
   return {shoulder,elbow};
  }
  const rightArm=makeArm(1,true),leftArm=makeArm(-1,false);
  teacher.scale.setScalar(.92);
  let teacherBaseX=0;
  function resize(){
   const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   const halfWidth=Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.position.z*camera.aspect;
   teacherBaseX=-halfWidth+.93;
   teacher.position.set(teacherBaseX,.02,0);
  }
  
resize();window.addEventListener('resize',resize);

let t=0,lastFrame=0;

function frame(now=performance.now()){
  requestAnimationFrame(frame);

  const dt=lastFrame ? Math.min((now-lastFrame)/1000,.05) : .016;
  lastFrame=now;
  t+=dt;

  const mode=window.__voltageTeacherMode||'idle';
  const writing=mode==='writing';
  const talking=mode==='explaining';
  const walking=mode==='moving';

  const penProgress=Math.max(0,Math.min(1,
    Number(window.__voltagePenProgress||0)
  ));

  const blend=1-Math.exp(-7.5*dt);
  const ease=(obj,axis,value,speed=8)=>{
    obj.rotation[axis]+=(value-obj.rotation[axis])*
      (1-Math.exp(-speed*dt));
  };

  // انتقال حقيقي وناعم بين مكان الوقوف ومكان الكتابة
  const boardOffset=Math.min(.62,Math.max(.28,camera.aspect*.28));
  const targetX=teacherBaseX+((walking||writing)?boardOffset:0);

  teacher.position.x+=(targetX-teacher.position.x)*blend;

  const bob=walking
    ? Math.abs(Math.sin(t*7))*.055
    : .015+Math.sin(t*1.8)*.012;

  teacher.position.y+=(bob-teacher.position.y)*blend;

  // اتجاه الجسم
  const bodyTurn=writing?.48:walking?.32:talking?.015:0;
  ease(teacher,'rotation','rotation',1);
  teacher.rotation.y+=(bodyTurn+Math.sin(t*1.1)*.018-
    teacher.rotation.y)*blend;

  const bodyLean=walking
    ? Math.sin(t*7)*.035
    : writing?-.025:talking?Math.sin(t*2)*.012:0;

  teacher.rotation.z+=(bodyLean-teacher.rotation.z)*blend;

  // حركة الرأس والنظر
  const headTurn=writing?.24:walking?.18:
    talking?Math.sin(t*1.5)*.075:Math.sin(t*.65)*.025;

  headGroup.rotation.y+=(headTurn-headGroup.rotation.y)*blend;

  const headNod=writing?-.045:
    talking?Math.sin(t*2.8)*.035:Math.sin(t*1.2)*.012;

  headGroup.rotation.x+=(headNod-headGroup.rotation.x)*blend;

  // خطوات المشي
  legs.forEach((leg,i)=>{
    const phase=t*7+i*Math.PI;

    const step=walking?Math.sin(phase)*.38:
      writing?Math.sin(t*2+i*Math.PI)*.018:
      Math.sin(t*1.5+i*Math.PI)*.025;

    const sway=walking?Math.sin(phase)*.055:
      Math.sin(t*1.2+i*Math.PI)*.012;

    leg.hip.rotation.x+=(step-leg.hip.rotation.x)*blend;
    leg.hip.rotation.z+=(sway-leg.hip.rotation.z)*blend;
  });

  // الفم مرتبط بحالة الصوت الفعلية
  const speech=window.speechSynthesis;
  const speaking=!!(
    (speech&&speech.speaking&&!speech.paused) ||
    window.__voltageNativeSpeaking
);
  const mouthTarget=speaking
    ? .025+Math.abs(Math.sin(t*17))* .055
    : .018;

  jaw.scale.y+=(mouthTarget-jaw.scale.y)*
    (1-Math.exp(-16*dt));

  // الذراع اليمنى: القلم والكتابة
  let rightZ,rightY,rightX,elbowZ,elbowX;

  if(writing){
    rightZ=.98+Math.sin(t*5)*.035;
    rightY=-.12+(penProgress-.5)*.42;
    rightX=-.24;
    elbowZ=-.32+Math.sin(t*7)*.045;
    elbowX=-.16+Math.sin(t*5)*.025;
  }else if(talking){
    rightZ=.24+Math.sin(t*3.2)*.22;
    rightY=.04;
    rightX=-.08;
    elbowZ=-.34+Math.sin(t*2.5)*.13;
    elbowX=-.08;
  }else if(walking){
    rightZ=.12+Math.sin(t*7)*.12;
    rightY=0;
    rightX=0;
    elbowZ=-.18;
    elbowX=0;
  }else{
    rightZ=.08+Math.sin(t*1.1)*.025;
    rightY=0;
    rightX=0;
    elbowZ=-.12;
    elbowX=0;
  }

  ease(rightArm.shoulder,'z',rightZ,10);
  ease(rightArm.shoulder,'y',rightY,8);
  ease(rightArm.shoulder,'x',rightX,8);
  ease(rightArm.elbow,'z',elbowZ,10);
  ease(rightArm.elbow,'x',elbowX,9);

  // الذراع اليسرى: إيماءات الشرح والمشي
  const leftZ=talking
    ? -.22+Math.sin(t*3.1)*.24
    : walking
      ? -.08+Math.sin(t*7+Math.PI)*.14
      : writing
        ? -.10+Math.sin(t*2)*.025
        : -.12+Math.sin(t*.8)*.025;

  const leftX=talking?-.10:0;
  const leftElbow=talking
    ? -.20+Math.sin(t*2.5)*.10
    : walking?-.13:-.08;

  ease(leftArm.shoulder,'z',leftZ,9);
  ease(leftArm.shoulder,'x',leftX,8);
  ease(leftArm.elbow,'z',leftElbow,9);

  renderer.render(scene,camera);
}

frame();

 }catch(e){console.warn('3D teacher failed:',e);host.innerHTML='<div style="color:#ffd9a0;padding:12px">تعذر تشغيل المدرس ثلاثي الأبعاد. تأكدي من اتصال المكتبة أول مرة.</div>'}
}

async function runPrepCountdown(){
 const overlay=$('prepOverlay');if(!overlay)return;
 overlay.classList.remove('hide');
 const status=$('prepStatus');const count=$('prepCountdown');
 const messages=['بنرتّب الشرح على السبورة...','بنراجع ترتيب الأمثلة...','بنجهّز أسئلة الفهم...','ثواني ونبدأ يا بطلة...','الفصل جاهز!'];
 for(let n=5;n>=1;n--){count.textContent=n;status.textContent=messages[5-n]||messages[4];await new Promise(r=>setTimeout(r,700))}
 overlay.classList.add('hide');
}

async function enterImmersiveClass(){
    const scene = $('teachingScene');
    if (!scene) return;

    scene.classList.add('immersive');
    document.body.classList.add('class-immersive');

    if (window.VoltageAndroid) {
        window.VoltageAndroid.setLandscape();
    } else {
        try { await screen.orientation?.lock?.('landscape'); } catch(e) {}
    }

    setTimeout(() => window.dispatchEvent(new Event('resize')), 350);
}

function exitImmersiveClass(){
    $('teachingScene')?.classList.remove('immersive');
    document.body.classList.remove('class-immersive');

    if (window.VoltageAndroid) {
        window.VoltageAndroid.restoreOrientation();
    } else {
        try { screen.orientation?.unlock?.(); } catch(e) {}
    }

    setTimeout(() => window.dispatchEvent(new Event('resize')), 350);
}

updateExamLevel();checkStatus();setTimeout(initRobot,250);

/* VOLTAGE EDU AI 3 — REAL LESSON PREPARATION MONITOR */
(() => {
  if (window.__voltagePrepMonitorInstalled) return;
  window.__voltagePrepMonitorInstalled = true;

  const style = document.createElement("style");
  style.textContent = `
    #voltagePrepMonitor {
      position: fixed;
      inset: 0;
      z-index: 999999;
      display: none;
      align-items: center;
      justify-content: center;
      background: rgba(3,10,20,.96);
      backdrop-filter: blur(12px);
      color: white;
      font-family: inherit;
      padding: 20px;
    }
    #voltagePrepMonitor.active { display:flex; }
    .vpm-card {
      width: min(440px, 100%);
      text-align:center;
      padding:30px 22px;
      border:1px solid #315a7c;
      border-radius:22px;
      background:linear-gradient(145deg,#142b43,#091725);
      box-shadow:0 20px 70px #0009;
    }
    .vpm-spinner {
      width:48px;height:48px;
      border:4px solid #29445d;
      border-top-color:#55d8ff;
      border-radius:50%;
      margin:0 auto 20px;
      animation:vpmSpin .8s linear infinite;
    }
    @keyframes vpmSpin { to { transform:rotate(360deg); } }
    .vpm-title {font-size:23px;font-weight:800;margin-bottom:10px}
    .vpm-status {color:#b8d0e5;font-size:14px;min-height:25px}
    .vpm-time {
      font-size:48px;font-weight:900;
      color:#69dcff;margin:20px 0;
      direction:ltr;font-variant-numeric:tabular-nums;
    }
    .vpm-track {
      height:7px;background:#253d55;
      border-radius:20px;overflow:hidden;margin:20px 0;
    }
    .vpm-track span {
      display:block;height:100%;width:35%;
      background:linear-gradient(90deg,#328bff,#62e5ff);
      border-radius:20px;
      animation:vpmPulse 1.8s ease-in-out infinite alternate;
    }
    @keyframes vpmPulse {
      from {transform:translateX(-35%);opacity:.65}
      to {transform:translateX(190%);opacity:1}
    }
    .vpm-note {font-size:12px;color:#91a9bd;line-height:1.8}
    .vpm-error {
      display:none;color:#ffaaaa;
      background:#6b202033;border:1px solid #a94d4d;
      border-radius:12px;padding:12px;margin-top:15px;
    }
    .vpm-close {
      display:none;margin-top:15px;
      padding:11px 22px;border:0;border-radius:10px;
      background:#315f87;color:white;font-weight:bold;
    }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "voltagePrepMonitor";
  overlay.innerHTML = `
    <div class="vpm-card">
      <div class="vpm-spinner" id="vpmSpinner"></div>
      <div class="vpm-title">المستر بيجهّز الحصة</div>
      <div class="vpm-status" id="vpmStatus">
        بنجهّز الشرح والأمثلة والأسئلة...
      </div>
      <div class="vpm-time" id="vpmTime">00:00</div>
      <div class="vpm-track"><span></span></div>
      <div class="vpm-note" id="vpmNote">
        الوقت المعروض هو وقت الانتظار الفعلي، وليس موعدًا تقديريًا لانتهاء التحضير.
      </div>
      <div class="vpm-error" id="vpmError"></div>
      <button class="vpm-close" id="vpmClose">إغلاق</button>
    </div>
  `;
  document.body.appendChild(overlay);

  const $ = id => document.getElementById(id);
  let startedAt = 0;
  let timer = null;
  let stageTimer = null;

  function showMonitor() {
    startedAt = Date.now();
    $("vpmTime").textContent = "00:00";
    $("vpmStatus").textContent = "بنجهّز الشرح والأمثلة والأسئلة...";
    $("vpmNote").textContent =
      "التحضير شغال. الوقت بيتحسب من بداية إرسال الطلب.";
    $("vpmError").style.display = "none";
    $("vpmClose").style.display = "none";
    $("vpmSpinner").style.display = "block";
    overlay.classList.add("active");

    clearInterval(timer);
    clearTimeout(stageTimer);

    timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
      const secs = String(seconds % 60).padStart(2, "0");
      $("vpmTime").textContent = `${mins}:${secs}`;

      if (seconds >= 120) {
        $("vpmStatus").textContent =
          "التحضير مستمر، وده أطول من المعتاد.";
        $("vpmNote").textContent =
          "لو الوقت بيزيد جدًا، ممكن يكون فيه بطء في الاتصال أو استجابة الذكاء الاصطناعي.";
      }
    }, 500);
  }

  function hideMonitor() {
    clearInterval(timer);
    clearTimeout(stageTimer);
    overlay.classList.remove("active");
  }

  function showError(message) {
    clearInterval(timer);
    $("vpmSpinner").style.display = "none";
    $("vpmStatus").textContent = "حصلت مشكلة أثناء تجهيز الحصة";
    $("vpmError").textContent =
      message || "تعذر إكمال الطلب. راجعي اتصال الإنترنت والسيرفر.";
    $("vpmError").style.display = "block";
    $("vpmClose").style.display = "inline-block";
  }

  $("vpmClose").addEventListener("click", hideMonitor);

  const originalFetch = window.fetch.bind(window);

  window.fetch = async function(input, init) {
    const url = typeof input === "string"
      ? input
      : (input && input.url) || "";

    const isLessonRequest =
      /\/api\/(lesson|teach|generate)/i.test(url);

    if (!isLessonRequest) {
      return originalFetch(input, init);
    }

    showMonitor();

    try {
      const response = await originalFetch(input, init);

      if (!response.ok) {
        showError("السيرفر رجّع خطأ رقم " + response.status);
        return response;
      }

      hideMonitor();
      return response;

    } catch (error) {
      showError(
        error && error.name === "AbortError"
          ? "تم إلغاء طلب التحضير."
          : "فشل الاتصال بالسيرفر: " +
            (error?.message || "خطأ غير معروف")
      );
      throw error;
    }
  };

  console.log("VOLTAGE preparation monitor installed");
})();
</script></body></html>"""

def start_server():
    port = int(os.getenv("PORT", "5000"))
    app.run(
        host="127.0.0.1",
        port=port,
        debug=False,
        use_reloader=False,
        threaded=True
    )

init_db()

if __name__ == "__main__":
    print("="*54)
    print("VOLTAGE EDU AI is starting...")
    print("Open http://127.0.0.1:5000 on this device. (VOLTAGE EDU AI v3.0)")
    print("AI configured:", bool(API_KEY))
    print("="*54)
    start_server()
