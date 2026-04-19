"""Backend tests for Lexis Vocabulary Builder App"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Admin credentials
ADMIN_EMAIL = "admin@vocabbuilder.com"
ADMIN_PASSWORD = "admin123"
TEST_USER_EMAIL = "TEST_user_vocab@example.com"
TEST_USER_PASSWORD = "TestPass123!"
TEST_USER_NAME = "Test Vocab User"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_session(session):
    resp = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if resp.status_code != 200:
        pytest.skip(f"Admin login failed: {resp.text}")
    return session


@pytest.fixture(scope="module")
def test_user_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    # Try register, then login
    reg = s.post(f"{BASE_URL}/api/auth/register", json={
        "name": TEST_USER_NAME,
        "email": TEST_USER_EMAIL,
        "password": TEST_USER_PASSWORD
    })
    if reg.status_code not in [200, 400]:  # 400 = already exists
        pytest.skip(f"Registration failed: {reg.text}")
    if reg.status_code == 400:
        login = s.post(f"{BASE_URL}/api/auth/login", json={"email": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD})
        if login.status_code != 200:
            pytest.skip(f"Login failed: {login.text}")
    return s


# ─── Health ────────────────────────────────────────────────────────
class TestHealth:
    def test_health_endpoint(self, session):
        resp = session.get(f"{BASE_URL}/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert "today_word" in data
        assert isinstance(data["today_word"], str)
        print(f"PASS: Health OK, today_word={data['today_word']}")


# ─── Auth ──────────────────────────────────────────────────────────
class TestAuth:
    def test_register_new_user(self, session):
        # Use unique email
        import time
        email = f"TEST_reg_{int(time.time())}@example.com"
        resp = session.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Test Reg User",
            "email": email,
            "password": "TestPass123!"
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "id" in data
        assert data["email"] == email.lower()
        assert data["role"] == "user"
        print(f"PASS: Register works, id={data['id']}")

    def test_register_duplicate_email(self, session):
        resp = session.post(f"{BASE_URL}/api/auth/register", json={
            "name": "Dup",
            "email": ADMIN_EMAIL,
            "password": "password123"
        })
        assert resp.status_code == 400
        print("PASS: Duplicate email rejected")

    def test_admin_login(self, session):
        resp = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "admin"
        print(f"PASS: Admin login OK, name={data['name']}")

    def test_login_wrong_password(self, session):
        s = requests.Session()
        resp = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
        assert resp.status_code == 401
        print("PASS: Wrong password rejected")

    def test_get_me_authenticated(self, admin_session):
        resp = admin_session.get(f"{BASE_URL}/api/auth/me")
        assert resp.status_code == 200
        data = resp.json()
        assert data["email"] == ADMIN_EMAIL
        print(f"PASS: /me returns user={data['email']}")

    def test_get_me_unauthenticated(self, session):
        s = requests.Session()
        resp = s.get(f"{BASE_URL}/api/auth/me")
        assert resp.status_code == 401
        print("PASS: Unauthenticated /me returns 401")

    def test_httponly_cookies_set_on_login(self, session):
        s = requests.Session()
        resp = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert resp.status_code == 200
        assert "access_token" in s.cookies
        assert "refresh_token" in s.cookies
        print("PASS: Cookies set on login")

    def test_bcrypt_hash_format(self):
        """Verify admin password hash starts with $2b$"""
        import subprocess
        result = subprocess.run(
            ["python3", "-c",
             "from pymongo import MongoClient; import os; c=MongoClient(os.environ['MONGO_URL']); db=c[os.environ['DB_NAME']]; u=db.users.find_one({'email':'admin@vocabbuilder.com'}); print(u['password_hash'][:4])"],
            capture_output=True, text=True
        )
        hash_prefix = result.stdout.strip()
        assert hash_prefix == "$2b$", f"Expected $2b$, got: {hash_prefix}"
        print(f"PASS: bcrypt hash format correct: {hash_prefix}")

    def test_logout(self, admin_session):
        resp = admin_session.post(f"{BASE_URL}/api/auth/logout")
        assert resp.status_code == 200
        # Re-login for subsequent tests
        admin_session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        print("PASS: Logout works")


# ─── Words ─────────────────────────────────────────────────────────
class TestWords:
    def test_today_word(self, admin_session):
        resp = admin_session.get(f"{BASE_URL}/api/words/today")
        assert resp.status_code == 200
        data = resp.json()
        assert "word" in data
        assert "definition" in data
        assert "definitions" in data
        assert isinstance(data["definitions"], list)
        assert "is_learned" in data
        assert "quiz_completed" in data
        print(f"PASS: Today word={data['word']}, definitions={len(data['definitions'])}")

    def test_today_word_unauthorized(self):
        s = requests.Session()
        resp = s.get(f"{BASE_URL}/api/words/today")
        assert resp.status_code == 401
        print("PASS: Unauthorized /words/today returns 401")

    def test_word_history(self, admin_session):
        resp = admin_session.get(f"{BASE_URL}/api/words/history")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        assert len(data) == 7
        print(f"PASS: Word history returns {len(data)} words")


# ─── Quiz ──────────────────────────────────────────────────────────
class TestQuiz:
    def test_get_today_quiz(self, test_user_session):
        resp = test_user_session.get(f"{BASE_URL}/api/quiz/today")
        assert resp.status_code == 200
        data = resp.json()
        assert "word" in data
        assert "options" in data
        assert len(data["options"]) == 4
        # Check exactly one correct answer
        correct_count = sum(1 for opt in data["options"] if opt.get("is_correct"))
        assert correct_count == 1
        print(f"PASS: Quiz has 4 options, 1 correct. Word={data['word']}")

    def test_quiz_idempotent(self, test_user_session):
        """Calling /quiz/today twice returns same session"""
        resp1 = test_user_session.get(f"{BASE_URL}/api/quiz/today")
        resp2 = test_user_session.get(f"{BASE_URL}/api/quiz/today")
        assert resp1.status_code == 200
        assert resp2.status_code == 200
        assert resp1.json()["word"] == resp2.json()["word"]
        print("PASS: Quiz is idempotent")

    def test_submit_quiz(self, test_user_session):
        quiz_resp = test_user_session.get(f"{BASE_URL}/api/quiz/today")
        assert quiz_resp.status_code == 200
        quiz = quiz_resp.json()
        word = quiz["word"]
        correct_def = next((opt["definition"] for opt in quiz["options"] if opt.get("is_correct")), None)
        assert correct_def is not None
        submit_resp = test_user_session.post(f"{BASE_URL}/api/quiz/submit", json={
            "word": word,
            "selected_definition": correct_def
        })
        assert submit_resp.status_code == 200
        data = submit_resp.json()
        assert data["correct"] == True
        assert "correct_definition" in data
        print(f"PASS: Quiz submit correct=True")

    def test_submit_wrong_answer(self, test_user_session):
        quiz_resp = test_user_session.get(f"{BASE_URL}/api/quiz/today")
        quiz = quiz_resp.json()
        word = quiz["word"]
        wrong_def = next((opt["definition"] for opt in quiz["options"] if not opt.get("is_correct")), None)
        if wrong_def is None:
            print("SKIP: No wrong option available")
            return
        submit_resp = test_user_session.post(f"{BASE_URL}/api/quiz/submit", json={
            "word": word,
            "selected_definition": wrong_def
        })
        assert submit_resp.status_code == 200
        data = submit_resp.json()
        assert data["correct"] == False
        print("PASS: Wrong answer returns correct=False")


# ─── Progress ──────────────────────────────────────────────────────
class TestProgress:
    def test_progress_stats(self, test_user_session):
        resp = test_user_session.get(f"{BASE_URL}/api/progress/stats")
        assert resp.status_code == 200
        data = resp.json()
        assert "learned_count" in data
        assert "accuracy" in data
        assert "current_streak" in data
        assert "longest_streak" in data
        print(f"PASS: Progress stats learned={data['learned_count']}, accuracy={data['accuracy']}%")

    def test_mark_word_learned(self, test_user_session):
        # First get today's word
        word_resp = test_user_session.get(f"{BASE_URL}/api/words/today")
        word = word_resp.json()["word"]
        resp = test_user_session.post(f"{BASE_URL}/api/progress/learn", json={"word": word})
        assert resp.status_code == 200
        data = resp.json()
        assert data["success"] == True
        assert data["word"] == word
        print(f"PASS: Mark learned word={word}")

    def test_mark_learned_reflects_in_stats(self, test_user_session):
        stats = test_user_session.get(f"{BASE_URL}/api/progress/stats").json()
        assert stats["learned_count"] >= 1
        print(f"PASS: Learned count >= 1: {stats['learned_count']}")

    def test_get_learned_words(self, test_user_session):
        resp = test_user_session.get(f"{BASE_URL}/api/progress/learned")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        print(f"PASS: Learned words list has {len(data)} items")

    def test_progress_unauthenticated(self):
        s = requests.Session()
        resp = s.get(f"{BASE_URL}/api/progress/stats")
        assert resp.status_code == 401
        print("PASS: Unauthenticated /progress/stats returns 401")
