# -*- coding: utf-8 -*-
"""
VOLTAGE EDU AI v2 — Online Multiplayer, Social, Competitions, Teacher Applications & Moderation API
FadeHost-ready (pure Python stdlib + Flask + SQLite, zero fragile C-extensions).
"""
import base64
import hashlib
import hmac
import json
import os
import random
import re
import secrets
import sqlite3
import string
import time
from datetime import datetime
from pathlib import Path
from flask import Blueprint, Response, jsonify, request, send_file

online_bp = Blueprint("online_api", __name__)

_DATA_DIR = None
_AUDIO_DIR = None
_ADMIN_CHECK = None
_DB_PATH = None

ONLINE_TTL_SEC = 25  # players silent > 25s are dropped from active server list


def _now_iso():
    return datetime.now().isoformat(timespec="seconds")


def _now_ts():
    return time.time()


def _db():
    conn = sqlite3.connect(str(_DB_PATH), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def _hash_pw(password, salt=None):
    if not salt:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", str(password).encode("utf-8"), salt.encode("utf-8"), 120000)
    return f"{salt}${dk.hex()}"


def _verify_pw(password, stored):
    try:
        salt, hx = str(stored).split("$", 1)
        calc = hashlib.pbkdf2_hmac("sha256", str(password).encode("utf-8"), salt.encode("utf-8"), 120000).hex()
        return hmac.compare_digest(calc, hx)
    except Exception:
        return False


def _default_avatar(name="", gender="m"):
    return {
        "gender": "f" if str(gender).lower().startswith("f") else "m",
        "skin": "#e8b892",
        "hair": "short" if gender != "f" else "hijab",
        "hairColor": "#1f1916",
        "outfit": "hoodie",
        "outfitColor": "#0ea5e9",
        "pantsColor": "#1e293b",
        "glasses": False,
        "hat": False,
        "badge": "student",
    }


def _safe_avatar(av, gender="m"):
    base = _default_avatar("", gender)
    if isinstance(av, dict):
        for k in base:
            if k in av:
                v = av[k]
                if isinstance(base[k], bool):
                    base[k] = bool(v)
                else:
                    base[k] = str(v)[:32]
    return base


def _detect_device(req):
    ua = (req.headers.get("User-Agent") or "").lower()
    if any(k in ua for k in ("android", "iphone", "ipad", "mobile", "wv")):
        return "phone"
    return "pc"


def init_online(app, data_dir: Path, admin_check_fn):
    global _DATA_DIR, _AUDIO_DIR, _ADMIN_CHECK, _DB_PATH
    _DATA_DIR = Path(data_dir)
    _DATA_DIR.mkdir(parents=True, exist_ok=True)
    _AUDIO_DIR = _DATA_DIR / "online_audio"
    _AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    _ADMIN_CHECK = admin_check_fn
    _DB_PATH = _DATA_DIR / "voltage_online.db"

    with _db() as c:
        c.executescript("""
            CREATE TABLE IF NOT EXISTS online_users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                username TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                provider TEXT DEFAULT 'email',
                role TEXT DEFAULT 'student',
                avatar_json TEXT DEFAULT '{}',
                device TEXT DEFAULT 'phone',
                xp INTEGER DEFAULT 0,
                streak INTEGER DEFAULT 0,
                wins INTEGER DEFAULT 0,
                banned INTEGER DEFAULT 0,
                ban_reason TEXT DEFAULT '',
                last_seen REAL DEFAULT 0,
                classes_joined INTEGER DEFAULT 0,
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at REAL NOT NULL
            );
            CREATE TABLE IF NOT EXISTS online_warnings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                message TEXT NOT NULL,
                seen INTEGER DEFAULT 0,
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_friends (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_a INTEGER NOT NULL,
                user_b INTEGER NOT NULL,
                status TEXT DEFAULT 'pending',
                created_at TEXT DEFAULT '',
                UNIQUE(user_a, user_b)
            );
            CREATE TABLE IF NOT EXISTS online_dms (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sender_id INTEGER NOT NULL,
                receiver_id INTEGER NOT NULL,
                body TEXT NOT NULL,
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_servers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                teacher_name TEXT NOT NULL,
                subject TEXT NOT NULL,
                owner_id INTEGER NOT NULL,
                max_students INTEGER DEFAULT 20,
                is_public INTEGER DEFAULT 1,
                board_text TEXT DEFAULT '',
                teacher_action TEXT DEFAULT '',
                teacher_action_ts REAL DEFAULT 0,
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_server_members (
                server_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                x REAL DEFAULT 0,
                y REAL DEFAULT 0,
                z REAL DEFAULT 0,
                yaw REAL DEFAULT 0,
                jumping INTEGER DEFAULT 0,
                sitting INTEGER DEFAULT 0,
                walking INTEGER DEFAULT 0,
                writing INTEGER DEFAULT 0,
                device TEXT DEFAULT 'phone',
                kicked INTEGER DEFAULT 0,
                last_msg TEXT DEFAULT '',
                last_msg_ts REAL DEFAULT 0,
                last_seen REAL DEFAULT 0,
                PRIMARY KEY (server_id, user_id)
            );
            CREATE TABLE IF NOT EXISTS online_class_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                server_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                username TEXT DEFAULT '',
                kind TEXT DEFAULT 'tts',
                body TEXT DEFAULT '',
                audio_file TEXT DEFAULT '',
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_teacher_apps (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                display_name TEXT NOT NULL,
                subject TEXT NOT NULL,
                bio TEXT DEFAULT '',
                audio_file TEXT DEFAULT '',
                status TEXT DEFAULT 'pending',
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_teacher_app_msgs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                app_id INTEGER NOT NULL,
                sender_role TEXT NOT NULL,
                sender_name TEXT DEFAULT '',
                body TEXT NOT NULL,
                created_at TEXT DEFAULT ''
            );
            CREATE TABLE IF NOT EXISTS online_quiz_scores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                subject TEXT DEFAULT 'general',
                score INTEGER DEFAULT 0,
                created_at TEXT DEFAULT ''
            );
        """)
    app.register_blueprint(online_bp)
    app.after_request(_allow_online_cors)


# Lets an app running elsewhere (local install) use online mode on this server.
# Token header auth only (no cookies); admin routes are not included.
_CORS_PATHS = ("/api/online/", "/api/tts", "/api/chat", "/api/explain")


def _allow_online_cors(resp):
    if request.path.startswith(_CORS_PATHS):
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type, X-Auth-Token, X-Device-Type, Authorization"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return resp


def _get_token():
    auth = request.headers.get("Authorization") or ""
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return (request.headers.get("X-Auth-Token") or request.args.get("token") or "").strip()


def _current_user(require=False):
    tok = _get_token()
    if not tok:
        return None
    with _db() as c:
        row = c.execute(
            """SELECT u.* FROM online_sessions s
               JOIN online_users u ON u.id = s.user_id
               WHERE s.token = ?""",
            (tok,),
        ).fetchone()
        if not row:
            return None
        dev = request.headers.get("X-Device-Type") or _detect_device(request)
        if dev not in ("phone", "pc"):
            dev = _detect_device(request)
        c.execute("UPDATE online_users SET last_seen=?, device=? WHERE id=?", (_now_ts(), dev, row["id"]))
        return dict(row)


def _public_user(u):
    if not u:
        return None
    try:
        av = json.loads(u.get("avatar_json") or "{}")
    except Exception:
        av = _default_avatar()
    return {
        "id": u["id"],
        "username": u["username"],
        "role": u.get("role") or "student",
        "device": u.get("device") or "phone",
        "avatar": av,
        "xp": int(u.get("xp") or 0),
        "streak": int(u.get("streak") or 0),
        "wins": int(u.get("wins") or 0),
        "online": (_now_ts() - float(u.get("last_seen") or 0)) < 60,
        "classes_joined": int(u.get("classes_joined") or 0),
    }


def _make_session(user_id):
    tok = secrets.token_urlsafe(32)
    with _db() as c:
        c.execute("INSERT INTO online_sessions(token, user_id, created_at) VALUES(?,?,?)", (tok, user_id, _now_ts()))
    return tok


def _gen_code():
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "VLT-" + "".join(random.choice(chars) for _ in range(4))


# ── OAuth Config & Real Discord OAuth2 Flow ──
def _discord_redirect_uri():
    return os.getenv("DISCORD_REDIRECT_URI", "").strip() or f"{request.host_url.rstrip('/')}/api/online/oauth/discord/callback"


@online_bp.get("/api/online/oauth/config")
def oauth_config():
    return jsonify(
        ok=True,
        discord_enabled=bool(os.getenv("DISCORD_CLIENT_ID", "").strip() and os.getenv("DISCORD_CLIENT_SECRET", "").strip()),
        discord_redirect=_discord_redirect_uri(),
        domain=request.host_url.rstrip("/"),
    )


@online_bp.get("/api/online/oauth/discord/start")
def oauth_discord_start():
    from urllib.parse import urlencode
    from flask import redirect
    cid = os.getenv("DISCORD_CLIENT_ID", "").strip()
    csec = os.getenv("DISCORD_CLIENT_SECRET", "").strip()
    if not cid or not csec:
        return jsonify(ok=False, error="DISCORD_CLIENT_ID و DISCORD_CLIENT_SECRET مش متضافين على السيرفر لسه."), 400
    params = urlencode({
        "client_id": cid,
        "redirect_uri": _discord_redirect_uri(),
        "response_type": "code",
        "scope": "identify email",
        "prompt": "none",
    })
    return redirect(f"https://discord.com/api/oauth2/authorize?{params}")


@online_bp.get("/api/online/oauth/discord/callback")
def oauth_discord_callback():
    from urllib.parse import quote
    from flask import redirect
    import urllib.request, urllib.parse
    code = (request.args.get("code") or "").strip()
    if not code:
        return redirect("/?discord_error=missing_code")
    cid = os.getenv("DISCORD_CLIENT_ID", "").strip()
    csec = os.getenv("DISCORD_CLIENT_SECRET", "").strip()
    if not cid or not csec:
        return redirect("/?discord_error=not_configured")
    try:
        body = urllib.parse.urlencode({
            "client_id": cid,
            "client_secret": csec,
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": _discord_redirect_uri(),
        }).encode("utf-8")
        req = urllib.request.Request(
            "https://discord.com/api/oauth2/token",
            data=body,
            headers={"Content-Type": "application/x-www-form-urlencoded", "User-Agent": "VOLTAGE-EDU-AI/2.0"},
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            tok_data = json.loads(resp.read().decode("utf-8"))
        access_tok = tok_data.get("access_token")
        if not access_tok:
            return redirect("/?discord_error=no_token")
        ureq = urllib.request.Request(
            "https://discord.com/api/users/@me",
            headers={"Authorization": f"Bearer {access_tok}", "User-Agent": "VOLTAGE-EDU-AI/2.0"},
        )
        with urllib.request.urlopen(ureq, timeout=12) as uresp:
            du = json.loads(uresp.read().decode("utf-8"))
        did = str(du.get("id") or "")
        email = (du.get("email") or f"discord_{did}@discord.local").strip().lower()
        username = (du.get("global_name") or du.get("username") or f"player_{did[-4:]}").strip()[:32]
        dev = _detect_device(request)
        with _db() as c:
            row = c.execute("SELECT * FROM online_users WHERE email=?", (email,)).fetchone()
            if row:
                uid = row["id"]
                username = row["username"] or username
                c.execute("UPDATE online_users SET last_seen=?, device=?, provider='discord' WHERE id=?", (_now_ts(), dev, uid))
            else:
                av = json.dumps(_default_avatar(), ensure_ascii=False)
                cur = c.execute(
                    """INSERT INTO online_users(email, username, password_hash, provider, role, avatar_json, device, last_seen, created_at)
                       VALUES(?,?,?,?,?,?,?,?,?)""",
                    (email, username, _hash_pw(secrets.token_hex(16)), "discord", "student", av, dev, _now_ts(), _now_iso()),
                )
                uid = cur.lastrowid
        session_tok = _make_session(uid)
        return redirect(f"/?discord_token={quote(session_tok)}&discord_user={quote(username)}")
    except Exception as _de:
        print(f"[DISCORD OAUTH ERROR] {_de}", flush=True)
        return redirect("/?discord_error=oauth_failed")


# ── Auth: Register / Login / Social Placeholder / Me ──
@online_bp.post("/api/online/register")
def register():
    d = request.get_json(silent=True) or {}
    email = str(d.get("email") or "").strip().lower()
    username = str(d.get("username") or "").strip()[:32]
    password = str(d.get("password") or "")
    provider = str(d.get("provider") or "email").strip().lower()
    if provider not in ("email", "google", "discord"):
        provider = "email"
    if not email or "@" not in email:
        return jsonify(ok=False, error="اكتب بريد إلكتروني صحيح."), 400
    if len(username) < 2:
        return jsonify(ok=False, error="اكتب اسم عرض (حرفين على الأقل)."), 400
    if provider == "email" and len(password) < 4:
        return jsonify(ok=False, error="كلمة السر لازم 4 حروف أو أكثر."), 400
    if not password:
        password = secrets.token_hex(16)
    avatar = _safe_avatar(d.get("avatar"), d.get("gender") or "m")
    dev = str(d.get("device") or _detect_device(request))
    if dev not in ("phone", "pc"):
        dev = _detect_device(request)
    role = "admin" if (d.get("admin_key") and d.get("admin_key") == os.getenv("VOLTAGE_ADMIN_PASSWORD", "VOLTAGEMALEK7A7A512013")) else "student"
    try:
        with _db() as c:
            cur = c.execute(
                """INSERT INTO online_users(email, username, password_hash, provider, role, avatar_json, device, last_seen, created_at)
                   VALUES(?,?,?,?,?,?,?,?,?)""",
                (email, username, _hash_pw(password), provider, role, json.dumps(avatar, ensure_ascii=False), dev, _now_ts(), _now_iso()),
            )
            uid = cur.lastrowid
            u = dict(c.execute("SELECT * FROM online_users WHERE id=?", (uid,)).fetchone())
    except sqlite3.IntegrityError:
        return jsonify(ok=False, error="البريد ده متسجّل قبل كده، جرّب تسجيل الدخول."), 409
    tok = _make_session(uid)
    return jsonify(ok=True, token=tok, user=_public_user(u), warnings=[])


@online_bp.post("/api/online/login")
def login():
    d = request.get_json(silent=True) or {}
    email = str(d.get("email") or "").strip().lower()
    password = str(d.get("password") or "")
    if not email or not password:
        return jsonify(ok=False, error="اكتب البريد الإلكتروني وكلمة السر."), 400
    with _db() as c:
        row = c.execute("SELECT * FROM online_users WHERE email=?", (email,)).fetchone()
        if not row or not _verify_pw(password, row["password_hash"]):
            return jsonify(ok=False, error="البريد أو كلمة السر غير صحيحة."), 401
        if row["banned"]:
            return jsonify(ok=False, banned=True, error=f"حسابك محظور من الإدارة. {row['ban_reason'] or ''}".strip()), 403
        # Promote to admin if password matches admin key
        role = row["role"]
        if d.get("admin_key") == os.getenv("VOLTAGE_ADMIN_PASSWORD", "VOLTAGEMALEK7A7A512013") and role != "admin":
            role = "admin"
            c.execute("UPDATE online_users SET role='admin' WHERE id=?", (row["id"],))
        dev = str(d.get("device") or _detect_device(request))
        if dev not in ("phone", "pc"):
            dev = _detect_device(request)
        c.execute("UPDATE online_users SET last_seen=?, device=? WHERE id=?", (_now_ts(), dev, row["id"]))
        warns = [dict(w) for w in c.execute("SELECT id, message, created_at FROM online_warnings WHERE user_id=? AND seen=0 ORDER BY id DESC", (row["id"],)).fetchall()]
        u = dict(c.execute("SELECT * FROM online_users WHERE id=?", (row["id"],)).fetchone())
    tok = _make_session(u["id"])
    return jsonify(ok=True, token=tok, user=_public_user(u), warnings=warns)


@online_bp.get("/api/online/me")
def me():
    u = _current_user()
    if not u:
        return jsonify(ok=False, error="غير مسجّل دخول."), 401
    if u.get("banned"):
        return jsonify(ok=False, banned=True, error=f"حسابك محظور من الإدارة. {u.get('ban_reason') or ''}".strip()), 403
    with _db() as c:
        warns = [dict(w) for w in c.execute("SELECT id, message, created_at FROM online_warnings WHERE user_id=? AND seen=0 ORDER BY id DESC", (u["id"],)).fetchall()]
    return jsonify(ok=True, user=_public_user(u), warnings=warns)


@online_bp.post("/api/online/warnings/ack")
def ack_warnings():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    with _db() as c:
        c.execute("UPDATE online_warnings SET seen=1 WHERE user_id=?", (u["id"],))
    return jsonify(ok=True)


@online_bp.post("/api/online/avatar")
def save_avatar():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    d = request.get_json(silent=True) or {}
    username = str(d.get("username") or u["username"]).strip()[:32] or u["username"]
    av = _safe_avatar(d.get("avatar"), (d.get("avatar") or {}).get("gender", "m"))
    with _db() as c:
        c.execute("UPDATE online_users SET avatar_json=?, username=? WHERE id=?", (json.dumps(av, ensure_ascii=False), username, u["id"]))
        u2 = dict(c.execute("SELECT * FROM online_users WHERE id=?", (u["id"],)).fetchone())
    return jsonify(ok=True, user=_public_user(u2))


# ── Leaderboard & Quiz Competitions ──
@online_bp.get("/api/online/leaderboard")
def leaderboard():
    with _db() as c:
        rows = c.execute(
            "SELECT * FROM online_users WHERE banned=0 ORDER BY xp DESC, wins DESC, id ASC LIMIT 50"
        ).fetchall()
    return jsonify(ok=True, leaders=[_public_user(dict(r)) for r in rows])


@online_bp.post("/api/online/score")
def add_score():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    d = request.get_json(silent=True) or {}
    pts = max(0, min(int(d.get("points") or 0), 500))
    won = 1 if d.get("won") else 0
    subj = str(d.get("subject") or "general")[:40]
    with _db() as c:
        c.execute("INSERT INTO online_quiz_scores(user_id, subject, score, created_at) VALUES(?,?,?,?)", (u["id"], subj, pts, _now_iso()))
        c.execute("UPDATE online_users SET xp=xp+?, wins=wins+?, streak=streak+1 WHERE id=?", (pts, won, u["id"]))
        u2 = dict(c.execute("SELECT * FROM online_users WHERE id=?", (u["id"],)).fetchone())
    return jsonify(ok=True, user=_public_user(u2))


# ── Friends & Search ──
@online_bp.get("/api/online/users/search")
def search_users():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    q = str(request.args.get("q") or "").strip()[:40]
    with _db() as c:
        if q:
            rows = c.execute("SELECT * FROM online_users WHERE id!=? AND banned=0 AND username LIKE ? LIMIT 25", (u["id"], f"%{q}%")).fetchall()
        else:
            rows = c.execute("SELECT * FROM online_users WHERE id!=? AND banned=0 ORDER BY last_seen DESC LIMIT 25", (u["id"],)).fetchall()
    return jsonify(ok=True, users=[_public_user(dict(r)) for r in rows])


@online_bp.get("/api/online/friends")
def list_friends():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    with _db() as c:
        rows = c.execute(
            """SELECT f.id as rel_id, f.status, f.user_a, f.user_b, u.*
               FROM online_friends f
               JOIN online_users u ON u.id = CASE WHEN f.user_a=? THEN f.user_b ELSE f.user_a END
               WHERE f.user_a=? OR f.user_b=?
               ORDER BY f.id DESC""",
            (u["id"], u["id"], u["id"]),
        ).fetchall()
    friends, incoming, outgoing = [], [], []
    for r in rows:
        d = dict(r)
        pu = _public_user(d)
        pu["rel_id"] = d["rel_id"]
        if d["status"] == "accepted":
            friends.append(pu)
        elif d["user_b"] == u["id"]:
            incoming.append(pu)
        else:
            outgoing.append(pu)
    return jsonify(ok=True, friends=friends, incoming=incoming, outgoing=outgoing)


@online_bp.post("/api/online/friends/add")
def add_friend():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    d = request.get_json(silent=True) or {}
    target = int(d.get("user_id") or 0)
    if not target or target == u["id"]:
        return jsonify(ok=False, error="اختيار غير صحيح."), 400
    with _db() as c:
        ex = c.execute("SELECT * FROM online_friends WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)", (u["id"], target, target, u["id"])).fetchone()
        if ex:
            if ex["status"] == "pending" and ex["user_b"] == u["id"]:
                c.execute("UPDATE online_friends SET status='accepted' WHERE id=?", (ex["id"],))
                return jsonify(ok=True, status="accepted")
            return jsonify(ok=True, status=ex["status"])
        c.execute("INSERT INTO online_friends(user_a, user_b, status, created_at) VALUES(?,?, 'pending', ?)", (u["id"], target, _now_iso()))
    return jsonify(ok=True, status="pending")


@online_bp.post("/api/online/friends/accept")
def accept_friend():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    rel_id = int((request.get_json(silent=True) or {}).get("rel_id") or 0)
    with _db() as c:
        c.execute("UPDATE online_friends SET status='accepted' WHERE id=? AND user_b=?", (rel_id, u["id"]))
    return jsonify(ok=True)


# ── Direct Messages (Friend Chat) ──
@online_bp.get("/api/online/dm/<int:other_id>")
def get_dm(other_id):
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    with _db() as c:
        rows = c.execute(
            """SELECT d.*, u.username as sender_name
               FROM online_dms d JOIN online_users u ON u.id=d.sender_id
               WHERE (d.sender_id=? AND d.receiver_id=?) OR (d.sender_id=? AND d.receiver_id=?)
               ORDER BY d.id ASC LIMIT 120""",
            (u["id"], other_id, other_id, u["id"]),
        ).fetchall()
    return jsonify(ok=True, messages=[dict(r) for r in rows])


@online_bp.post("/api/online/dm/<int:other_id>")
def send_dm(other_id):
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    body = str((request.get_json(silent=True) or {}).get("body") or "").strip()[:500]
    if not body:
        return jsonify(ok=False, error="الرسالة فاضية."), 400
    with _db() as c:
        c.execute("INSERT INTO online_dms(sender_id, receiver_id, body, created_at) VALUES(?,?,?,?)", (u["id"], other_id, body, _now_iso()))
    return jsonify(ok=True)


# ── Servers / Live VOLTAGE Center Classrooms ──
@online_bp.get("/api/online/servers")
def list_servers():
    now = _now_ts()
    with _db() as c:
        rows = c.execute("SELECT * FROM online_servers WHERE is_public=1 ORDER BY id DESC LIMIT 40").fetchall()
        out = []
        for s in rows:
            cnt = c.execute(
                "SELECT COUNT(*) n FROM online_server_members WHERE server_id=? AND kicked=0 AND last_seen>?",
                (s["id"], now - ONLINE_TTL_SEC),
            ).fetchone()["n"]
            d = dict(s)
            d["active_count"] = cnt
            out.append(d)
    return jsonify(ok=True, servers=out)


@online_bp.post("/api/online/servers")
def create_server():
    u = _current_user()
    if not u:
        return jsonify(ok=False, error="سجّل دخول الأول."), 401
    d = request.get_json(silent=True) or {}
    name = str(d.get("name") or f"حصة {u['username']}").strip()[:60]
    teacher_name = str(d.get("teacher_name") or (u["username"] if u["role"] == "teacher" else "مستر شاكوش")).strip()[:40]
    subject = str(d.get("subject") or "عربي").strip()[:30]
    max_s = max(2, min(int(d.get("max_students") or 20), 100))
    is_pub = 0 if str(d.get("visibility") or "public").lower() == "private" else 1
    code = _gen_code()
    with _db() as c:
        for _ in range(5):
            if not c.execute("SELECT 1 FROM online_servers WHERE code=?", (code,)).fetchone():
                break
            code = _gen_code()
        cur = c.execute(
            """INSERT INTO online_servers(code, name, teacher_name, subject, owner_id, max_students, is_public, board_text, created_at)
               VALUES(?,?,?,?,?,?,?,?,?)""",
            (code, name, teacher_name, subject, u["id"], max_s, is_pub, f"أهلاً بكم في {name}\nالمادة: {subject}\nالمدرس: {teacher_name}", _now_iso()),
        )
        sid = cur.lastrowid
        srv = dict(c.execute("SELECT * FROM online_servers WHERE id=?", (sid,)).fetchone())
    return jsonify(ok=True, server=srv)


@online_bp.post("/api/online/servers/join")
def join_server():
    u = _current_user()
    if not u:
        return jsonify(ok=False, error="سجّل دخول الأول."), 401
    if u.get("banned"):
        return jsonify(ok=False, banned=True, error="حسابك محظور."), 403
    d = request.get_json(silent=True) or {}
    sid = int(d.get("server_id") or 0)
    code = str(d.get("code") or "").strip().upper()
    with _db() as c:
        srv = c.execute("SELECT * FROM online_servers WHERE id=?", (sid,)).fetchone() if sid else c.execute("SELECT * FROM online_servers WHERE UPPER(code)=?", (code,)).fetchone()
        if not srv:
            return jsonify(ok=False, error="السيرفر ده مش موجود."), 404
        cnt = c.execute("SELECT COUNT(*) n FROM online_server_members WHERE server_id=? AND kicked=0 AND last_seen>?", (srv["id"], _now_ts() - ONLINE_TTL_SEC)).fetchone()["n"]
        if cnt >= srv["max_students"]:
            return jsonify(ok=False, error="الحصة مكتملة العدد!"), 400
        c.execute(
            """INSERT INTO online_server_members(server_id, user_id, x, y, z, yaw, device, kicked, last_seen)
               VALUES(?,?, 0, 0, 4.8, 3.14, ?, 0, ?)
               ON CONFLICT(server_id, user_id) DO UPDATE SET kicked=0, last_seen=excluded.last_seen, device=excluded.device""",
            (srv["id"], u["id"], u.get("device") or "phone", _now_ts()),
        )
        c.execute("UPDATE online_users SET classes_joined=classes_joined+1 WHERE id=?", (u["id"],))
    return jsonify(ok=True, server=dict(srv))


@online_bp.post("/api/online/servers/<int:sid>/sync")
def sync_server(sid):
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    d = request.get_json(silent=True) or {}
    now = _now_ts()
    with _db() as c:
        srv = c.execute("SELECT * FROM online_servers WHERE id=?", (sid,)).fetchone()
        if not srv:
            return jsonify(ok=False, error="server gone"), 404
        mem = c.execute("SELECT kicked FROM online_server_members WHERE server_id=? AND user_id=?", (sid, u["id"])).fetchone()
        if mem and mem["kicked"]:
            return jsonify(ok=False, kicked=True, error="تم طردك من الحصة!"), 403
        # Update self position/state
        msg_txt = str(d.get("say") or "").strip()[:240]
        msg_ts = now if msg_txt else None
        c.execute(
            """INSERT INTO online_server_members(server_id, user_id, x, y, z, yaw, jumping, sitting, walking, writing, device, last_seen, last_msg, last_msg_ts)
               VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)
               ON CONFLICT(server_id, user_id) DO UPDATE SET
                 x=excluded.x, y=excluded.y, z=excluded.z, yaw=excluded.yaw,
                 jumping=excluded.jumping, sitting=excluded.sitting, walking=excluded.walking, writing=excluded.writing,
                 device=excluded.device, last_seen=excluded.last_seen,
                 last_msg=CASE WHEN excluded.last_msg!='' THEN excluded.last_msg ELSE online_server_members.last_msg END,
                 last_msg_ts=CASE WHEN excluded.last_msg!='' THEN excluded.last_msg_ts ELSE online_server_members.last_msg_ts END""",
            (
                sid, u["id"],
                float(d.get("x") or 0), float(d.get("y") or 0), float(d.get("z") or 0), float(d.get("yaw") or 0),
                1 if d.get("jumping") else 0, 1 if d.get("sitting") else 0,
                1 if d.get("walking") else 0, 1 if d.get("writing") else 0,
                str(d.get("device") or u.get("device") or "phone"), now, msg_txt, msg_ts or 0,
            ),
        )
        # Log spoken message for Admin moderation
        if msg_txt:
            c.execute(
                "INSERT INTO online_class_logs(server_id, user_id, username, kind, body, created_at) VALUES(?,?,?, 'tts', ?, ?)",
                (sid, u["id"], u["username"], msg_txt, _now_iso()),
            )
        # Board update (only teacher, server owner, or admin)
        if "board_text" in d and (u["role"] in ("admin", "teacher") or u["id"] == srv["owner_id"]):
            bt = str(d.get("board_text") or "")[:1500]
            c.execute("UPDATE online_servers SET board_text=? WHERE id=?", (bt, sid))
        # Teacher action (stick warn / scold)
        if d.get("teacher_action") and (u["role"] in ("admin", "teacher") or u["id"] == srv["owner_id"]):
            c.execute("UPDATE online_servers SET teacher_action=?, teacher_action_ts=? WHERE id=?", (str(d["teacher_action"])[:120], now, sid))
        # Kick action (admin, teacher, or owner)
        if d.get("kick_user_id") and (u["role"] in ("admin", "teacher") or u["id"] == srv["owner_id"]):
            kid = int(d["kick_user_id"])
            c.execute("UPDATE online_server_members SET kicked=1 WHERE server_id=? AND user_id=?", (sid, kid))
        # Fetch active roster
        rows = c.execute(
            """SELECT m.*, u.username, u.role, u.avatar_json
               FROM online_server_members m
               JOIN online_users u ON u.id=m.user_id
               WHERE m.server_id=? AND m.kicked=0 AND m.last_seen>?""",
            (sid, now - ONLINE_TTL_SEC),
        ).fetchall()
        members = []
        for r in rows:
            rd = dict(r)
            try:
                av = json.loads(rd.pop("avatar_json") or "{}")
            except Exception:
                av = _default_avatar()
            rd["avatar"] = av
            members.append(rd)
        srv2 = dict(c.execute("SELECT id, code, name, teacher_name, subject, owner_id, max_students, is_public, board_text, teacher_action, teacher_action_ts FROM online_servers WHERE id=?", (sid,)).fetchone())
    return jsonify(ok=True, server=srv2, members=members, ts=now)


@online_bp.post("/api/online/servers/<int:sid>/audio-log")
def upload_class_audio(sid):
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    note = str(request.form.get("note") or "")[:200]
    f = request.files.get("audio")
    fname = ""
    if f:
        ext = Path(f.filename or "clip.webm").suffix.lower()
        if ext not in (".webm", ".ogg", ".mp3", ".wav", ".m4a"):
            ext = ".webm"
        fname = f"cls_{sid}_{u['id']}_{int(_now_ts())}{ext}"
        f.save(str(_AUDIO_DIR / fname))
    with _db() as c:
        c.execute(
            "INSERT INTO online_class_logs(server_id, user_id, username, kind, body, audio_file, created_at) VALUES(?,?,?, 'audio', ?, ?, ?)",
            (sid, u["id"], u["username"], note or "تسجيل صوت داخل الحصة", fname, _now_iso()),
        )
    return jsonify(ok=True, file=fname)


@online_bp.get("/api/online/audio/<path:fname>")
def serve_online_audio(fname):
    safe = Path(fname).name
    p = _AUDIO_DIR / safe
    if not p.exists():
        return jsonify(error="not found"), 404
    return send_file(str(p))


# ── Teacher Applications (with voice recording + chat) ──
@online_bp.post("/api/online/teacher-apply")
def teacher_apply():
    u = _current_user()
    if not u:
        return jsonify(ok=False, error="سجّل دخول الأول."), 401
    display_name = str(request.form.get("display_name") or u["username"]).strip()[:50]
    subject = str(request.form.get("subject") or "عربي").strip()[:40]
    bio = str(request.form.get("bio") or "").strip()[:1000]
    f = request.files.get("audio")
    fname = ""
    if f:
        ext = Path(f.filename or "demo.webm").suffix.lower()
        if ext not in (".webm", ".ogg", ".mp3", ".wav", ".m4a"):
            ext = ".webm"
        fname = f"tapp_{u['id']}_{int(_now_ts())}{ext}"
        f.save(str(_AUDIO_DIR / fname))
    with _db() as c:
        cur = c.execute(
            """INSERT INTO online_teacher_apps(user_id, display_name, subject, bio, audio_file, status, created_at)
               VALUES(?,?,?,?,?, 'pending', ?)""",
            (u["id"], display_name, subject, bio, fname, _now_iso()),
        )
        aid = cur.lastrowid
    return jsonify(ok=True, app_id=aid)


@online_bp.get("/api/online/teacher-apps/mine")
def my_teacher_apps():
    u = _current_user()
    if not u:
        return jsonify(ok=False), 401
    with _db() as c:
        rows = [dict(r) for r in c.execute("SELECT * FROM online_teacher_apps WHERE user_id=? ORDER BY id DESC", (u["id"],)).fetchall()]
    return jsonify(ok=True, apps=rows)


@online_bp.get("/api/online/teacher-apps/<int:aid>/chat")
def get_teacher_app_chat(aid):
    u = _current_user()
    is_adm = _ADMIN_CHECK()
    if not is_adm and not u:
        return jsonify(ok=False), 401
    with _db() as c:
        app_row = c.execute("SELECT * FROM online_teacher_apps WHERE id=?", (aid,)).fetchone()
        if not app_row:
            return jsonify(ok=False), 404
        if not is_adm and app_row["user_id"] != u["id"]:
            return jsonify(ok=False), 403
        msgs = [dict(r) for r in c.execute("SELECT * FROM online_teacher_app_msgs WHERE app_id=? ORDER BY id ASC", (aid,)).fetchall()]
    return jsonify(ok=True, messages=msgs)


@online_bp.post("/api/online/teacher-apps/<int:aid>/chat")
def post_teacher_app_chat(aid):
    u = _current_user()
    is_adm = _ADMIN_CHECK()
    if not is_adm and not u:
        return jsonify(ok=False), 401
    body = str((request.get_json(silent=True) or {}).get("body") or "").strip()[:800]
    if not body:
        return jsonify(ok=False, error="الرسالة فاضية."), 400
    with _db() as c:
        app_row = c.execute("SELECT * FROM online_teacher_apps WHERE id=?", (aid,)).fetchone()
        if not app_row:
            return jsonify(ok=False), 404
        if not is_adm and app_row["user_id"] != u["id"]:
            return jsonify(ok=False), 403
        s_role = "admin" if is_adm else "applicant"
        s_name = "الأدمن" if is_adm else (u["username"] if u else "متقدم")
        c.execute(
            "INSERT INTO online_teacher_app_msgs(app_id, sender_role, sender_name, body, created_at) VALUES(?,?,?,?,?)",
            (aid, s_role, s_name, body, _now_iso()),
        )
    return jsonify(ok=True)


# ── Admin Moderation Endpoints (Protected by VOLTAGE_ADMIN_PASSWORD) ──
@online_bp.get("/api/admin/online/users")
def admin_online_users():
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    with _db() as c:
        rows = [dict(r) for r in c.execute("SELECT id, email, username, provider, role, device, xp, wins, banned, ban_reason, classes_joined, last_seen, created_at FROM online_users ORDER BY id DESC LIMIT 200").fetchall()]
    return jsonify(ok=True, users=rows)


@online_bp.post("/api/admin/online/users/<int:uid>/warn")
def admin_warn_user(uid):
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    msg = str((request.get_json(silent=True) or {}).get("message") or "تنبيه من إدارة VOLTAGE EDU AI: يرجى الالتزام بقواعد السلوك.").strip()[:400]
    with _db() as c:
        c.execute("INSERT INTO online_warnings(user_id, message, seen, created_at) VALUES(?,?,0,?)", (uid, msg, _now_iso()))
    return jsonify(ok=True)


@online_bp.post("/api/admin/online/users/<int:uid>/ban")
def admin_ban_user(uid):
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    d = request.get_json(silent=True) or {}
    ban = 1 if d.get("ban", True) else 0
    reason = str(d.get("reason") or "مخالفة قواعد التطبيق.")[:200] if ban else ""
    with _db() as c:
        c.execute("UPDATE online_users SET banned=?, ban_reason=? WHERE id=?", (ban, reason, uid))
    return jsonify(ok=True, banned=bool(ban))


@online_bp.get("/api/admin/online/dms")
def admin_view_all_dms():
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    with _db() as c:
        rows = [dict(r) for r in c.execute(
            """SELECT d.id, d.body, d.created_at, s.username as sender, r.username as receiver
               FROM online_dms d
               JOIN online_users s ON s.id=d.sender_id
               JOIN online_users r ON r.id=d.receiver_id
               ORDER BY d.id DESC LIMIT 200"""
        ).fetchall()]
    return jsonify(ok=True, messages=rows)


@online_bp.get("/api/admin/online/class-logs")
def admin_class_logs():
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    with _db() as c:
        rows = [dict(r) for r in c.execute("SELECT * FROM online_class_logs ORDER BY id DESC LIMIT 200").fetchall()]
    return jsonify(ok=True, logs=rows)


@online_bp.get("/api/admin/online/teacher-apps")
def admin_teacher_apps():
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    with _db() as c:
        rows = [dict(r) for r in c.execute(
            """SELECT a.*, u.email, u.username
               FROM online_teacher_apps a JOIN online_users u ON u.id=a.user_id
               ORDER BY a.id DESC LIMIT 100"""
        ).fetchall()]
    return jsonify(ok=True, apps=rows)


@online_bp.post("/api/admin/online/teacher-apps/<int:aid>/decide")
def admin_decide_teacher_app(aid):
    if not _ADMIN_CHECK():
        return jsonify(ok=False, error="Unauthorized"), 401
    status = str((request.get_json(silent=True) or {}).get("status") or "").strip().lower()
    if status not in ("accepted", "rejected"):
        return jsonify(ok=False, error="Invalid status"), 400
    with _db() as c:
        app_row = c.execute("SELECT * FROM online_teacher_apps WHERE id=?", (aid,)).fetchone()
        if not app_row:
            return jsonify(ok=False), 404
        c.execute("UPDATE online_teacher_apps SET status=? WHERE id=?", (status, aid))
        if status == "accepted":
            c.execute("UPDATE online_users SET role='teacher' WHERE id=?", (app_row["user_id"],))
            c.execute("INSERT INTO online_warnings(user_id, message, seen, created_at) VALUES(?, 'مبروك! تم قبولك كمدرس في VOLTAGE EDU AI 🎉 تقدر تدخل الآن بأفاتار المدرس.', 0, ?)", (app_row["user_id"], _now_iso()))
    return jsonify(ok=True, status=status)
