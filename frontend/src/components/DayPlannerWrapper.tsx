"use client";

import dynamic from "next/dynamic";
import type { Task } from "@/lib/api";

const DayPlanner = dynamic(
  () => import("./DayPlanner").then((m) => m.DayPlanner),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center min-h-screen" style={{ color: "var(--muted)" }}>
        Loading...
      </div>
    ),
  }
);

export function DayPlannerWrapper({
  initialTasks,
  today,
}: {
  initialTasks: Task[];
  today: string;
}) {
  return <DayPlanner initialTasks={initialTasks} today={today} />;
}
