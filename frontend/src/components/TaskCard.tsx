"use client";

import { useState, useEffect, useRef } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task, TaskStatus } from "@/lib/api";
import { api } from "@/lib/api";

interface Props {
  task: Task;
  onRefresh: (t: Task) => void;
  onDelete: (id: string) => void;
  overlay?: boolean;
}

const STATUS_COLORS: Record<TaskStatus, string> = {
  todo: "#d1d5db",
  doing: "#3b5bdb",
  done: "#22c55e",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  doing: "In progress",
  done: "Done",
};

export function TaskCard({ task, onRefresh, onDelete, overlay }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    task.estimated_minutes?.toString() ?? ""
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsed, setElapsed] = useState((task.actual_minutes ?? 0) * 60);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task._id, disabled: overlay });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerRunning]);

  useEffect(() => {
    if (editingTitle) titleRef.current?.focus();
  }, [editingTitle]);

  function formatElapsed(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  async function saveTitle() {
    if (title === task.title) return setEditingTitle(false);
    const updated = await api.updateTask(task._id, { title });
    onRefresh(updated);
    setEditingTitle(false);
  }

  async function cycleStatus() {
    const next: Record<TaskStatus, TaskStatus> = { todo: "doing", doing: "done", done: "todo" };
    const updated = await api.updateTask(task._id, { status: next[task.status] });
    onRefresh(updated);
  }

  async function toggleTimer() {
    if (timerRunning) {
      setTimerRunning(false);
      const actualMinutes = Math.ceil(elapsed / 60);
      const updated = await api.updateTask(task._id, { actual_minutes: actualMinutes });
      onRefresh(updated);
    } else {
      setTimerRunning(true);
      if (task.status === "todo") {
        const updated = await api.updateTask(task._id, { status: "doing" });
        onRefresh(updated);
      }
    }
  }

  async function saveDetails() {
    const patch: Partial<Task> = {};
    if (notes !== (task.notes ?? "")) patch.notes = notes;
    const est = parseInt(estimatedMinutes);
    if (!isNaN(est) && est !== task.estimated_minutes) patch.estimated_minutes = est;
    if (Object.keys(patch).length > 0) {
      const updated = await api.updateTask(task._id, patch);
      onRefresh(updated);
    }
  }

  const isDone = task.status === "done";

  return (
    <div
      ref={setNodeRef}
      className="group rounded-lg mb-2 border transition-shadow"
      style={{
        ...style,
        background: "var(--surface)",
        borderColor: "var(--border)",
        boxShadow: overlay ? "0 4px 12px rgba(0,0,0,0.1)" : undefined,
      }}
    >
      {/* Main row */}
      <div className="flex items-center gap-3 px-3 py-2.5">
        {/* Drag handle */}
        {!overlay && (
          <span
            {...attributes}
            {...listeners}
            className="cursor-grab text-gray-300 hover:text-gray-400 shrink-0 select-none"
            title="Drag to reorder"
          >
            ⠿
          </span>
        )}

        {/* Status dot */}
        <button
          onClick={cycleStatus}
          className="w-4 h-4 rounded-full shrink-0 border-2 transition-colors"
          style={{
            borderColor: STATUS_COLORS[task.status],
            background: task.status === "done" ? STATUS_COLORS[task.status] : "transparent",
          }}
          title={`Status: ${STATUS_LABELS[task.status]}`}
        />

        {/* Title */}
        <div className="flex-1 min-w-0">
          {editingTitle ? (
            <input
              ref={titleRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveTitle();
                if (e.key === "Escape") { setTitle(task.title); setEditingTitle(false); }
              }}
              className="w-full bg-transparent text-sm outline-none border-b"
              style={{ borderColor: "var(--accent)", color: "var(--text)" }}
            />
          ) : (
            <span
              className="text-sm cursor-text truncate block"
              style={{
                color: isDone ? "var(--done)" : "var(--text)",
                textDecoration: isDone ? "line-through" : undefined,
              }}
              onClick={() => setEditingTitle(true)}
            >
              {task.title}
            </span>
          )}
        </div>

        {/* Estimated time badge */}
        {task.estimated_minutes && (
          <span className="text-xs shrink-0" style={{ color: "var(--muted)" }}>
            {task.estimated_minutes}m
          </span>
        )}

        {/* Timer */}
        <button
          onClick={toggleTimer}
          className="text-xs px-2 py-0.5 rounded shrink-0 transition-colors"
          style={{
            background: timerRunning ? "#fee2e2" : "var(--accent-light)",
            color: timerRunning ? "#dc2626" : "var(--accent)",
          }}
          title={timerRunning ? "Stop timer" : "Start timer"}
        >
          {timerRunning ? `■ ${formatElapsed(elapsed)}` : "▶"}
        </button>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-xs shrink-0 transition-transform"
          style={{ color: "var(--muted)", transform: expanded ? "rotate(180deg)" : undefined }}
        >
          ▾
        </button>

        {/* Delete */}
        <button
          onClick={() => onDelete(task._id)}
          className="text-xs shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: "#ef4444" }}
          title="Delete task"
        >
          ✕
        </button>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="px-3 pb-3 pt-0 space-y-2 border-t" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-4 pt-2">
            <label className="text-xs" style={{ color: "var(--muted)" }}>
              Estimated (min)
              <input
                type="number"
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                onBlur={saveDetails}
                className="ml-2 w-16 text-xs border rounded px-1 py-0.5 bg-transparent"
                style={{ borderColor: "var(--border)", color: "var(--text)" }}
              />
            </label>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Actual: {task.actual_minutes != null ? `${task.actual_minutes}m` : timerRunning ? formatElapsed(elapsed) : "—"}
            </span>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={saveDetails}
            placeholder="Notes..."
            rows={2}
            className="w-full text-xs border rounded px-2 py-1.5 resize-none bg-transparent"
            style={{ borderColor: "var(--border)", color: "var(--text)" }}
          />
        </div>
      )}
    </div>
  );
}
