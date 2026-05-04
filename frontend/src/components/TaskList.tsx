"use client";

import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import type { Task } from "@/lib/api";
import { TaskCard } from "./TaskCard";

interface Props {
  tasks: Task[];
  listId: string;
  onRefresh: (t: Task) => void;
  onDelete: (id: string) => void;
}

export function TaskList({ tasks, listId, onRefresh, onDelete }: Props) {
  const { setNodeRef } = useDroppable({ id: `${listId}-drop` });

  return (
    <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
      <div ref={setNodeRef} className="min-h-8">
        {tasks.map((task) => (
          <TaskCard
            key={task._id}
            task={task}
            onRefresh={onRefresh}
            onDelete={onDelete}
          />
        ))}
      </div>
    </SortableContext>
  );
}
