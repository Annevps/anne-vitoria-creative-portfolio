import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Database,
  ExternalLink,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import { WorkOrganization } from "@/components/WorkOrganization";
import { PROFILE, whatsappHref } from "@/data/portfolio";
import { ANNE_BUCKET_IMAGENS, anneDb, urlImagemProjeto } from "@/lib/anneSupabase";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Espaço de Gestão | Anne Vitória" },
      { name: "description", content: "Gestão profissional de projetos, contatos e organização do trabalho." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Espaço de Gestão | Anne Vitória" },
      { property: "og:description", content: "Área administrativa privada do portfólio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

interface DbProject {
  id: number;
  titulo: string;
  descricao: string | null;
  link: string;
  categoria: string | null;
  github_url: string | null;
  destaque: boolean | null;
  publicado?: boolean | null;
  imagem_path: string | null;
  atualizado_em: string | null;
}

interface DbLead {
  id: number;
  nome: string;
  email: string;
  zap: string | null;
  descricao: string;
  status: string;
  criado_em: string | null;
}

type DashboardTab = "overview" | "projects" | "messages" | "organization";

const ADMIN_NAV: { id: DashboardTab; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "projects", label: "Projetos", icon: FolderKanban },
  { id: "messages", label: "Mensagens", icon: Mail },
  { id: "organization", label: "Organização", icon: ListChecks },
];

const TAB_COPY: Record<DashboardTab, { eyebrow: string; title: string; description: string }> = {
  overview: { eyebrow: "Resumo profissional", title: "Visão geral", description: "Acompanhe o que precisa da sua atenção hoje." },
  projects: { eyebrow: "Portfólio", title: "Gestão de projetos", description: "Cadastre, edite e publique seus projetos reais." },
  messages: { eyebrow: "Relacionamento", title: "Contatos e oportunidades", description: "Organize cada conversa e mantenha o atendimento em dia." },
  organization: { eyebrow: "Rotina de trabalho", title: "Minha organização", description: "Planeje tarefas, prazos e próximos passos." },
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function MetricCard({ icon: Icon, label, value, detail }: { icon: LucideIcon; label: string; value: number; detail: string }) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/35">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">{value}</p>
        </div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary"><Icon className="h-4.5 w-4.5" /></span>
      </div>
      <p className="mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground">{detail}</p>
    </article>
  );
}

