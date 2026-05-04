from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class TaskStatus(str, Enum):
    todo = "todo"
    doing = "doing"
    done = "done"


class TaskCreate(BaseModel):
    title: str
    scheduled_date: Optional[str] = None  # ISO date string YYYY-MM-DD
    estimated_minutes: Optional[int] = None
    notes: Optional[str] = None
    position: Optional[int] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    scheduled_date: Optional[str] = None
    estimated_minutes: Optional[int] = None
    actual_minutes: Optional[int] = None
    status: Optional[TaskStatus] = None
    notes: Optional[str] = None
    position: Optional[int] = None


class Task(BaseModel):
    id: str = Field(alias="_id")
    title: str
    scheduled_date: Optional[str] = None
    estimated_minutes: Optional[int] = None
    actual_minutes: Optional[int] = None
    status: TaskStatus = TaskStatus.todo
    notes: Optional[str] = None
    position: int = 0
    created_at: datetime

    class Config:
        populate_by_name = True


class ShutdownRequest(BaseModel):
    roll_incomplete: bool = True
    tomorrow_date: str  # YYYY-MM-DD
