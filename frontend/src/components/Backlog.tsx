"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import type { Task } from "@/lib/api";
import { TaskCard } from "./TaskCard";

interface Props {
  tasks: Task[];
  onRefresh: (t: Task) => void;
  onDelete: (id: string) => void;
}

export function Backlog({ tasks, onRefresh, onDelete }: Props) {
  const { setNodeRef } = useDroppable({ id: "backlog-drop" });

  return (
    <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
      <div ref={setNodeRef} className="min-h-16">
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            onRefresh={onRefresh}
            onDelete={onDelete}
          />
        ))}
        {tasks.length === 0 && (
          <p className="text-xs text-center py-8" style={{ color: "var(--muted)" }}>
            Drag tasks here to unschedule
          </p>
        )}
      </div>
    </SortableContext>
  );
}
