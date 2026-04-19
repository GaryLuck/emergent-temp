from dotenv import load_dotenv
load_dotenv()

import os
import jwt
import bcrypt
import httpx
import random
from datetime import datetime, timezone, timedelta, date
from typing import Optional, List, Any, Annotated
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from pydantic.functional_validators import BeforeValidator
from bson import ObjectId

# ─── PyObjectId ────────────────────────────────────────────────
def _coerce_objectid(v: Any) -> str:
    if isinstance(v, ObjectId):
        return str(v)
    return v

PyObjectId = Annotated[str, BeforeValidator(_coerce_objectid)]

# ─── Globals ────────────────────────────────────────────────────
MONGO_CLIENT = None
DB = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global MONGO_CLIENT, DB
    MONGO_CLIENT = AsyncIOMotorClient(os.environ["MONGO_URL"])
    DB = MONGO_CLIENT[os.environ["DB_NAME"]]
    # Indexes
    await DB.users.create_index("email", unique=True)
    await DB.login_attempts.create_index("identifier")
    await DB.word_cache.create_index("word", unique=True)
    await DB.quiz_sessions.create_index([("user_id", 1), ("date_str", 1)])
    await DB.user_progress.create_index([("user_id", 1), ("word", 1)])
    await DB.user_streaks.create_index("user_id", unique=True)
    await seed_admin()
    yield
    MONGO_CLIENT.close()

app = FastAPI(lifespan=lifespan)

def _get_allowed_origins() -> list:
    origins = {"http://localhost:3000"}
    for key in ("FRONTEND_URL", "APP_URL", "CORS_ORIGINS"):
        val = os.environ.get(key, "")
        for o in val.split(","):
            o = o.strip()
            if o:
                origins.add(o)
    return list(origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Word List (100 curated vocabulary words) ───────────────────
WORD_LIST = [
    "ephemeral", "ubiquitous", "mellifluous", "serendipity", "eloquent",
    "perspicacious", "tenacious", "vivacious", "gregarious", "magnanimous",
    "fastidious", "garrulous", "taciturn", "laconic", "elucidate",
    "obfuscate", "ameliorate", "benevolent", "malevolent", "zealous",
    "prudent", "circumspect", "judicious", "candid", "diligent",
    "assiduous", "frugal", "prodigal", "audacious", "intrepid",
    "valiant", "amiable", "affable", "pedantic", "erudite",
    "abstruse", "pernicious", "innocuous", "deleterious", "salubrious",
    "propitious", "auspicious", "transient", "fleeting", "immutable",
    "mercurial", "nebulous", "ambiguous", "unequivocal", "pragmatic",
    "stoic", "introspective", "pensive", "contemplative", "flamboyant",
    "spurious", "authentic", "obsequious", "acerbic", "caustic",
    "incisive", "mendacious", "veracious", "verbose", "succinct",
    "terse", "pithy", "lucid", "sagacious", "loquacious",
    "reticent", "munificent", "impetuous", "guileful", "sincere",
    "indolent", "industrious", "profligate", "thrifty", "craven",
    "brusque", "genial", "scholarly", "didactic", "felicitous",
    "ominous", "definitive", "cynical", "demure", "gaudy",
    "legitimate", "trenchant", "clandestine", "querulous", "sanguine",
    "resilient", "recalcitrant", "nonchalant", "insouciant", "perspicuous"
]

def get_today_word() -> str:
    today = date.today()
    idx = today.toordinal() % len(WORD_LIST)
    return WORD_LIST[idx]

def get_today_date_str() -> str:
    return date.today().isoformat()

# ─── Dictionary API ─────────────────────────────────────────────
async def fetch_word_data(word: str) -> Optional[dict]:
    cached = await DB.word_cache.find_one({"word": word})
    if cached:
        return cached.get("data")
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(f"https://api.dictionaryapi.dev/api/v2/entries/en/{word}")
            if resp.status_code != 200:
                return None
            data = resp.json()
            if not data or not isinstance(data, list):
                return None
            word_data = data[0]
            try:
                await DB.word_cache.insert_one({"word": word, "data": word_data})
            except Exception:
                pass
            return word_data
    except Exception:
        return None

def extract_definition(word_data: dict) -> Optional[str]:
    if not word_data:
        return None
    for meaning in word_data.get("meanings", []):
        for defn in meaning.get("definitions", []):
            if defn.get("definition"):
                return defn["definition"]
    return None

def extract_all_definitions(word_data: dict) -> List[dict]:
    result = []
    if not word_data:
        return result
    for meaning in word_data.get("meanings", []):
        pos = meaning.get("partOfSpeech", "")
        for defn in meaning.get("definitions", []):
            if defn.get("definition"):
                result.append({
                    "partOfSpeech": pos,
                    "definition": defn["definition"],
                    "example": defn.get("example")
                })
    return result[:3]

def extract_phonetic(word_data: dict) -> Optional[str]:
    if not word_data:
        return None
    return word_data.get("phonetic")

def extract_example(word_data: dict) -> Optional[str]:
    if not word_data:
        return None
    for meaning in word_data.get("meanings", []):
        for defn in meaning.get("definitions", []):
            if defn.get("example"):
                return defn["example"]
    return None

def extract_synonyms(word_data: dict) -> List[str]:
    if not word_data:
        return []
    synonyms = []
    for meaning in word_data.get("meanings", []):
        synonyms.extend(meaning.get("synonyms", []))
        for defn in meaning.get("definitions", []):
            synonyms.extend(defn.get("synonyms", []))
    return list(set(synonyms))[:5]

# ─── Auth Functions ─────────────────────────────────────────────
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    return jwt.encode(
        {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(hours=24), "type": "access"},
        JWT_SECRET, algorithm=JWT_ALGORITHM
    )

def create_refresh_token(user_id: str) -> str:
    return jwt.encode(
        {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=30), "type": "refresh"},
        JWT_SECRET, algorithm=JWT_ALGORITHM
    )

