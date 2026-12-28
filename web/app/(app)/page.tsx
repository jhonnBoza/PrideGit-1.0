"use client";

import { AlertIcon, CheckCircleFillIcon, CircleIcon, RepoIcon, SparkleIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useSession } from "@/components/AppShell";
import { DigestCard } from "@/components/DigestCard";
import { HowItWorks } from "@/components/HowItWorks";
import { TaskIcon } from "@/components/icons";
import { TaskDialog } from "@/components/TaskDialog";
import { TaskForm } from "@/components/TaskForm";
import { Badge, ErrorText, Loading, timeAgo } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { STATUS_LABEL, TASK_COLUMNS, type Task } from "@/lib/types";

type ProjectRow = { id: string; name: string; category: string };
type Movement = { id: string; title: string; author: string; happened_at: string; project_id: string };

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
}

export default function HomePage() {
  const { me, members, newAlerts } = useSession();
  const [open, setOpen] = useState<Task | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [projects, tasks, recent] = await Promise.all([
      must<ProjectRow[] | null>(
        supabase.from("projects").select("id, name, category").order("created_at", { ascending: false }),
      ),
      // Lo mío: asignado a mí, o creado por mí y sin responsable.
      must<Task[] | null>(
        supabase
          .from("work_items")
          .select(TASK_COLUMNS)
          .in("status", ["todo", "active"])
          .neq("source", "github")
          .or(`assignee_id.eq.${me.id},and(assignee_id.is.null,author_id.eq.${me.id})`)
          .order("due_date", { ascending: true, nullsFirst: false })
          .overrideTypes<Task[], { merge: false }>(),
      ),
      must<Movement[] | null>(
        supabase.from("activity").select("id, title, author, happened_at, project_id")
          .order("happened_at", { ascending: false }).limit(6),
      ),
    ]);
    return { projects, tasks, recent };
  }, [me.id]);
  const { data, error, reload } = useQuery(load);

  const steps = [
    { done: Boolean(data?.projects.length), href: "/projects", text: "Agrega un proyecto (o carga el de ejemplo)" },
    { done: members.length > 1, href: "/team", text: "Invita a tu equipo con el código" },
    { done: Boolean(me.title || me.bio || me.skills.length), href: "/profile", text: "Completa tu perfil" },
  ];

  if (!data) return error ? <ErrorText>{error}</ErrorText> : <Loading />;

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <ErrorText>{error}</ErrorText>
        <section>
          <h1 className="mb-4 flex items-center gap-3 text-2xl font-semibold">
            <SparkleIcon size={24} className="text-accent" /> {greeting()}, {me.display_name.split(" ")[0]}
          </h1>
          <TaskForm projects={data.projects} onCreated={reload} />
        </section>

        {newAlerts > 0 && (
          <Link href="/alerts" className="flex items-center gap-3 rounded-md border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-sm hover:bg-amber-500/20">
            <AlertIcon className="shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="flex-1">
              <strong>{newAlerts === 1 ? "Hay 1 posible trabajo repetido" : `Hay ${newAlerts} posibles trabajos repetidos`}</strong> en tu equipo.
            </span>
            <span className="text-accent">Revisar</span>
          </Link>
        )}

        <section className="box">
          <h2 className="box-head">Mis pendientes <span className="counter">{data.tasks.length}</span></h2>
          {data.tasks.length === 0 && <p className="p-4 text-sm text-muted">No tienes tareas pendientes.</p>}
          <ul>
            {data.tasks.map((task) => (
              <li key={task.id} className="row">
                <span className="mt-0.5"><TaskIcon status={task.status} /></span>
                <div className="min-w-0 flex-1">
                  <button onClick={() => setOpen(task)} className="text-left font-semibold hover:text-accent">{task.title}</button>
                  <p className="text-xs text-muted">{data.projects.find((p) => p.id === task.project_id)?.name ?? "Sin proyecto"}</p>
                </div>
                <Badge tone={task.status === "active" ? "green" : "gray"}>{STATUS_LABEL[task.status]}</Badge>
              </li>
            ))}
          </ul>
        </section>

        <DigestCard />
        <HowItWorks open={data.projects.length === 0} />
      </div>

      <aside className="flex flex-col gap-6">
        {steps.some((s) => !s.done) && (
          <section className="card">
            <h2 className="text-sm font-semibold">Primeros pasos</h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {steps.map((s) => (
                <li key={s.href} className="flex gap-2">
                  {s.done ? (
                    <><CheckCircleFillIcon className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Hecho" /><s className="text-muted">{s.text}</s></>
                  ) : (
                    <><CircleIcon className="mt-0.5 shrink-0 text-muted" /><Link href={s.href} className="hover:text-accent hover:underline">{s.text}</Link></>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card">
          <h2 className="text-sm font-semibold">Lo último en los repositorios</h2>
          {data.recent.length === 0 && <p className="mt-2 text-sm text-muted">Conecta un repositorio a un proyecto y verás aquí sus cambios.</p>}
          <ol className="mt-4 ml-1 border-l border-line">
            {data.recent.map((m) => (
              <li key={m.id} className="relative pb-4 pl-5 text-sm last:pb-0">
                <span aria-hidden className="absolute top-1.5 -left-1 size-2 rounded-full bg-muted" />
                <p className="text-xs text-muted">{timeAgo(m.happened_at)} · {m.author}</p>
                <Link href={`/projects/${m.project_id}?tab=historial`} className="line-clamp-2 hover:text-accent">{m.title}</Link>
              </li>
            ))}
          </ol>
          {data.projects[0] && (
            <Link href="/projects" className="mt-4 flex items-center gap-2 text-xs text-muted hover:text-accent"><RepoIcon size={12} /> Ver todos los proyectos</Link>
          )}
        </section>
      </aside>
      {open && <TaskDialog task={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}
