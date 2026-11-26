# PROMPTPOP — AI Prompt Management & Social Sharing Platform

PROMPTPOP is a full-stack web application and retro-futuristic Y2K prompt studio where users can save, organize, manage, discover, copy, bookmark, remix, and share AI prompts across ChatGPT, Claude, Gemini, Midjourney, Cursor, and more.

---

## Features

- **3-Tier Privacy & Backend Enforcement**:
  - `PRIVATE`: Only the owner can view/edit/delete.
  - `CONNECTIONS`: Accessible only to the owner and accepted connections.
  - `PUBLIC`: Discoverable across the platform and shareable via direct link.
- **Prompt Management & Versioning**: Create, edit, duplicate, delete, live `{{variable}}` fill-in preview, and automatic `prompt_versions` revision history.
- **Social Graph & Connections**: Search creators by username, send/accept/reject/cancel connection requests, remove connections, and browse a dedicated Connections-Only feed.
- **Discovery & Global Search**: Filter by category, AI tool, tags, keywords, and sort by trending, newest, most liked, or most copied.
- **Social Interactions**: Like/unlike, bookmark/unbookmark, one-click copy tracking, and non-destructive Remixing with original prompt attribution.
- **Collections**: Organize prompts into themed private or public collections with separate collection + prompt permission checks.
- **Notifications & Dashboard**: Real-time unread notification counter, privacy preferences for likes/bookmarks, and a personalized dashboard.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Framer Motion, Lucide React, React Hook Form, Zod
- **Backend**: Python FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, PostgreSQL 16, JWT (python-jose), Argon2 password hashing (`pwdlib[argon2]`)
- **Infra**: Docker & Docker Compose, FastAPI Swagger UI (`/docs`)

---

## Project Structure

```text
PROMPTPOP/
├── frontend/
│   ├── app/                  # Next.js App Router pages (14+ routes)
│   ├── components/           # AppShell, PromptCard, PromptForm, RetroPrimitives
│   ├── hooks/                # useAuth, useToast
│   ├── lib/                  # Utilities and Y2K helpers
│   ├── services/             # Typed API client with auto JWT refresh
│   ├── types/                # TypeScript domain models
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/              # Auth dependency & modular FastAPI routers
│   │   ├── core/             # Config, DB engine, JWT & Argon2 security
│   │   ├── models/           # 13 normalized PostgreSQL SQLAlchemy tables
│   │   ├── schemas/          # Pydantic request/response models
│   │   ├── services/         # Permissions, serializers, initial seeder
│   │   └── main.py
│   ├── migrations/           # Alembic migrations
│   ├── tests/                # Pytest auth, security, and social tests
│   └── requirements.txt
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` (or configure `backend/.env` and `frontend/.env.local`):

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL SQLAlchemy URL | `postgresql+psycopg://promptpop:promptpop@localhost:5432/promptpop` |
| `JWT_SECRET_KEY` | Secret key for signing access JWTs | Change in production |
| `JWT_REFRESH_SECRET_KEY` | Secret key for signing refresh JWTs | Change in production |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token TTL in minutes | `60` |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token TTL in days | `7` |
| `COOKIE_SECURE` | Set `true` behind HTTPS in production | `false` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:3000,http://127.0.0.1:3000` |
| `NEXT_PUBLIC_API_URL` | Backend API base URL for Next.js | `http://localhost:8000/api` |

---

## Running Locally (Development)

### 1. Start PostgreSQL
```bash
docker run -d --name promptpop-postgres \
  -e POSTGRES_USER=promptpop \
  -e POSTGRES_PASSWORD=promptpop \
  -e POSTGRES_DB=promptpop \
  -p 5432:5432 postgres:16-alpine
```

### 2. Backend Setup & Migrations
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Apply Alembic migrations
alembic upgrade head

# Start FastAPI server (auto-seeds categories and showcase prompts on first boot)
uvicorn app.main:app --reload --port 8000
```
API Swagger UI is available at `http://localhost:8000/docs`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

### Demo Account (Seeded Automatically)
- **Username**: `novapixel` (or `kaicyber`)
- **Password**: `PromptPop2026!`

---

## Running with Docker Compose

```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`

---

## Running Backend Tests

```bash
cd backend
.venv/bin/pytest -v
```
Tests verify authentication, duplicate username/email rejection, private/connections/public visibility boundaries, ownership enforcement, duplicate like/bookmark prevention, remix attribution, collections filtering, notifications, dashboard stats, and global search.


---

## Deploying to Production (Neon Postgres + Render + Vercel)

### 1. Database on Neon Postgres
1. Create a project on [Neon](https://neon.tech).
2. Copy **two** connection strings from the Neon dashboard:
   - **Pooled connection string** (hostname contains `-pooler`) → set as `DATABASE_URL` on Render.
   - **Direct / Unpooled connection string** (no `-pooler`) → set as `DATABASE_URL_UNPOOLED` on Render (used automatically by Alembic migrations in `backend/migrations/env.py`).
   - Standard `postgres://` or `postgresql://` URLs are automatically normalized to `postgresql+psycopg://` with `sslmode=require` and PgBouncer-safe `prepare_threshold=None`.

### 2. Backend on Render
1. Connect this repository in Render (either via the included `render.yaml` Blueprint or manually as a **Web Service** with Root Directory `backend`).
2. **Build Command**: `pip install -r requirements.txt`
3. **Start Command**: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. **Health Check Path**: `/health` (and `/health/db` to test Neon connectivity)
5. Set environment variables on Render:
   - `ENVIRONMENT=production`
   - `DATABASE_URL=<Neon pooled connection string>`
   - `DATABASE_URL_UNPOOLED=<Neon direct connection string>`
   - `JWT_SECRET_KEY=<long random secret>`
   - `JWT_REFRESH_SECRET_KEY=<long random secret>`
   - `CORS_ORIGINS=https://your-app.vercel.app`
   - `CORS_ORIGIN_REGEX=https://.*\.vercel\.app`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=none`

### 3. Frontend on Vercel
1. Import this repository in [Vercel](https://vercel.com) and set **Root Directory** to `frontend`.
2. Add environment variable:
   - `NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com/api`
3. Deploy! Once Vercel gives you your production domain, add it to `CORS_ORIGINS` on Render.