IS_HTTPS = os.environ.get("APP_URL", "").startswith("https")

def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    secure = IS_HTTPS
    samesite = "none" if IS_HTTPS else "lax"
    response.set_cookie("access_token", access_token, httponly=True, secure=secure, samesite=samesite, max_age=86400, path="/")
    response.set_cookie("refresh_token", refresh_token, httponly=True, secure=secure, samesite=samesite, max_age=2592000, path="/")

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await DB.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@vocabbuilder.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await DB.users.find_one({"email": admin_email})
    if existing is None:
        result = await DB.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        admin_id = str(result.inserted_id)
        try:
            await DB.user_streaks.update_one(
                {"user_id": admin_id},
                {"$setOnInsert": {"user_id": admin_id, "current_streak": 0, "longest_streak": 0, "last_active_date": None}},
                upsert=True
            )
        except Exception:
            pass
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await DB.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )

async def _update_streak(user_id: str, date_str: str):
    today_d = date.fromisoformat(date_str)
    yesterday = (today_d - timedelta(days=1)).isoformat()
    streak_doc = await DB.user_streaks.find_one({"user_id": user_id})
    if not streak_doc:
        try:
            await DB.user_streaks.insert_one({
                "user_id": user_id,
                "current_streak": 1,
                "longest_streak": 1,
                "last_active_date": date_str
            })
        except Exception:
            pass
        return
    last_active = streak_doc.get("last_active_date")
    current = streak_doc.get("current_streak", 0)
    longest = streak_doc.get("longest_streak", 0)
    if last_active == date_str:
        return
    elif last_active == yesterday:
        current += 1
    else:
        current = 1
    longest = max(longest, current)
    await DB.user_streaks.update_one(
        {"user_id": user_id},
        {"$set": {"current_streak": current, "longest_streak": longest, "last_active_date": date_str}}
    )

# ─── Pydantic Models ─────────────────────────────────────────────
class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

class QuizSubmitRequest(BaseModel):
    word: str
    selected_definition: str

class LearnWordRequest(BaseModel):
    word: str

# ─── Auth Endpoints ──────────────────────────────────────────────
@app.post("/api/auth/register")
async def register(body: RegisterRequest, response: Response):
    email = body.email.lower().strip()
    existing = await DB.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    result = await DB.users.insert_one({
        "email": email,
        "password_hash": hash_password(body.password),
        "name": body.name.strip(),
        "role": "user",
        "created_at": datetime.now(timezone.utc)
    })
    user_id = str(result.inserted_id)
    try:
        await DB.user_streaks.insert_one({
            "user_id": user_id,
            "current_streak": 0,
            "longest_streak": 0,
            "last_active_date": None
        })
    except Exception:
        pass
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    return {"id": user_id, "email": email, "name": body.name.strip(), "role": "user"}

