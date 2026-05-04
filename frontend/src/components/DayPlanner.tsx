"use client";

import { useState, useCallback } from "react";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import type { Task } from "@/lib/api";
import { api } from "@/lib/api";
import { TaskList } from "./TaskList";
import { Backlog } from "./Backlog";
import { TaskCard } from "./TaskCard";
import { ShutdownModal } from "./ShutdownModal";
import { AddTaskForm } from "./AddTaskForm";

interface Props {
  initialTasks: Task[];
  today: string;
}

function formatDate(iso: string) {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function getTomorrow(iso: string) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

export function DayPlanner({ initialTasks, today }: Props) {
  const [todayTasks, setTodayTasks] = useState<Task[]>(
    initialTasks.filter((t) => t.scheduled_date === today)
  );
  const [backlogTasks, setBacklogTasks] = useState<Task[]>(
    initialTasks.filter((t) => !t.scheduled_date)
  );
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [showShutdown, setShowShutdown] = useState(false);
  const [showAddToday, setShowAddToday] = useState(false);
  const [showAddBacklog, setShowAddBacklog] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const refreshTask = useCallback((updated: Task) => {
    setTodayTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
    setBacklogTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setTodayTasks((prev) => prev.filter((t) => t._id !== id));
    setBacklogTasks((prev) => prev.filter((t) => t._id !== id));
    api.deleteTask(id).catch(console.error);
  }, []);

  function handleDragStart(event: DragStartEvent) {
    const task =
      todayTasks.find((t) => t._id === event.active.id) ||
      backlogTasks.find((t) => t._id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeInToday = todayTasks.some((t) => t._id === activeId);
    const overIsToday = overId === "today-drop" || todayTasks.some((t) => t._id === overId);
    const activeInBacklog = backlogTasks.some((t) => t._id === activeId);
    const overIsBacklog = overId === "backlog-drop" || backlogTasks.some((t) => t._id === overId);

    if (activeInToday && overIsBacklog) {
      const task = todayTasks.find((t) => t._id === activeId)!;
      setTodayTasks((prev) => prev.filter((t) => t._id !== activeId));
      setBacklogTasks((prev) => [...prev, { ...task, scheduled_date: null }]);
    } else if (activeInBacklog && overIsToday) {
      const task = backlogTasks.find((t) => t._id === activeId)!;
      setBacklogTasks((prev) => prev.filter((t) => t._id !== activeId));
      setTodayTasks((prev) => [...prev, { ...task, scheduled_date: today }]);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const inToday = todayTasks.some((t) => t._id === activeId);
    const inBacklog = backlogTasks.some((t) => t._id === activeId);

    if (inToday) {
      const oldIdx = todayTasks.findIndex((t) => t._id === activeId);
      const newIdx = todayTasks.findIndex((t) => t._id === overId);

      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        const reordered = arrayMove(todayTasks, oldIdx, newIdx);
        setTodayTasks(reordered);
        api.reorderTasks(reordered.map((t) => t._id)).catch(console.error);
      } else {
        // cross-list move finalized in dragOver; persist scheduled_date to backend
        const task = todayTasks.find((t) => t._id === activeId);
        if (task) {
          api.updateTask(activeId, { scheduled_date: today }).catch(console.error);
          api.reorderTasks(todayTasks.map((t) => t._id)).catch(console.error);
        }
      }
    } else if (inBacklog) {
      const oldIdx = backlogTasks.findIndex((t) => t._id === activeId);
      const newIdx = backlogTasks.findIndex((t) => t._id === overId);

      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        const reordered = arrayMove(backlogTasks, oldIdx, newIdx);
        setBacklogTasks(reordered);
        api.reorderTasks(reordered.map((t) => t._id)).catch(console.error);
      } else {
        const task = backlogTasks.find((t) => t._id === activeId);
        if (task) {
          api.updateTask(activeId, { scheduled_date: null }).catch(console.error);
        }
      }
    }
  }

  async function handleAddToday(title: string, estimatedMinutes?: number) {
    const task = await api.createTask({
      title,
      scheduled_date: today,
      estimated_minutes: estimatedMinutes,
      position: todayTasks.length,
    });
    setTodayTasks((prev) => [...prev, task]);
    setShowAddToday(false);
  }

  async function handleAddBacklog(title: string, estimatedMinutes?: number) {
    const task = await api.createTask({
      title,
      scheduled_date: null,
      estimated_minutes: estimatedMinutes,
      position: backlogTasks.length,
    });
    setBacklogTasks((prev) => [...prev, task]);
    setShowAddBacklog(false);
  }

  async function handleShutdown(rollIncomplete: boolean) {
    const tomorrow = getTomorrow(today);
    await api.shutdown(today, tomorrow, rollIncomplete);

    if (rollIncomplete) {
      setTodayTasks((prev) => prev.filter((t) => t.status === "done"));
    }
    setShowShutdown(false);
  }

  const doneTasks = todayTasks.filter((t) => t.status === "done");
  const totalMinutes = todayTasks.reduce((s, t) => s + (t.estimated_minutes ?? 0), 0);
  const doneMinutes = doneTasks.reduce((s, t) => s + (t.actual_minutes ?? t.estimated_minutes ?? 0), 0);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="min-h-screen" style={{ background: "var(--bg)" }}>
        {/* Header */}
        <header
          className="border-b px-6 py-4 flex items-center justify-between"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <div>
            <h1 className="text-lg font-semibold" style={{ color: "var(--text)" }}>
              {formatDate(today)}
            </h1>
            <p className="text-sm mt-0.5" style={{ color: "var(--muted)" }}>
              {doneTasks.length}/{todayTasks.length} tasks &middot;{" "}
              {doneMinutes}m / {totalMinutes}m estimated
            </p>
          </div>
          <button
            onClick={() => setShowShutdown(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{
              background: "var(--accent)",
              color: "#fff",
            }}
          >
            Shutdown
          </button>
        </header>

        {/* Main layout */}
        <div className="flex gap-0 max-w-5xl mx-auto">
          {/* Today column */}
          <main className="flex-1 px-6 py-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                Today
              </h2>
              <button
                onClick={() => setShowAddToday(true)}
                className="text-sm px-3 py-1 rounded-md transition-colors"
                style={{ color: "var(--accent)", background: "var(--accent-light)" }}
              >
                + Add task
              </button>
            </div>

            {showAddToday && (
              <AddTaskForm
                onAdd={handleAddToday}
                onCancel={() => setShowAddToday(false)}
              />
            )}

            <TaskList
              tasks={todayTasks}
              listId="today"
              onRefresh={refreshTask}
              onDelete={deleteTask}
            />

            {todayTasks.length === 0 && !showAddToday && (
              <p className="text-sm text-center py-12" style={{ color: "var(--muted)" }}>
                No tasks for today. Add one or drag from the backlog.
              </p>
            )}
          </main>

          {/* Backlog sidebar */}
          <aside
            className="w-72 border-l px-4 py-6 shrink-0"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                Backlog
              </h2>
              <button
                onClick={() => setShowAddBacklog(true)}
                className="text-sm px-3 py-1 rounded-md transition-colors"
                style={{ color: "var(--accent)", background: "var(--accent-light)" }}
              >
                + Add
              </button>
            </div>

            {showAddBacklog && (
              <AddTaskForm
                onAdd={handleAddBacklog}
                onCancel={() => setShowAddBacklog(false)}
                compact
              />
            )}

            <Backlog
              tasks={backlogTasks}
              onRefresh={refreshTask}
              onDelete={deleteTask}
            />
          </aside>
        </div>
      </div>

      <DragOverlay>
        {activeTask && (
          <div className="drag-overlay">
            <TaskCard
              task={activeTask}
              onRefresh={() => {}}
              onDelete={() => {}}
              overlay
            />
          </div>
        )}
      </DragOverlay>

      {showShutdown && (
        <ShutdownModal
          todayTasks={todayTasks}
          onConfirm={handleShutdown}
          onCancel={() => setShowShutdown(false)}
        />
      )}
    </DndContext>
  );
}
