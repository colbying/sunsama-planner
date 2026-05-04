import { DayPlannerWrapper } from "@/components/DayPlannerWrapper";
import type { Task } from "@/lib/api";

async function fetchTasks(date: string): Promise<Task[]> {
  const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";
  try {
    const [todayRes, backlogRes] = await Promise.all([
      fetch(`${backendUrl}/tasks?date=${date}`, { cache: "no-store" }),
      fetch(`${backendUrl}/tasks?unscheduled=true`, { cache: "no-store" }),
    ]);
    const today: Task[] = todayRes.ok ? await todayRes.json() : [];
    const backlog: Task[] = backlogRes.ok ? await backlogRes.json() : [];
    return [...today, ...backlog];
  } catch {
    return [];
  }
}

export default async function Home() {
  const today = new Date().toISOString().split("T")[0];
  const tasks = await fetchTasks(today);

  return <DayPlannerWrapper initialTasks={tasks} today={today} />;
}