@app.post("/api/auth/login")
async def login(body: LoginRequest, response: Response, request: Request):
    email = body.email.lower().strip()
    client_ip = request.client.host if request.client else "unknown"
    identifier = f"{client_ip}:{email}"
    attempt_doc = await DB.login_attempts.find_one({"identifier": identifier})
    if attempt_doc and attempt_doc.get("attempts", 0) >= 5:
        lockout_until = attempt_doc.get("lockout_until")
        if lockout_until:
            lu = lockout_until if lockout_until.tzinfo else lockout_until.replace(tzinfo=timezone.utc)
            if lu > datetime.now(timezone.utc):
                raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")
    user = await DB.users.find_one({"email": email})
    if not user or not verify_password(body.password, user.get("password_hash", "")):
        await DB.login_attempts.update_one(
            {"identifier": identifier},
            {
                "$inc": {"attempts": 1},
                "$set": {"lockout_until": datetime.now(timezone.utc) + timedelta(minutes=15)},
                "$setOnInsert": {"identifier": identifier}
            },
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    await DB.login_attempts.delete_one({"identifier": identifier})
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    return {"id": user_id, "email": email, "name": user.get("name", ""), "role": user.get("role", "user")}

@app.post("/api/auth/logout")
async def logout(response: Response):
    secure = IS_HTTPS
    samesite = "none" if IS_HTTPS else "lax"
    response.delete_cookie("access_token", path="/", secure=secure, samesite=samesite)
    response.delete_cookie("refresh_token", path="/", secure=secure, samesite=samesite)
    return {"message": "Logged out"}

@app.get("/api/auth/me")
async def get_me(request: Request):
    return await get_current_user(request)

@app.post("/api/auth/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user_id = payload["sub"]
        user = await DB.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        new_access = create_access_token(user_id, user["email"])
        response.set_cookie("access_token", new_access, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
        return {"message": "Token refreshed"}
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ─── Word Endpoints ──────────────────────────────────────────────
@app.get("/api/words/today")
async def today_word_endpoint(request: Request):
    user = await get_current_user(request)
    word = get_today_word()
    word_data = await fetch_word_data(word)
    if not word_data:
        raise HTTPException(status_code=503, detail="Could not fetch word data from dictionary")
    progress = await DB.user_progress.find_one({"user_id": user["_id"], "word": word})
    quiz = await DB.quiz_sessions.find_one({"user_id": user["_id"], "date_str": get_today_date_str()})
    return {
        "word": word,
        "phonetic": extract_phonetic(word_data),
        "definitions": extract_all_definitions(word_data),
        "definition": extract_definition(word_data),
        "example": extract_example(word_data),
        "synonyms": extract_synonyms(word_data),
        "date": get_today_date_str(),
        "is_learned": bool(progress and progress.get("learned")),
        "quiz_completed": bool(quiz and quiz.get("completed"))
    }

@app.get("/api/words/history")
async def word_history(request: Request):
    await get_current_user(request)
    today_d = date.today()
    history = []
    for i in range(1, 8):
        past_date = today_d - timedelta(days=i)
        idx = past_date.toordinal() % len(WORD_LIST)
        history.append({"word": WORD_LIST[idx], "date": past_date.isoformat()})
    return history

# ─── Quiz Endpoints ──────────────────────────────────────────────
@app.get("/api/quiz/today")
async def today_quiz(request: Request):
    user = await get_current_user(request)
    user_id = user["_id"]
    date_str = get_today_date_str()
    today_word_str = get_today_word()
    existing = await DB.quiz_sessions.find_one({"user_id": user_id, "date_str": date_str})
    if existing:
        existing["_id"] = str(existing["_id"])
        if "created_at" in existing:
            existing["created_at"] = existing["created_at"].isoformat()
        return existing
    today_data = await fetch_word_data(today_word_str)
    if not today_data:
        raise HTTPException(status_code=503, detail="Could not fetch word data")
    today_def = extract_definition(today_data)
    if not today_def:
        raise HTTPException(status_code=503, detail="Could not extract definition")
    other_words = [w for w in WORD_LIST if w != today_word_str]
    distractor_words = random.sample(other_words, 3)
    options = [{"word": today_word_str, "definition": today_def, "is_correct": True}]
    for dw in distractor_words:
        ddata = await fetch_word_data(dw)
        ddef = extract_definition(ddata) if ddata else None
        if ddef:
            options.append({"word": dw, "definition": ddef, "is_correct": False})
    fallback_defs = [
        "Having a tendency to use excessive words in speech or writing",
        "Showing great care and attention to every detail of a task",
        "Characterized by a cheerful readiness to accept difficult situations"
    ]
    for i, fb in enumerate(fallback_defs):
        if len(options) < 4:
            options.append({"word": f"fallback_{i}", "definition": fb, "is_correct": False})
    random.shuffle(options)
    options = options[:4]
    quiz_doc = {
        "user_id": user_id,
        "word": today_word_str,
        "date_str": date_str,
        "options": options,
        "completed": False,
        "correct": None,
        "selected_definition": None,
        "created_at": datetime.now(timezone.utc)
    }
    result = await DB.quiz_sessions.insert_one(quiz_doc)
    quiz_doc["_id"] = str(result.inserted_id)
    quiz_doc["created_at"] = quiz_doc["created_at"].isoformat()
    return quiz_doc

@app.post("/api/quiz/submit")
async def submit_quiz(body: QuizSubmitRequest, request: Request):
    user = await get_current_user(request)
    user_id = user["_id"]
    date_str = get_today_date_str()
    quiz = await DB.quiz_sessions.find_one({"user_id": user_id, "date_str": date_str, "word": body.word})
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    correct_def = next((opt["definition"] for opt in quiz.get("options", []) if opt.get("is_correct")), None)
    is_correct = body.selected_definition == correct_def
    await DB.quiz_sessions.update_one(
        {"_id": quiz["_id"]},
        {"$set": {"completed": True, "correct": is_correct, "selected_definition": body.selected_definition}}
    )
    await DB.user_progress.update_one(
        {"user_id": user_id, "word": body.word},
        {
            "$inc": {"quiz_attempts": 1, "quiz_correct": 1 if is_correct else 0},
            "$set": {"last_quiz_date": date_str, "last_quiz_correct": is_correct},
            "$setOnInsert": {"user_id": user_id, "word": body.word, "learned": False, "created_at": datetime.now(timezone.utc)}
        },
        upsert=True
    )
    await _update_streak(user_id, date_str)
    return {"correct": is_correct, "correct_definition": correct_def, "selected_definition": body.selected_definition}

# ─── Progress Endpoints ──────────────────────────────────────────
@app.post("/api/progress/learn")
async def mark_learned(body: LearnWordRequest, request: Request):
    user = await get_current_user(request)
    user_id = user["_id"]
    await DB.user_progress.update_one(
        {"user_id": user_id, "word": body.word},
        {
            "$set": {"learned": True, "learned_date": get_today_date_str()},
            "$setOnInsert": {"user_id": user_id, "word": body.word, "quiz_attempts": 0, "quiz_correct": 0, "created_at": datetime.now(timezone.utc)}
        },
        upsert=True
    )
    await _update_streak(user_id, get_today_date_str())
    return {"success": True, "word": body.word}

@app.get("/api/progress/stats")
async def get_progress_stats(request: Request):
    user = await get_current_user(request)
    user_id = user["_id"]
    learned_count = await DB.user_progress.count_documents({"user_id": user_id, "learned": True})
    pipeline = [
        {"$match": {"user_id": user_id}},
        {"$group": {"_id": None, "total": {"$sum": "$quiz_attempts"}, "correct": {"$sum": "$quiz_correct"}}}
    ]
    agg = await DB.user_progress.aggregate(pipeline).to_list(1)
    total_quizzes = agg[0]["total"] if agg else 0
    correct = agg[0]["correct"] if agg else 0
    accuracy = round((correct / total_quizzes * 100) if total_quizzes > 0 else 0)
    streak_doc = await DB.user_streaks.find_one({"user_id": user_id})
    current_streak = streak_doc.get("current_streak", 0) if streak_doc else 0
    longest_streak = streak_doc.get("longest_streak", 0) if streak_doc else 0
    return {
        "learned_count": learned_count,
        "total_quizzes": total_quizzes,
        "correct_answers": correct,
        "accuracy": accuracy,
        "current_streak": current_streak,
        "longest_streak": longest_streak
    }

@app.get("/api/progress/learned")
async def get_learned_words_list(request: Request):
    user = await get_current_user(request)
    user_id = user["_id"]
    cursor = DB.user_progress.find({"user_id": user_id}).sort("created_at", -1)
    docs = await cursor.to_list(100)
    result = []
    for doc in docs:
        word = doc.get("word")
        if not word:
            continue
        cached = await DB.word_cache.find_one({"word": word})
        definition = extract_definition(cached.get("data", {})) if cached else None
        result.append({
            "word": word,
            "definition": definition,
            "learned": doc.get("learned", False),
            "learned_date": doc.get("learned_date"),
            "quiz_attempts": doc.get("quiz_attempts", 0),
            "quiz_correct": doc.get("quiz_correct", 0)
        })
    return result

@app.get("/api/health")
async def health():
    return {"status": "ok", "today_word": get_today_word()}
