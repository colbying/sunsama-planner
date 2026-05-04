# Daily Planner

A Sunsama-style daily planning app.
- **Frontend**: Next.js 15 (App Router, TypeScript, Tailwind CSS v4)
- **Backend**: FastAPI (Python) with async Motor driver
- **Database**: MongoDB Atlas (or local via Docker)

## Quick start (Docker — under 5 minutes)

```bash
# 1. Clone and enter
git clone <repo> && cd daily-planner

# 2. Start everything
docker compose up --build -d

# 3. Seed sample tasks
docker compose exec backend python seed.py

# 4. Open the app
open http://localhost:3000
```

The API docs are at http://localhost:8000/docs.

## Local development (without Docker)

### Prerequisites
- Node 22+, Python 3.12+, MongoDB running locally or an Atlas connection string

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Create .env from this template:
# MONGODB_URL=mongodb://localhost:27017
# DB_NAME=sunsama
# CORS_ORIGINS=http://localhost:3000

python seed.py          # seed sample tasks
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install

# Create .env.local from this template:
# BACKEND_URL=http://localhost:8000   (server-side fetches)
# NEXT_PUBLIC_API_URL=/api            (client-side via Next.js rewrite)

npm run dev
```

Open http://localhost:3000.

## Environment variables

### Backend
| Variable | Default | Description |
|---|---|---|
| `MONGODB_URL` | `mongodb://localhost:27017` | MongoDB connection string |
| `DB_NAME` | `sunsama` | Database name |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |

### Frontend
| Variable | Default | Description |
|---|---|---|
| `BACKEND_URL` | `http://localhost:8000` | Backend URL for server-side fetches |
| `NEXT_PUBLIC_API_URL` | `/api` | Base URL for client-side API calls |

## Using MongoDB Atlas

Replace `MONGODB_URL` in your environment with your Atlas connection string:

```
MONGODB_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
```

## Features

- **Daily planner view**: today's tasks with drag-to-reorder
- **Backlog**: unscheduled tasks; drag them into today or back out
- **Task details**: title (inline edit), estimated minutes, notes
- **Timer**: start/stop per-task, stores actual duration
- **Status cycle**: todo → doing → done (click the status dot)
- **Shutdown ritual**: mark day complete, optionally roll incomplete tasks to tomorrow

## API endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/tasks?date=YYYY-MM-DD` | Today's tasks |
| GET | `/tasks?unscheduled=true` | Backlog tasks |
| POST | `/tasks` | Create task |
| PATCH | `/tasks/:id` | Update task |
| DELETE | `/tasks/:id` | Delete task |
| POST | `/tasks/reorder` | Reorder tasks |
| POST | `/days/:date/shutdown` | Shutdown day |
| GET | `/health` | Health check |
