"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useSession } from "@/components/AppShell";
import { DigestCard } from "@/components/DigestCard";
import { TaskDialog } from "@/components/TaskDialog";
import { TaskForm } from "@/components/TaskForm";
import { Badge, ErrorText, Loading, PageTitle } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { STATUS_LABEL, TASK_COLUMNS, type Task } from "@/lib/types";

type ProjectRow = { id: string; name: string; category: string };

export default function HomePage() {
  const { me, members, newAlerts } = useSession();
  const [open, setOpen] = useState<Task | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [projects, tasks] = await Promise.all([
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
    ]);
    return { projects, tasks };
  }, [me.id]);
  const { data, error, reload } = useQuery(load);

  const steps = [
    { done: Boolean(data?.projects.length), href: "/projects", text: "Agrega un proyecto (o carga el de ejemplo)" },
    { done: members.length > 1, href: "/team", text: "Invita a tu equipo con el código" },
    { done: Boolean(me.title || me.bio || me.skills.length), href: "/profile", text: "Completa tu perfil" },
  ];

  return (
    <>
      <PageTitle title={`Hola, ${me.display_name.split(" ")[0]}`} hint="Aquí ves qué te toca, qué cambió y si alguien ya está haciendo lo mismo que tú." />
      <ErrorText>{error}</ErrorText>
      {!data && !error && <Loading />}
      {data && (
        <div className="flex flex-col gap-6">
          {newAlerts > 0 && (
            <Link href="/alerts" className="rounded-lg border border-amber-500 bg-amber-500/10 p-4 hover:bg-amber-500/20">
              <strong>{newAlerts === 1 ? "Hay 1 posible trabajo repetido" : `Hay ${newAlerts} posibles trabajos repetidos`}</strong> en tu equipo. Revisar →
            </Link>
          )}

          {steps.some((s) => !s.done) && (
            <section className="card">
              <h2 className="font-semibold">Primeros pasos</h2>
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {steps.map((s) => (
                  <li key={s.href}>
                    {s.done ? (
                      <span className="opacity-50">✓ <s>{s.text}</s></span>
                    ) : (
                      <Link href={s.href} className="underline">○ {s.text}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-2 font-semibold">¿En qué trabajas hoy?</h2>
            <TaskForm projects={data.projects} onCreated={reload} />
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <section className="card">
              <h2 className="mb-2 font-semibold">Mis pendientes</h2>
              {data.tasks.length === 0 && <p className="text-sm opacity-70">No tienes tareas pendientes.</p>}
              <ul className="divide-y divide-foreground/10">
                {data.tasks.map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <button onClick={() => setOpen(task)} className="min-w-0 text-left hover:underline">
                      {task.title}
                      <span className="block text-xs opacity-60">
                        {data.projects.find((p) => p.id === task.project_id)?.name ?? "Sin proyecto"}
                      </span>
                    </button>
                    <Badge tone={task.status === "active" ? "accent" : "gray"}>{STATUS_LABEL[task.status]}</Badge>
                  </li>
                ))}
              </ul>
            </section>
            <DigestCard />
          </div>

          {data.projects.length > 0 && (
            <section>
              <h2 className="mb-2 font-semibold">Proyectos recientes</h2>
              <ul className="grid gap-3 sm:grid-cols-3">
                {data.projects.slice(0, 3).map((p) => (
                  <li key={p.id}>
                    <Link href={`/projects/${p.id}`} className="card flex items-center justify-between gap-2 hover:border-accent">
                      <span className="truncate font-medium">{p.name}</span>
                      <Badge>{p.category}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {open && <TaskDialog task={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}
