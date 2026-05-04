"use client";

import { useState } from "react";
import type { Task } from "@/lib/api";

interface Props {
  todayTasks: Task[];
  onConfirm: (rollIncomplete: boolean) => void;
  onCancel: () => void;
}

export function ShutdownModal({ todayTasks, onConfirm, onCancel }: Props) {
  const [roll, setRoll] = useState(true);
  const [loading, setLoading] = useState(false);

  const done = todayTasks.filter((t) => t.status === "done");
  const incomplete = todayTasks.filter((t) => t.status !== "done");

  async function handleConfirm() {
    setLoading(true);
    await onConfirm(roll);
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div
        className="w-full max-w-md rounded-xl p-6 shadow-xl"
        style={{ background: "var(--surface)" }}
      >
        <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--text)" }}>
          End of day
        </h2>
        <p className="text-sm mb-6" style={{ color: "var(--muted)" }}>
          {done.length} task{done.length !== 1 ? "s" : ""} completed,{" "}
          {incomplete.length} incomplete.
        </p>

        {incomplete.length > 0 && (
          <ul className="mb-5 space-y-1">
            {incomplete.map((t) => (
              <li key={t._id} className="text-sm flex items-center gap-2" style={{ color: "var(--muted)" }}>
                <span className="w-2 h-2 rounded-full inline-block" style={{ background: "#d1d5db" }} />
                {t.title}
              </li>
            ))}
          </ul>
        )}

        {incomplete.length > 0 && (
          <label className="flex items-center gap-3 mb-6 cursor-pointer">
            <input
              type="checkbox"
              checked={roll}
              onChange={(e) => setRoll(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm" style={{ color: "var(--text)" }}>
              Roll {incomplete.length} incomplete task{incomplete.length !== 1 ? "s" : ""} to tomorrow
            </span>
          </label>
        )}

        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-sm"
            style={{ color: "var(--muted)", background: "var(--bg)" }}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: "var(--accent)", color: "#fff", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Shutting down..." : "Complete day"}
          </button>
        </div>
      </div>
    </div>
  );
}
