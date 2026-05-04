from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from datetime import datetime
from bson import ObjectId

from database import get_tasks_collection
from models import Task, TaskCreate, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


def serialize_task(doc: dict) -> dict:
    doc["_id"] = str(doc["_id"])
    return doc


@router.get("", response_model=List[Task])
async def list_tasks(
    date: Optional[str] = Query(None, description="Filter by scheduled_date (YYYY-MM-DD)"),
    unscheduled: Optional[bool] = Query(None),
):
    col = get_tasks_collection()
    query = {}

    if date:
        query["scheduled_date"] = date
    elif unscheduled:
        query["scheduled_date"] = None

    cursor = col.find(query).sort("position", 1)
    tasks = []
    async for doc in cursor:
        tasks.append(serialize_task(doc))
    return tasks


@router.post("", response_model=Task, status_code=201)
async def create_task(body: TaskCreate):
    col = get_tasks_collection()

    # assign position at end of its list
    query = {"scheduled_date": body.scheduled_date}
    count = await col.count_documents(query)

    doc = {
        **body.model_dump(),
        "actual_minutes": None,
        "status": "todo",
        "position": body.position if body.position is not None else count,
        "created_at": datetime.utcnow(),
    }
    result = await col.insert_one(doc)
    created = await col.find_one({"_id": result.inserted_id})
    return serialize_task(created)


@router.patch("/{task_id}", response_model=Task)
async def update_task(task_id: str, body: TaskUpdate):
    col = get_tasks_collection()
    # Use exclude_unset so omitted fields are ignored, but explicitly-null fields (e.g. scheduled_date=null) are preserved
    updates = body.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = await col.find_one_and_update(
        {"_id": ObjectId(task_id)},
        {"$set": updates},
        return_document=True,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return serialize_task(result)


@router.delete("/{task_id}", status_code=204)
async def delete_task(task_id: str):
    col = get_tasks_collection()
    result = await col.delete_one({"_id": ObjectId(task_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")


@router.post("/reorder", status_code=204)
async def reorder_tasks(task_ids: List[str]):
    """Accept ordered list of task IDs and update their positions."""
    col = get_tasks_collection()
    for i, task_id in enumerate(task_ids):
        await col.update_one({"_id": ObjectId(task_id)}, {"$set": {"position": i}})
