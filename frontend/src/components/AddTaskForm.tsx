"use client";

import { useState } from "react";

interface Props {
  onAdd: (title: string, estimatedMinutes?: number) => void;
  onCancel: () => void;
  compact?: boolean;
}

export function AddTaskForm({ onAdd, onCancel, compact }: Props) {
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState("");

  function submit() {
    const t = title.trim();
    if (!t) return;
    const est = parseInt(minutes);
    onAdd(t, isNaN(est) ? undefined : est);
  }

  return (
    <div
      className="rounded-lg border p-3 mb-3 space-y-2"
      style={{ background: "var(--surface)", borderColor: "var(--accent)" }}
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") onCancel();
        }}
        placeholder="Task title..."
        className="w-full bg-transparent text-sm outline-none"
        style={{ color: "var(--text)" }}
      />
      {!compact && (
        <input
          type="number"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          placeholder="Estimated minutes (optional)"
          className="w-full bg-transparent text-xs outline-none"
          style={{ color: "var(--muted)" }}
        />
      )}
      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          className="text-xs px-3 py-1 rounded"
          style={{ color: "var(--muted)" }}
        >
          Cancel
        </button>
        <button
          onClick={submit}
          className="text-xs px-3 py-1 rounded"
          style={{ background: "var(--accent)", color: "#fff" }}
        >
          Add
        </button>
      </div>
    </div>
  );
}