function leadWhatsApp(lead: DbLead): string | null {
  if (!lead.zap) return null;
  const digits = lead.zap.replace(/\D/g, "");
  if (!digits) return null;
  const withCountry = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(`Olá ${lead.nome}! Sou Anne Vitória e estou retornando seu contato pelo meu portfólio.`)}`;
}

function DashboardPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [projects, setProjects] = useState<DbProject[]>([]);
  const [leads, setLeads] = useState<DbLead[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [leadSearch, setLeadSearch] = useState("");
  const [leadFilter, setLeadFilter] = useState("Todos");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState("Desenvolvimento Web");
  const [destaque, setDestaque] = useState(false);
  const [githubUrl, setGithubUrl] = useState("");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    const { data, error } = await anneDb.from("projetos").select("*").order("criado_em", { ascending: false });
    if (error) toast.error("Não foi possível carregar os projetos.");
    else setProjects((data as DbProject[]) ?? []);
    setLoadingProjects(false);
  }, []);

  const loadLeads = useCallback(async () => {
    setLoadingLeads(true);
    const { data, error } = await anneDb.from("formleads").select("*").order("criado_em", { ascending: false });
    if (error) toast.error("Não foi possível carregar as mensagens.");
    else setLeads((data as DbLead[]) ?? []);
    setLoadingLeads(false);
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await anneDb.auth.getSession();
      if (!data.session) {
        navigate({ to: "/login", replace: true });
        return;
      }
      const { data: admin } = await anneDb.from("admins").select("user_id").eq("user_id", data.session.user.id).maybeSingle();
      if (!admin) {
        await anneDb.auth.signOut();
        navigate({ to: "/login", replace: true });
        return;
      }
      setChecking(false);
      await Promise.all([loadProjects(), loadLeads()]);
    })();
  }, [navigate, loadProjects, loadLeads]);

  const resetForm = () => {
    setEditingId(null);
    setTitulo("");
    setDescricao("");
    setCategoria("Desenvolvimento Web");
    setDestaque(false);
    setGithubUrl("");
    setLink("");
    setFile(null);
    setPreviewUrl("");
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    if (selected) setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleSaveProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = titulo.trim();
    const cleanLink = link.trim();
    const cleanGithub = githubUrl.trim();
    if (!cleanTitle) return toast.error("Digite o título do projeto.");
    if (!/^https?:\/\/.+/i.test(cleanLink)) return toast.error("O link publicado precisa começar com http:// ou https://");
    if (cleanGithub && !/^https?:\/\/.+/i.test(cleanGithub)) return toast.error("O link do GitHub precisa começar com http:// ou https://");
    if (!editingId && !file) return toast.error("Escolha uma imagem de apresentação para o projeto.");
    if (file && !ALLOWED_TYPES.includes(file.type)) return toast.error("A imagem precisa ser JPG, PNG ou WebP.");
    if (file && file.size > MAX_IMAGE_BYTES) return toast.error("A imagem ultrapassa o limite de 5 MB.");

    setSaving(true);
    let uploadedPath: string | null = null;
    try {
      if (file) {
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await anneDb.storage.from(ANNE_BUCKET_IMAGENS).upload(path, file, { contentType: file.type, cacheControl: "3600" });
        if (uploadError) throw uploadError;
        uploadedPath = path;
      }
      if (editingId) {
        const old = projects.find((project) => project.id === editingId);
        const payload: Record<string, unknown> = { titulo: cleanTitle, descricao: descricao.trim(), link: cleanLink, categoria, github_url: cleanGithub || null, destaque };
        if (uploadedPath) payload["imagem_path"] = uploadedPath;
        const { error } = await anneDb.from("projetos").update(payload).eq("id", editingId);
        if (error) throw error;
        if (uploadedPath && old?.imagem_path) await anneDb.storage.from(ANNE_BUCKET_IMAGENS).remove([old.imagem_path]);
        toast.success("Projeto atualizado com sucesso!");
      } else {
        const { error } = await anneDb.from("projetos").insert({ titulo: cleanTitle, descricao: descricao.trim(), link: cleanLink, categoria, github_url: cleanGithub || null, destaque, imagem_path: uploadedPath, publicado: true });
        if (error) throw error;
        toast.success("Projeto adicionado com sucesso!");
      }
      resetForm();
      await loadProjects();
    } catch {
      if (uploadedPath) await anneDb.storage.from(ANNE_BUCKET_IMAGENS).remove([uploadedPath]);
      toast.error("Não foi possível salvar o projeto.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (project: DbProject) => {
    setEditingId(project.id);
    setTitulo(project.titulo);
    setDescricao(project.descricao ?? "");
    setCategoria(project.categoria ?? "Desenvolvimento Web");
    setDestaque(Boolean(project.destaque));
    setGithubUrl(project.github_url ?? "");
    setLink(project.link);
    setFile(null);
    setPreviewUrl(urlImagemProjeto(project.imagem_path));
    setActiveTab("projects");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProject = async (project: DbProject) => {
    if (!window.confirm(`Excluir o projeto "${project.titulo}"? Essa ação não pode ser desfeita.`)) return;
    const { error } = await anneDb.from("projetos").delete().eq("id", project.id);
    if (error) return toast.error("Não foi possível excluir o projeto.");
    if (project.imagem_path) await anneDb.storage.from(ANNE_BUCKET_IMAGENS).remove([project.imagem_path]);
    if (editingId === project.id) resetForm();
    toast.success("Projeto excluído.");
    await loadProjects();
  };

  const togglePublished = async (project: DbProject) => {
    const nextState = !project.publicado;
    const { error } = await anneDb.from("projetos").update({ publicado: nextState }).eq("id", project.id);
    if (error) return toast.error("Não foi possível alterar o status de publicação.");
    toast.success(nextState ? "Projeto publicado no portfólio!" : "Projeto movido para rascunho.");
    await loadProjects();
  };

  const updateLeadStatus = async (leadId: number, status: string) => {
    const { error } = await anneDb.from("formleads").update({ status }).eq("id", leadId);
    if (error) return toast.error("Erro ao atualizar o status da mensagem.");
    setLeads((current) => current.map((lead) => lead.id === leadId ? { ...lead, status } : lead));
    toast.success(`Atendimento atualizado para "${status}".`);
  };

  const deleteLead = async (lead: DbLead) => {
    if (!window.confirm(`Excluir a mensagem de ${lead.nome}?`)) return;
    const { error } = await anneDb.from("formleads").delete().eq("id", lead.id);
    if (error) return toast.error("Não foi possível excluir a mensagem.");
    setLeads((current) => current.filter((item) => item.id !== lead.id));
    toast.success("Mensagem removida.");
  };

  const handleSignOut = async () => {
    await anneDb.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  const visibleProjects = useMemo(() => {
    const query = projectSearch.trim().toLowerCase();
    return projects.filter((project) => !query || project.titulo.toLowerCase().includes(query) || (project.categoria ?? "").toLowerCase().includes(query));
  }, [projectSearch, projects]);

  const visibleLeads = useMemo(() => {
    const query = leadSearch.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesFilter = leadFilter === "Todos" || lead.status === leadFilter;
      const matchesSearch = !query || lead.nome.toLowerCase().includes(query) || lead.email.toLowerCase().includes(query) || lead.descricao.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [leadFilter, leadSearch, leads]);

  if (checking) {
    return (
      <div className="hero-petrol flex min-h-screen items-center justify-center px-4">
        <div className="text-center"><BrandLogo className="mx-auto h-16 w-28" /><p className="mt-5 font-mono text-xs text-cyan-glow">Preparando seu espaço de trabalho...</p></div>
      </div>
    );
  }

  const newLeadsCount = leads.filter((lead) => lead.status === "Novo").length;
  const inProgressCount = leads.filter((lead) => lead.status === "Em andamento").length;
  const publishedCount = projects.filter((project) => project.publicado).length;
  const draftCount = projects.length - publishedCount;
  const tabCopy = TAB_COPY[activeTab];

  return (
    <div className="min-h-screen bg-surface/45">
      <header className="hero-petrol relative overflow-hidden border-b border-cyan-glow/15">
        <div className="bg-cyan-grid pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-11 w-20" />
            <div className="border-l border-cyan-glow/20 pl-3">
              <p className="font-display text-sm font-bold text-hero-foreground">AV Gestão</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-cyan-glow">Espaço profissional</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/" className="inline-flex items-center gap-2 rounded-xl border border-cyan-glow/20 bg-hero-surface/50 px-3.5 py-2 text-xs font-medium text-hero-muted transition-colors hover:border-cyan-glow/50 hover:text-hero-foreground">
              <Globe2 className="h-3.5 w-3.5" />Ver site
            </Link>
            <button type="button" onClick={handleSignOut} className="inline-flex items-center gap-2 rounded-xl border border-cyan-glow/20 bg-hero-surface/50 px-3.5 py-2 text-xs font-medium text-hero-muted transition-colors hover:border-cyan-glow/50 hover:text-hero-foreground">
              <LogOut className="h-3.5 w-3.5" />Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="rounded-3xl border border-border bg-card p-3 shadow-sm lg:sticky lg:top-6">
            <div className="hidden px-3 pb-3 pt-2 lg:block">
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Menu de gestão</p>
            </div>
            <nav aria-label="Navegação do painel" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-3 text-left text-xs font-semibold transition-colors lg:w-full ${active ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:bg-secondary hover:text-primary"}`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                    {item.id === "messages" && newLeadsCount > 0 && <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] ${active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary text-primary-foreground"}`}>{newLeadsCount}</span>}
                  </button>
                );
              })}
            </nav>
            <div className="mt-3 hidden rounded-2xl bg-secondary/70 p-4 lg:block">
              <Database className="h-4 w-4 text-primary" />
              <p className="mt-2 text-xs font-semibold text-foreground">Dados conectados</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">Projetos e mensagens sincronizados com seu banco.</p>
            </div>
          </aside>

          <main className="min-w-0">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">{tabCopy.eyebrow}</p>
                <h1 className="mt-1.5 font-display text-3xl font-bold text-foreground">{tabCopy.title}</h1>
                <p className="mt-1.5 text-sm text-muted-foreground">{tabCopy.description}</p>
              </div>
              <button type="button" onClick={() => void Promise.all([loadProjects(), loadLeads()])} className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:border-primary/40 hover:text-primary">
                <RefreshCw className={`h-3.5 w-3.5 ${loadingProjects || loadingLeads ? "animate-spin" : ""}`} />Atualizar dados
              </button>
            </div>

            {activeTab === "overview" && (
              <div className="space-y-6">
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumo dos dados">
                  <MetricCard icon={Globe2} label="Projetos publicados" value={publishedCount} detail={`${projects.length} projeto(s) cadastrado(s) no total`} />
                  <MetricCard icon={Clock3} label="Rascunhos" value={draftCount} detail="Projetos ainda não exibidos no site" />
                  <MetricCard icon={Mail} label="Novos contatos" value={newLeadsCount} detail="Mensagens aguardando primeiro retorno" />
                  <MetricCard icon={Users} label="Em atendimento" value={inProgressCount} detail="Conversas atualmente em andamento" />
                </section>

                <section className="hero-petrol relative overflow-hidden rounded-3xl border border-cyan-glow/20 p-6 sm:p-7">
                  <div className="bg-cyan-grid pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
                  <div className="relative flex flex-wrap items-center justify-between gap-5">
                    <div className="max-w-xl">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-cyan-glow">Seu espaço, seu ritmo</p>
                      <h2 className="mt-2 font-display text-2xl font-bold text-hero-foreground">Olá, Anne. O que vamos organizar hoje?</h2>
                      <p className="mt-2 text-sm leading-relaxed text-hero-muted">Publique um projeto, retorne um contato ou planeje suas próximas tarefas.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setActiveTab("projects")} className="btn-ocean inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"><Plus className="h-4 w-4" />Novo projeto</button>
                      <button type="button" onClick={() => setActiveTab("organization")} className="inline-flex items-center gap-2 rounded-xl border border-cyan-glow/25 bg-hero-surface/50 px-4 py-2.5 text-xs font-semibold text-hero-foreground"><ListChecks className="h-4 w-4" />Planejar rotina</button>
                    </div>
                  </div>
                </section>

                <div className="grid gap-6 xl:grid-cols-2">
                  <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="font-mono text-[10px] uppercase tracking-widest text-primary">Relacionamento</p><h2 className="mt-1 font-display text-lg font-bold text-foreground">Contatos recentes</h2></div>
                      <button type="button" onClick={() => setActiveTab("messages")} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Ver todos<ArrowRight className="h-3.5 w-3.5" /></button>
                    </div>
                    {leads.length === 0 ? <p className="mt-6 rounded-2xl bg-background p-5 text-sm text-muted-foreground">Nenhuma mensagem recebida ainda.</p> : (
                      <ul className="mt-4 divide-y divide-border">
                        {leads.slice(0, 4).map((lead) => (
                          <li key={lead.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary font-display text-xs font-bold text-primary">{lead.nome.trim().charAt(0).toUpperCase()}</span>
                            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-foreground">{lead.nome}</p><p className="truncate text-[11px] text-muted-foreground">{lead.email}</p></div>
                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${lead.status === "Novo" ? "bg-secondary text-primary" : "bg-muted text-muted-foreground"}`}>{lead.status}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="font-mono text-[10px] uppercase tracking-widest text-primary">Portfólio</p><h2 className="mt-1 font-display text-lg font-bold text-foreground">Projetos recentes</h2></div>
                      <button type="button" onClick={() => setActiveTab("projects")} className="inline-flex items-center gap-1 text-xs font-semibold text-primary">Gerenciar<ArrowRight className="h-3.5 w-3.5" /></button>
                    </div>
                    {projects.length === 0 ? <p className="mt-6 rounded-2xl bg-background p-5 text-sm text-muted-foreground">Nenhum projeto cadastrado ainda.</p> : (
                      <ul className="mt-4 divide-y divide-border">
                        {projects.slice(0, 4).map((project) => (
                          <li key={project.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                            {project.imagem_path ? <img src={urlImagemProjeto(project.imagem_path)} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <span className="inline-flex h-10 w-14 items-center justify-center rounded-lg bg-secondary text-primary"><BriefcaseBusiness className="h-4 w-4" /></span>}
                            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-foreground">{project.titulo}</p><p className="truncate text-[11px] text-muted-foreground">{project.categoria ?? "Sem categoria"}</p></div>
                            <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${project.publicado ? "text-primary" : "text-muted-foreground"}`}><span className={`h-1.5 w-1.5 rounded-full ${project.publicado ? "bg-primary" : "bg-muted-foreground"}`} />{project.publicado ? "Publicado" : "Rascunho"}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            )}

            {activeTab === "projects" && (
              <div className="grid items-start gap-6 xl:grid-cols-12">
                <form onSubmit={handleSaveProject} noValidate className="rounded-3xl border border-border bg-card p-6 shadow-sm xl:col-span-5">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">{editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</span>
                    <div><h2 className="font-display text-xl font-bold text-foreground">{editingId ? "Editar projeto" : "Novo projeto"}</h2><p className="text-[11px] text-muted-foreground">Os dados aparecem no portfólio após a publicação.</p></div>
                  </div>
                  <div className="mt-6 space-y-4">
                    <div><label htmlFor="p-titulo" className="text-xs font-semibold text-foreground">Título *</label><input id="p-titulo" type="text" maxLength={100} required value={titulo} onChange={(event) => setTitulo(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" /></div>
                    <div>
                      <label htmlFor="p-imagem" className="text-xs font-semibold text-foreground">Imagem de apresentação {editingId ? "(opcional)" : "*"}</label>
                      <input id="p-imagem" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs" />
                      {previewUrl && <img src={previewUrl} alt="Prévia do projeto" className="mt-3 max-h-40 w-full rounded-xl border border-border object-cover" />}
                    </div>
                    <div><label htmlFor="p-desc" className="text-xs font-semibold text-foreground">Descrição curta</label><textarea id="p-desc" rows={3} maxLength={500} value={descricao} onChange={(event) => setDescricao(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" /></div>
                    <div><label htmlFor="p-cat" className="text-xs font-semibold text-foreground">Categoria</label><select id="p-cat" value={categoria} onChange={(event) => setCategoria(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"><option value="Desenvolvimento Web">Desenvolvimento Web</option><option value="Sistemas">Sistemas</option><option value="Interfaces">Interfaces</option><option value="Outros">Outros</option></select></div>
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm"><input type="checkbox" checked={destaque} onChange={(event) => setDestaque(event.target.checked)} /><span>Destacar na seleção principal</span></label>
                    <div><label htmlFor="p-link" className="text-xs font-semibold text-foreground">Link publicado *</label><input id="p-link" type="url" required placeholder="https://" value={link} onChange={(event) => setLink(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" /></div>
                    <div><label htmlFor="p-github" className="text-xs font-semibold text-foreground">Link do GitHub (opcional)</label><input id="p-github" type="url" placeholder="https://github.com/Annevps/..." value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} className="mt-2 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary" /></div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button type="submit" disabled={saving} className="btn-ocean rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60">{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Adicionar projeto"}</button>
                      {editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground">Cancelar</button>}
                    </div>
                  </div>
                </form>

                <section className="rounded-3xl border border-border bg-card p-6 shadow-sm xl:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><h2 className="font-display text-xl font-bold text-foreground">Projetos cadastrados</h2><p className="mt-1 text-[11px] text-muted-foreground">{projects.length} item(ns) sincronizado(s) com o banco</p></div>
                    <div className="relative w-full sm:w-56"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" /><input value={projectSearch} onChange={(event) => setProjectSearch(event.target.value)} placeholder="Buscar projeto..." aria-label="Buscar projetos cadastrados" className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-xs outline-none focus:border-primary" /></div>
                  </div>
                  {loadingProjects ? <p className="mt-6 text-sm text-muted-foreground">Carregando projetos...</p> : visibleProjects.length === 0 ? <div className="mt-6 rounded-2xl bg-background p-8 text-center"><FolderKanban className="mx-auto h-7 w-7 text-primary" /><p className="mt-3 text-sm text-muted-foreground">{projects.length === 0 ? "Nenhum projeto cadastrado ainda." : "Nenhum projeto encontrado para essa busca."}</p></div> : (
                    <ul className="mt-5 space-y-3">
                      {visibleProjects.map((project) => (
                        <li key={project.id} className="rounded-2xl border border-border bg-background/70 p-4 transition-colors hover:border-primary/30">
                          <div className="flex flex-wrap items-center gap-4">
                            {project.imagem_path ? <img src={urlImagemProjeto(project.imagem_path)} alt={project.titulo} className="h-16 w-24 rounded-xl object-cover" /> : <span className="inline-flex h-16 w-24 items-center justify-center rounded-xl bg-secondary text-primary"><FolderKanban className="h-5 w-5" /></span>}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2"><strong className="truncate font-display text-sm text-foreground">{project.titulo}</strong>{project.destaque && <Star className="h-3.5 w-3.5 shrink-0 fill-primary text-primary" />}</div>
                              <p className="mt-1 text-xs text-muted-foreground">{project.categoria ?? "Sem categoria"}</p>
                              <a href={project.link} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-primary">Abrir projeto<ArrowUpRight className="h-3 w-3" /></a>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button type="button" onClick={() => togglePublished(project)} className={`rounded-full border px-3 py-1.5 text-[11px] font-medium ${project.publicado ? "border-primary/35 bg-secondary text-primary" : "border-border text-muted-foreground"}`}>{project.publicado ? "Publicado" : "Publicar"}</button>
                              <button type="button" onClick={() => startEdit(project)} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-[11px] font-medium hover:border-primary hover:text-primary"><Pencil className="h-3 w-3" />Editar</button>
                              <button type="button" onClick={() => deleteProject(project)} aria-label={`Excluir projeto ${project.titulo}`} className="rounded-full border border-destructive/25 p-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" /></button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}

            {activeTab === "messages" && (
              <section className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-center lg:justify-between">
                  <div><h2 className="font-display text-xl font-bold text-foreground">Caixa de contatos</h2><p className="mt-1 text-xs text-muted-foreground">{leads.length} mensagem(ns) · {newLeadsCount} nova(s) · {inProgressCount} em andamento</p></div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" /><input value={leadSearch} onChange={(event) => setLeadSearch(event.target.value)} placeholder="Buscar contato..." aria-label="Buscar contatos" className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-xs outline-none focus:border-primary sm:w-56" /></div>
                    <select value={leadFilter} onChange={(event) => setLeadFilter(event.target.value)} aria-label="Filtrar contatos por status" className="rounded-xl border border-border bg-background px-3 py-2.5 text-xs outline-none focus:border-primary"><option value="Todos">Todos os status</option><option value="Novo">Novo</option><option value="Em andamento">Em andamento</option><option value="Respondido">Respondido</option></select>
                  </div>
                </div>
                {loadingLeads ? <p className="mt-6 text-sm text-muted-foreground">Carregando mensagens...</p> : visibleLeads.length === 0 ? <div className="py-14 text-center"><Mail className="mx-auto h-8 w-8 text-primary" /><p className="mt-3 text-sm text-muted-foreground">{leads.length === 0 ? "Nenhuma mensagem recebida ainda." : "Nenhum contato encontrado com esses filtros."}</p></div> : (
                  <ul className="mt-5 space-y-4">
                    {visibleLeads.map((lead) => {
                      const whatsapp = leadWhatsApp(lead);
                      return (
                        <li key={lead.id} className={`rounded-2xl border p-5 ${lead.status === "Novo" ? "border-primary/35 bg-secondary/25" : "border-border bg-background/60"}`}>
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary font-display text-sm font-bold text-primary">{lead.nome.trim().charAt(0).toUpperCase()}</span>
                              <div className="min-w-0"><strong className="font-display text-base text-foreground">{lead.nome}</strong><p className="truncate text-xs text-muted-foreground">{lead.email}</p>{lead.criado_em && <p className="mt-1 font-mono text-[10px] text-muted-foreground">{new Date(lead.criado_em).toLocaleString("pt-BR")}</p>}</div>
                            </div>
                            <select aria-label={`Alterar status da mensagem de ${lead.nome}`} value={lead.status} onChange={(event) => updateLeadStatus(lead.id, event.target.value)} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium outline-none focus:border-primary"><option value="Novo">Novo</option><option value="Em andamento">Em andamento</option><option value="Respondido">Respondido</option></select>
                          </div>
                          <p className="mt-4 whitespace-pre-wrap rounded-xl border border-border bg-card p-4 text-sm leading-relaxed text-foreground">{lead.descricao}</p>
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                            <a href={`mailto:${lead.email}?subject=${encodeURIComponent("Retorno sobre seu contato pelo portfólio")}`} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-medium hover:border-primary hover:text-primary"><Mail className="h-3.5 w-3.5" />Responder por e-mail</a>
                            {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-medium hover:border-primary hover:text-primary"><MessageCircle className="h-3.5 w-3.5" />Chamar no WhatsApp</a>}
                            <button type="button" onClick={() => { setActiveTab("organization"); toast.info(`Crie uma tarefa relacionada a ${lead.nome}.`); }} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-medium hover:border-primary hover:text-primary"><ListChecks className="h-3.5 w-3.5" />Criar próximo passo</button>
                            <button type="button" onClick={() => deleteLead(lead)} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-destructive/25 px-3 py-1.5 text-[11px] font-medium text-destructive hover:bg-destructive/10"><Trash2 className="h-3.5 w-3.5" />Excluir</button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {activeTab === "organization" && <WorkOrganization leads={leads} />}
          </main>
        </div>
      </div>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 pb-6 pt-2 text-[10px] text-muted-foreground sm:px-6">
        <p>AV Gestão · {PROFILE.fullName}</p>
        <a href={whatsappHref()} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">Precisa de atendimento? WhatsApp<ExternalLink className="h-3 w-3" /></a>
      </footer>
    </div>
  );
}
