import {
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock3,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  createWorkTask,
  isStoredWorkTask,
  sortWorkTasks,
  type WorkPriority,
  type WorkTask,
} from "@/lib/workTasks";

const STORAGE_KEY = "anne-admin-work-tasks-v1";

type TaskFilter = "Pendentes" | "Concluídas" | "Todas";

export function WorkOrganization({ leads }: { leads: { id: number; nome: string }[] }) {
  const [tasks, setTasks] = useState<WorkTask[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<WorkPriority>("Média");
  const [leadId, setLeadId] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("Pendentes");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: unknown = JSON.parse(stored);
        if (Array.isArray(parsed)) setTasks(parsed.filter(isStoredWorkTask));
      }
    } catch {
      toast.error("Não foi possível recuperar as tarefas salvas neste navegador.");
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (storageReady) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [storageReady, tasks]);

  const orderedTasks = useMemo(() => sortWorkTasks(tasks), [tasks]);
  const visibleTasks = orderedTasks.filter((task) => {
    if (filter === "Pendentes") return !task.completed;
    if (filter === "Concluídas") return task.completed;
    return true;
  });
  const today = new Date().toISOString().slice(0, 10);
  const pendingCount = tasks.filter((task) => !task.completed).length;
  const overdueCount = tasks.filter((task) => !task.completed && task.dueDate && task.dueDate < today).length;

  const addTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const task = createWorkTask(
        { title, dueDate, priority, leadId: leadId ? Number(leadId) : null },
        window.crypto.randomUUID(),
        new Date().toISOString(),
      );
      setTasks((current) => [...current, task]);
      setTitle("");
      setDueDate("");
      setPriority("Média");
      setLeadId("");
      setFilter("Pendentes");
      toast.success("Tarefa adicionada à sua organização.");
    } catch {
      toast.error("Digite um título para criar a tarefa.");
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <form onSubmit={addTask} className="h-fit rounded-3xl border border-border bg-card p-6 shadow-sm xl:col-span-4">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
          <ClipboardList className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold text-foreground">Nova tarefa</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Organize próximos passos, prazos e contatos relacionados ao trabalho.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="task-title" className="text-xs font-semibold text-foreground">O que precisa ser feito? *</label>
            <input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={140}
              placeholder="Ex.: Revisar proposta do cliente"
              className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-date" className="text-xs font-semibold text-foreground">Prazo</label>
              <input
                id="task-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="task-priority" className="text-xs font-semibold text-foreground">Prioridade</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(event) => setPriority(event.target.value as WorkPriority)}
                className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-primary"
              >
                <option value="Alta">Alta</option>
                <option value="Média">Média</option>
                <option value="Baixa">Baixa</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="task-lead" className="text-xs font-semibold text-foreground">Relacionar a um contato</label>
            <select
              id="task-lead"
              value={leadId}
              onChange={(event) => setLeadId(event.target.value)}
              className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-xs outline-none focus:border-primary"
            >
              <option value="">Nenhum contato</option>
              {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.nome}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-ocean w-full rounded-xl px-5 py-3 text-sm font-semibold">
            Adicionar tarefa
          </button>
        </div>
        <p className="mt-4 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
          Suas tarefas pessoais ficam salvas neste navegador. Projetos e mensagens continuam no banco de dados.
        </p>
      </form>

      <section className="rounded-3xl border border-border bg-card p-6 shadow-sm xl:col-span-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-primary">Minha rotina</p>
            <h2 className="mt-1 font-display text-xl font-bold text-foreground">Tarefas e próximos passos</h2>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="rounded-full bg-secondary px-3 py-1.5 font-semibold text-primary">{pendingCount} pendente(s)</span>
            {overdueCount > 0 && <span className="rounded-full bg-destructive/10 px-3 py-1.5 font-semibold text-destructive">{overdueCount} atrasada(s)</span>}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-b border-border pb-4" role="group" aria-label="Filtrar tarefas">
          {(["Pendentes", "Concluídas", "Todas"] as TaskFilter[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              aria-pressed={filter === item}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${filter === item ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}
            >
              {item}
            </button>
          ))}
        </div>

        {visibleTasks.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <CheckCircle2 className="h-9 w-9 text-primary" />
            <h3 className="mt-4 font-display text-lg font-bold text-foreground">
              {filter === "Concluídas" ? "Nenhuma tarefa concluída ainda" : "Tudo organizado por aqui"}
            </h3>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              {filter === "Concluídas" ? "As tarefas finalizadas aparecerão nesta lista." : "Adicione uma tarefa para acompanhar seu próximo passo com clareza."}
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {visibleTasks.map((task) => {
              const relatedLead = leads.find((lead) => lead.id === task.leadId);
              const overdue = !task.completed && task.dueDate && task.dueDate < today;
              return (
                <li key={task.id} className={`rounded-2xl border p-4 transition-colors ${task.completed ? "border-border bg-background/60 opacity-70" : overdue ? "border-destructive/30 bg-destructive/5" : "border-border bg-background"}`}>
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, completed: !item.completed } : item))}
                      aria-label={task.completed ? `Reabrir tarefa ${task.title}` : `Concluir tarefa ${task.title}`}
                      className="mt-0.5 shrink-0 text-primary transition-transform hover:scale-110"
                    >
                      {task.completed ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold text-foreground ${task.completed ? "line-through" : ""}`}>{task.title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
                        {task.dueDate && (
                          <span className={`inline-flex items-center gap-1.5 ${overdue ? "font-semibold text-destructive" : ""}`}>
                            {overdue ? <Clock3 className="h-3.5 w-3.5" /> : <CalendarDays className="h-3.5 w-3.5" />}
                            {new Date(`${task.dueDate}T12:00:00`).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                        <span className={`rounded-full px-2 py-0.5 font-medium ${task.priority === "Alta" ? "bg-destructive/10 text-destructive" : task.priority === "Média" ? "bg-secondary text-primary" : "bg-muted text-muted-foreground"}`}>
                          Prioridade {task.priority.toLowerCase()}
                        </span>
                        {relatedLead && <span className="inline-flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5" />{relatedLead.nome}</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTasks((current) => current.filter((item) => item.id !== task.id));
                        toast.success("Tarefa removida.");
                      }}
                      aria-label={`Excluir tarefa ${task.title}`}
                      className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {task.completed && <span className="mt-2 ml-8 inline-flex items-center gap-1 text-[11px] text-primary"><Check className="h-3 w-3" />Concluída</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
