"use client";

import { MarkGithubIcon, RepoIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AppShell";
import { Languages } from "@/components/icons";
import { ProjectFields, readProjectForm } from "@/components/ProjectFields";
import { Badge, Empty, ErrorText, Loading, Modal, PageTitle, timeAgo } from "@/components/ui";
import { api } from "@/lib/api";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { PROJECT_COLUMNS, type Project, type TaskStatus } from "@/lib/types";

type Row = Project & { work_items: { status: TaskStatus }[] };

const load = () =>
  must<Row[] | null>(
    getSupabase()
      .from("projects")
      .select(`${PROJECT_COLUMNS}, work_items(status)`)
      .order("created_at", { ascending: false })
      .overrideTypes<Row[], { merge: false }>(),
  );

export default function ProjectsPage() {
  const router = useRouter();
  const { me, team } = useSession();
  const { data: projects, error, reload } = useQuery(load);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  // En la URL, para poder abrirlo desde el «+» de cualquier pantalla.
  const creating = useSearchParams().has("new");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const categories = [...new Set(projects?.map((p) => p.category))].sort();
  const shown = projects?.filter(
    (p) =>
      (!category || p.category === category) &&
      `${p.name} ${p.description ?? ""} ${p.repo ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );

  const create = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setMessage("");
      try {
        const values = readProjectForm(event.currentTarget);
        setBusy("Creando…");
        const project = await must<{ id: string } | null>(
          getSupabase()
            .from("projects")
            .insert({ ...values, team_id: team.id, created_by: me.id })
            .select("id")
            .single(),
        );
        // El proyecto trae su historial al abrirse por primera vez.
        router.push(`/projects/${project.id}`);
      } catch (cause) {
        setMessage((cause as Error).message);
        setBusy("");
      }
    },
    [me.id, router, team.id],
  );

  async function createDemo() {
    setMessage("");
    setBusy("Creando ejemplo…");
    try {
      const { id } = await api<{ id: string }>("/api/demo", "POST");
      router.push(`/projects/${id}`);
    } catch (cause) {
      setMessage((cause as Error).message);
      setBusy("");
      await reload();
    }
  }

  return (
    <>
      <PageTitle title="Proyectos" hint="Cada proyecto junta su historial, sus tareas y lo que se decidió, con el nombre y la categoría que tú elijas.">
        <button onClick={() => router.push("/projects?new=1")} className="button"><RepoIcon /> Nuevo proyecto</button>
      </PageTitle>
      <ErrorText>{error || (!creating && message)}</ErrorText>
      {!projects && !error && <Loading />}

      {projects?.length === 0 && (
        <Empty title="Todavía no hay proyectos">
          <p>Agrega un repositorio tuyo, crea uno vacío o mira cómo funciona con datos ficticios.</p>
          <button onClick={createDemo} disabled={Boolean(busy)} className="button-soft mt-3">
            {busy || "Cargar un proyecto de ejemplo"}
          </button>
        </Empty>
      )}

      {projects && projects.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar proyecto"
            placeholder="Buscar un proyecto…"
            className="field mt-0 min-w-48 flex-1 text-sm"
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoría" className="field mt-0 w-auto text-sm">
            <option value="">Todas las categorías</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {projects && projects.length > 0 && shown?.length === 0 && <p className="py-6 text-muted">Ningún proyecto coincide.</p>}

      <ul className="mt-2 divide-y divide-line">
        {shown?.map((project) => {
          const tasks = project.work_items.filter((t) => t.status !== "dropped");
          const done = tasks.filter((t) => t.status === "done").length;
          return (
            <li key={project.id} className="flex flex-col gap-3 py-6 sm:flex-row sm:items-start sm:gap-8">
              <div className="min-w-0 flex-1">
                <h2 className="flex flex-wrap items-center gap-2">
                  <RepoIcon className="shrink-0 text-muted" />
                  <Link href={`/projects/${project.id}`} className="text-lg font-semibold text-accent hover:underline">{project.name}</Link>
                  <Badge>{project.category}</Badge>
                </h2>
                <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-muted">
                  {project.summary?.what_is ?? project.description ?? "Sin descripción todavía."}
                </p>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <Languages names={project.languages.slice(0, 3)} />
                  <span className="inline-flex items-center gap-1">
                    {project.repo ? <><MarkGithubIcon size={12} /> {project.repo}</> : "Sin repositorio"}
                  </span>
                  {project.synced_at && <span>Actualizado {timeAgo(project.synced_at)}</span>}
                </p>
              </div>
              {tasks.length > 0 && (
                <div className="w-full sm:w-40">
                  <div className="h-2 overflow-hidden rounded-full bg-foreground/10">
                    <div className="h-full bg-emerald-600" style={{ width: `${(done / tasks.length) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{done} de {tasks.length} tareas hechas</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {creating && (
        <Modal title="Nuevo proyecto" onClose={() => router.replace("/projects")}>
          <form onSubmit={create} className="flex flex-col gap-3">
            <ProjectFields categories={categories} />
            <ErrorText>{message}</ErrorText>
            <button disabled={Boolean(busy)} className="button">{busy || "Crear proyecto"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
