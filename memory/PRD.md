# Lexis — Word of the Day Vocabulary Builder
## PRD (Product Requirements Document)

**Last updated:** 2026-04-19

---

## Problem Statement
Build an app that teaches Word of the Day Vocabulary Builder.
- Frontend: Daily new word with definition, quiz mode, track learned words
- Backend: Scheduled word rotation, quiz generation, progress tracking
- User choices: Dictionary API (Free Dictionary), Multiple choice quiz, Login/Signup auth, Mixed difficulty, Clean light theme

---

## Architecture

**Tech Stack:**
- Frontend: React 18 + Tailwind CSS v3 + React Router v6
- Backend: FastAPI + Motor (async MongoDB driver) + PyJWT + bcrypt
- Database: MongoDB
- External API: Free Dictionary API (https://api.dictionaryapi.dev)
- Fonts: Cormorant Garamond + IBM Plex Sans + IBM Plex Mono
- Icons: @phosphor-icons/react
- Marquee: react-fast-marquee

**Service Ports:**
- Backend: 8001 (FastAPI uvicorn)
- Frontend: 3000 (React dev server)
- MongoDB: local

---

## Pages & Features

### Public Pages
1. **Landing** (`/`) - Hero with paper texture background, editorial marquee, features section
2. **Login** (`/login`) - Split layout, JWT auth via httpOnly cookies
3. **Register** (`/register`) - Split layout, creates streak document on signup

### Protected Pages
4. **Dashboard** (`/dashboard`) - Word of the Day + stats + mark learned + take quiz
5. **Quiz** (`/quiz`) - Multiple choice quiz (4 options), submit answer, see feedback
6. **Progress** (`/progress`) - Stats grid, word history with filter (all/learned/attempted)

---

## Backend API Routes

| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/health | Health check + today's word |
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login with email/password |
| POST | /api/auth/logout | Clear auth cookies |
| GET | /api/auth/me | Get current user |
| POST | /api/auth/refresh | Refresh access token |
| GET | /api/words/today | Today's word with definitions |
| GET | /api/words/history | Last 7 days of words |
| GET | /api/quiz/today | Generate/fetch today's quiz |
| POST | /api/quiz/submit | Submit quiz answer |
| POST | /api/progress/learn | Mark word as learned |
| GET | /api/progress/stats | Get user stats |
| GET | /api/progress/learned | Get word history |

---

## MongoDB Collections
- `users` — user accounts with bcrypt password hashes
- `login_attempts` — brute force protection (5 attempts, 15min lockout)
- `word_cache` — cached Free Dictionary API responses (unique index on word)
- `quiz_sessions` — user quiz sessions by date
- `user_progress` — per-word progress tracking
- `user_streaks` — streak tracking per user

---

## Word Rotation Logic
- 100 curated vocabulary words in `WORD_LIST`
- Daily word: `WORD_LIST[date.toordinal() % len(WORD_LIST)]`
- Same word for all users each day
- Definitions cached in MongoDB after first fetch

---

## What's Been Implemented (2026-04-19)
- [x] Full user authentication (register, login, logout, JWT cookies, brute force protection)
- [x] Admin user auto-seeded on startup
- [x] Word of the Day with definitions, phonetics, examples, synonyms
- [x] Word definition caching in MongoDB
- [x] Multiple choice quiz generation (correct def + 3 distractors)
- [x] Quiz session storage and retrieval (persists across page refreshes)
- [x] Mark word as learned
- [x] Progress tracking (streak, learned count, accuracy)
- [x] Progress page with word history and filtering
- [x] Editorial landing page with marquee
- [x] Clean light theme (Klein Blue #002FA7 accent, Cormorant Garamond headings)
- [x] Responsive design (mobile-friendly)
- [x] All tests passing (22/22 backend, 100% frontend)

---

## Prioritized Backlog

### P0 (Critical - blocking)
- None outstanding

### P1 (High - next sprint)
- Word detail modal (click word in history to see full definition)
- Email verification on register
- Forgot password flow
- Loading skeletons to improve perceived performance (Dict API ~6-8s latency)

### P2 (Medium)
- Difficulty levels (Easy/Medium/Hard word categories)
- Word search / browse all 100 words
- Social sharing ("I learned a new word!")
- Multiple quiz types (fill-in-the-blank, reverse quiz)

### P3 (Future / Backlog)
- Push notifications for daily word reminder
- Custom word lists
- Export vocabulary list as PDF
- Word etymology display
- Audio pronunciation (TTS integration)
- Leaderboard / competitive streaks

---

## User Personas
1. **Student** — Building vocabulary for exams (SAT, GRE, IELTS)
2. **Professional** — Improving communication and writing skills
3. **Language Enthusiast** — Expanding knowledge for personal growth
