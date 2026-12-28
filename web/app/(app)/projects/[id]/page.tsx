"use client";

import { GearIcon, HistoryIcon, HomeIcon, LightBulbIcon, MarkGithubIcon, ProjectIcon, RepoIcon, SparkleIcon, SyncIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Chat } from "@/components/Chat";
import { Languages } from "@/components/icons";
import { History } from "@/components/project/History";
import { Memory } from "@/components/project/Memory";
import { Settings } from "@/components/project/Settings";
import { Summary } from "@/components/project/Summary";
import { TaskBoard } from "@/components/TaskBoard";
import { TaskForm } from "@/components/TaskForm";
import { Badge, Empty, ErrorText, Loading, timeAgo } from "@/components/ui";
import { api } from "@/lib/api";
import { githubHeaders } from "@/lib/github-connection";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { PROJECT_COLUMNS, TASK_COLUMNS, type Activity, type Project, type Task } from "@/lib/types";

const TABS = [
  { id: "resumen", label: "Resumen", icon: HomeIcon },
  { id: "tareas", label: "Tareas", icon: ProjectIcon },
  { id: "historial", label: "Historial", icon: HistoryIcon },
  { id: "memoria", label: "Decisiones y notas", icon: LightBulbIcon },
  { id: "preguntar", label: "Preguntar", icon: SparkleIcon },
  { id: "ajustes", label: "Ajustes", icon: GearIcon },
];

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const tab = useSearchParams().get("tab") ?? "resumen";
  const router = useRouter();

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [project, tasks, activity] = await Promise.all([
      must<Project | null>(
        supabase.from("projects").select(PROJECT_COLUMNS).eq("id", id).maybeSingle()
          .overrideTypes<Project, { merge: false }>(),
      ),
      must<Task[] | null>(
        supabase.from("work_items").select(TASK_COLUMNS).eq("project_id", id).order("created_at", { ascending: false })
          .overrideTypes<Task[], { merge: false }>(),
      ),
      must<Activity[] | null>(
        supabase.from("activity").select("id, kind, title, body, author, url, state, happened_at")
          .eq("project_id", id).order("happened_at", { ascending: false }).limit(300)
          .overrideTypes<Activity[], { merge: false }>(),
      ),
    ]);
    return { project: project as Project | null, tasks, activity };
  }, [id]);
  const { data, error, reload } = useQuery(load);

  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const sync = useCallback(async () => {
    setSyncing(true);
    setSyncError("");
    try {
      await api(`/api/projects/${id}/sync`, "POST", undefined, githubHeaders());
      await reload();
    } catch (cause) {
      setSyncError((cause as Error).message);
    } finally {
      setSyncing(false);
    }
  }, [id, reload]);

  // Un proyecto recién creado con repositorio trae su historial solo, una vez.
  const project = data?.project;
  const autoSynced = useRef("");
  const repoToSync = project?.repo && !project.synced_at ? project.repo : "";
  useEffect(() => {
    if (!repoToSync || autoSynced.current === repoToSync) return;
    autoSynced.current = repoToSync;
     
    void sync();
  }, [repoToSync, sync]);

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <Loading />;
  if (!project) {
    return <Empty title="Este proyecto no existe"><Link href="/projects" className="underline">Volver a proyectos</Link></Empty>;
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-xl">
            <RepoIcon size={20} className="text-muted" />
            <Link href="/projects" className="text-accent hover:underline">Proyectos</Link>
            <span className="text-muted">/</span>
            <span className="font-semibold">{project.name}</span> <Badge tone="accent">{project.category}</Badge>
          </h1>
          {project.description && <p className="mt-1 max-w-2xl text-sm opacity-75">{project.description}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            {project.repo ? (
              <a href={`https://github.com/${project.repo}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-accent"><MarkGithubIcon size={12} /> {project.repo}</a>
            ) : (
              "Sin repositorio conectado"
            )}
            {project.synced_at && <span>Actualizado {timeAgo(project.synced_at)}</span>}
            <Languages names={project.languages} />
          </p>
        </div>
        {project.repo && (
          <button onClick={() => void sync()} disabled={syncing} className="button-soft">
            <SyncIcon className={syncing ? "animate-spin" : ""} /> {syncing ? "Trayendo de GitHub…" : "Actualizar desde GitHub"}
          </button>
        )}
      </div>
      <ErrorText>{syncError}</ErrorText>

      <nav aria-label="Secciones del proyecto" className="my-5 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => router.replace(`/projects/${id}?tab=${t.id}`, { scroll: false })}
            className="flex items-center gap-2 border-b-2 border-transparent px-3 py-2 text-sm whitespace-nowrap hover:border-line aria-[current=page]:border-accent aria-[current=page]:font-semibold"
          >
            <t.icon className="text-muted" /> {t.label}
            {t.id === "tareas" && <span className="counter">{data.tasks.filter((x) => x.status === "todo" || x.status === "active").length}</span>}
          </button>
        ))}
      </nav>

      {tab === "resumen" && <Summary project={project} tasks={data.tasks} activity={data.activity} onChanged={reload} />}
      {tab === "tareas" && (
        <div className="flex flex-col gap-5">
          <TaskForm projectId={id} onCreated={reload} />
          <TaskBoard tasks={data.tasks} onChanged={reload} />
        </div>
      )}
      {tab === "historial" && <History activity={data.activity} hasRepo={Boolean(project.repo)} />}
      {tab === "memoria" && <Memory projectId={id} onTaskCreated={reload} />}
      {tab === "preguntar" && (
        <Chat
          projectId={id}
          examples={["¿De qué trata este proyecto?", "¿Qué se hizo últimamente?", "¿Qué decisiones se tomaron y por qué?", "¿Qué falta por hacer?"]}
        />
      )}
      {tab === "ajustes" && <Settings key={project.id} project={project} onSaved={reload} />}
    </>
  );
}
