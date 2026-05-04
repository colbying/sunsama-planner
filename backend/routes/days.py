from fastapi import APIRouter
from database import get_tasks_collection
from models import ShutdownRequest

router = APIRouter(prefix="/days", tags=["days"])


@router.post("/{date}/shutdown")
async def shutdown_day(date: str, body: ShutdownRequest):
    col = get_tasks_collection()

    rolled = 0
    if body.roll_incomplete:
        # find all non-done tasks for this date
        cursor = col.find({"scheduled_date": date, "status": {"$ne": "done"}})
        async for task in cursor:
            # get current end-of-list position for tomorrow
            count = await col.count_documents({"scheduled_date": body.tomorrow_date})
            await col.update_one(
                {"_id": task["_id"]},
                {"$set": {
                    "scheduled_date": body.tomorrow_date,
                    "status": "todo",
                    "position": count,
                }},
            )
            rolled += 1

    return {"date": date, "rolled_tasks": rolled, "tomorrow": body.tomorrow_date}
