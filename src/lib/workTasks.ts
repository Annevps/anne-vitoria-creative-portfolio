export type WorkPriority = "Alta" | "Média" | "Baixa";

export interface WorkTask {
  id: string;
  title: string;
  dueDate: string;
  priority: WorkPriority;
  leadId: number | null;
  completed: boolean;
  createdAt: string;
}

export interface WorkTaskInput {
  title: string;
  dueDate: string;
  priority: WorkPriority;
  leadId: number | null;
}

const PRIORITY_ORDER: Record<WorkPriority, number> = { Alta: 0, Média: 1, Baixa: 2 };

export function createWorkTask(input: WorkTaskInput, id: string, createdAt: string): WorkTask {
  const title = input.title.trim();
  if (!title) throw new Error("A tarefa precisa de um título.");
  return {
    id,
    title,
    dueDate: input.dueDate,
    priority: input.priority,
    leadId: input.leadId,
    completed: false,
    createdAt,
  };
}

export function sortWorkTasks(tasks: WorkTask[]): WorkTask[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const aDate = a.dueDate || "9999-12-31";
    const bDate = b.dueDate || "9999-12-31";
    if (aDate !== bDate) return aDate.localeCompare(bDate);
    return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  });
}

export function isStoredWorkTask(value: unknown): value is WorkTask {
  if (!value || typeof value !== "object") return false;
  const task = value as Partial<WorkTask>;
  return (
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.dueDate === "string" &&
    (task.priority === "Alta" || task.priority === "Média" || task.priority === "Baixa") &&
    (typeof task.leadId === "number" || task.leadId === null) &&
    typeof task.completed === "boolean" &&
    typeof task.createdAt === "string"
  );
}
