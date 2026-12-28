"use client";

import { CheckCircleIcon, CheckIcon } from "@primer/octicons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/AppShell";
import { TeamIcon } from "@/components/icons";
import { Badge, Empty, ErrorText, Loading, PageTitle } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { STATUS_LABEL, type DayTask } from "@/lib/types";

const BUCKETS: [DayTask["bucket"], string][] = [
  ["late", "Vencidas"],
  ["today", "Para hoy"],
  ["week", "Próximos 7 días"],
  ["later", "Más adelante"],
  ["none", "Sin fecha"],
];

const load = () =>
  must<DayTask[] | null>(
    getSupabase().rpc("my_day", { p_today: new Date().toLocaleDateString("en-CA") }), // AAAA-MM-DD, hora local
  );

const dayMonth = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-PE", { weekday: "short", day: "numeric", month: "short" });

export default function DayPage() {
  const router = useRouter();
  const { team, switchTeam } = useSession();
  const { data, error, reload } = useQuery(load);
  const [failed, setFailed] = useState("");
  const [finished, setFinished] = useState<DayTask | null>(null);

  async function setStatus(task: DayTask, status: DayTask["status"]) {
    try {
      await must(getSupabase().rpc("set_my_task_status", { p_item: task.id, p_status: status }));
      setFailed("");
      setFinished(status === "done" ? task : null);
      await reload();
    } catch (cause) {
      setFailed((cause as Error).message);
    }
  }

  // Si es de otro grupo, primero entra a ese grupo.
  function open(task: DayTask) {
    const to = task.project_id ? `/projects/${task.project_id}?tab=tareas` : "/";
    if (task.team_id === team.id) router.push(to);
    else void switchTeam(task.team_id, to);
  }

  return (
    <>
      <PageTitle title="Mi día" hint="Lo que te toca en todos tus grupos, ordenado por fecha." />
      <ErrorText>{error || failed}</ErrorText>
      {finished && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-md border border-line bg-inset px-4 py-2 text-sm">
          <CheckCircleIcon className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="min-w-0 flex-1 truncate">Hecho: {finished.title}</span>
          <button onClick={() => void setStatus(finished, finished.status)} className="text-accent hover:underline">Deshacer</button>
        </p>
      )}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty title="Estás al día">No tienes tareas pendientes en ninguno de tus grupos.</Empty>}
      {BUCKETS.map(([bucket, label]) => {
        const tasks = data?.filter((t) => t.bucket === bucket) ?? [];
        if (tasks.length === 0) return null;
        return (
          <section key={bucket} className="box mb-6">
            <h2 className="box-head">{label} <span className="counter">{tasks.length}</span></h2>
            <ul>
              {tasks.map((task) => (
                <li key={task.id} className="row items-center">
                  <button
                    onClick={() => void setStatus(task, "done")}
                    aria-label={`Marcar como hecha: ${task.title}`}
                    title="Marcar como hecha"
                    className="group flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-muted hover:border-emerald-500"
                  >
                    <CheckIcon size={12} className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button onClick={() => open(task)} className="text-left font-semibold hover:text-accent">{task.title}</button>
                    <p className="flex flex-wrap items-center gap-1 text-xs text-muted">
                      <TeamIcon kind={task.team_kind} /> {task.team_name}
                      {task.project_name && ` · ${task.project_name}`}
                    </p>
                  </div>
                  {task.due_date && <Badge tone={bucket === "late" ? "red" : bucket === "today" ? "amber" : "gray"}>{dayMonth(task.due_date)}</Badge>}
                  <Badge tone={task.status === "active" ? "green" : "gray"}>{STATUS_LABEL[task.status]}</Badge>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
