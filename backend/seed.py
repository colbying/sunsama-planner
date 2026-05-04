"""Run: python seed.py  — inserts sample tasks for today and backlog."""
import asyncio
from datetime import date, timedelta
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "sunsama")

TODAY = date.today().isoformat()
TOMORROW = (date.today() + timedelta(days=1)).isoformat()

SAMPLE_TASKS = [
    {
        "title": "Review pull requests",
        "scheduled_date": TODAY,
        "estimated_minutes": 30,
        "actual_minutes": None,
        "status": "todo",
        "notes": "Focus on the auth service PRs first",
        "position": 0,
    },
    {
        "title": "Write weekly update email",
        "scheduled_date": TODAY,
        "estimated_minutes": 20,
        "actual_minutes": None,
        "status": "todo",
        "notes": "",
        "position": 1,
    },
    {
        "title": "Fix login redirect bug",
        "scheduled_date": TODAY,
        "estimated_minutes": 45,
        "actual_minutes": None,
        "status": "doing",
        "notes": "Reproduce with incognito window",
        "position": 2,
    },
    {
        "title": "Team standup",
        "scheduled_date": TODAY,
        "estimated_minutes": 15,
        "actual_minutes": 12,
        "status": "done",
        "notes": "",
        "position": 3,
    },
    # Backlog tasks (no date)
    {
        "title": "Refactor database layer",
        "scheduled_date": None,
        "estimated_minutes": 120,
        "actual_minutes": None,
        "status": "todo",
        "notes": "Low priority, do when sprint is light",
        "position": 0,
    },
    {
        "title": "Update documentation",
        "scheduled_date": None,
        "estimated_minutes": 60,
        "actual_minutes": None,
        "status": "todo",
        "notes": "",
        "position": 1,
    },
    {
        "title": "Research new logging library",
        "scheduled_date": None,
        "estimated_minutes": 30,
        "actual_minutes": None,
        "status": "todo",
        "notes": "",
        "position": 2,
    },
]


async def seed():
    from datetime import datetime

    client = AsyncIOMotorClient(MONGODB_URL)
    col = client[DB_NAME]["tasks"]

    await col.delete_many({})
    print("Cleared existing tasks.")

    docs = [{**t, "created_at": datetime.utcnow()} for t in SAMPLE_TASKS]
    result = await col.insert_many(docs)
    print(f"Inserted {len(result.inserted_ids)} tasks.")

    client.close()


if __name__ == "__main__":
    asyncio.run(seed())
