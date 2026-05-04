export type TaskStatus = "todo" | "doing" | "done";

export interface Task {
  _id: string;
  title: string;
  scheduled_date: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  status: TaskStatus;
  notes: string | null;
  position: number;
  created_at: string;
}

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  getTasks: (date: string) =>
    req<Task[]>(`/tasks?date=${date}`),

  getBacklog: () =>
    req<Task[]>(`/tasks?unscheduled=true`),

  createTask: (body: Partial<Task>) =>
    req<Task>("/tasks", { method: "POST", body: JSON.stringify(body) }),

  updateTask: (id: string, patch: Partial<Task>) =>
    req<Task>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),

  deleteTask: (id: string) =>
    req<void>(`/tasks/${id}`, { method: "DELETE" }),

  reorderTasks: (ids: string[]) =>
    req<void>("/tasks/reorder", { method: "POST", body: JSON.stringify(ids) }),

  shutdown: (date: string, tomorrow: string, rollIncomplete: boolean) =>
    req(`/days/${date}/shutdown`, {
      method: "POST",
      body: JSON.stringify({ roll_incomplete: rollIncomplete, tomorrow_date: tomorrow }),
    }),
};
