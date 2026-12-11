import { describe, expect, it } from "vitest";
import { createWorkTask, isStoredWorkTask, sortWorkTasks, type WorkTask } from "@/lib/workTasks";

const baseTask: WorkTask = {
  id: "task-1",
  title: "Retornar contato",
  dueDate: "2026-12-15",
  priority: "Média",
  leadId: 10,
  completed: false,
  createdAt: "2026-12-11T12:00:00.000Z",
};

describe("Organização de tarefas do painel", () => {
  it("exige um título real para criar uma tarefa", () => {
    expect(() => createWorkTask({ title: "   ", dueDate: "", priority: "Baixa", leadId: null }, "id", "agora")).toThrow("A tarefa precisa de um título.");
  });

  it("ordena pendências por prazo e mantém concluídas por último", () => {
    const later = { ...baseTask, id: "later", dueDate: "2026-12-20" };
    const completed = { ...baseTask, id: "done", dueDate: "2026-12-01", completed: true };
    expect(sortWorkTasks([completed, later, baseTask]).map((task) => task.id)).toEqual(["task-1", "later", "done"]);
  });

  it("prioriza tarefas de prioridade alta quando o prazo é o mesmo", () => {
    const high = { ...baseTask, id: "high", priority: "Alta" as const };
    expect(sortWorkTasks([baseTask, high]).map((task) => task.id)).toEqual(["high", "task-1"]);
  });

  it("não aceita dados incompletos recuperados do navegador", () => {
    expect(isStoredWorkTask({ ...baseTask, title: undefined })).toBe(false);
    expect(isStoredWorkTask(baseTask)).toBe(true);
  });
});
