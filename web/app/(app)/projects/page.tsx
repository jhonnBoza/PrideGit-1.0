"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { useSession } from "@/components/AppShell";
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
  const [creating, setCreating] = useState(false);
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
        <button onClick={() => setCreating(true)} className="button">Nuevo proyecto</button>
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
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {["", ...categories].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className="rounded-full border border-foreground/20 px-3 py-1 text-sm aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white"
            >
              {c || "Todos"}
            </button>
          ))}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar proyecto"
            placeholder="Buscar"
            className="field mt-0 ml-auto max-w-48 py-1"
          />
        </div>
      )}
      {projects && projects.length > 0 && shown?.length === 0 && <p className="opacity-70">Ningún proyecto coincide.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown?.map((project) => {
          const tasks = project.work_items.filter((t) => t.status !== "dropped");
          const done = tasks.filter((t) => t.status === "done").length;
          return (
            <li key={project.id}>
              <Link href={`/projects/${project.id}`} className="card flex h-full flex-col gap-2 hover:border-accent">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{project.name}</h2>
                  <Badge tone="accent">{project.category}</Badge>
                </div>
                <p className="line-clamp-3 flex-1 text-sm opacity-75">
                  {project.summary?.what_is ?? project.description ?? "Sin descripción todavía."}
                </p>
                {tasks.length > 0 && (
                  <div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                      <div className="h-full bg-accent" style={{ width: `${(done / tasks.length) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs opacity-60">{done} de {tasks.length} tareas hechas</p>
                  </div>
                )}
                <p className="truncate text-xs opacity-60">
                  {project.repo ?? "Sin repositorio"}
                  {project.synced_at && ` · actualizado ${timeAgo(project.synced_at)}`}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      {creating && (
        <Modal title="Nuevo proyecto" onClose={() => setCreating(false)}>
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
