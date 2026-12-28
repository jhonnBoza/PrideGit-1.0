"use client";

import { CopyIcon, MarkGithubIcon, PersonAddIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/components/AppShell";
import { Avatar, Badge, ErrorText, Loading, PageTitle } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { TASK_COLUMNS, type Task } from "@/lib/types";

const load = async () => {
  const supabase = getSupabase();
  const [tasks, alerts, decisions] = await Promise.all([
    must<Task[] | null>(
      supabase.from("work_items").select(TASK_COLUMNS).neq("source", "github").overrideTypes<Task[], { merge: false }>(),
    ),
    must<{ status: string }[] | null>(supabase.from("alerts").select("status")),
    must<{ id: string }[] | null>(supabase.from("decisions").select("id")),
  ]);
  return { tasks, alerts, decisions };
};

export default function TeamPage() {
  const { me, team, members, reload } = useSession();
  const { data, error } = useQuery(load);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(team.join_code);
      setCopied(true);
    } catch {
      setMessage("No se pudo copiar. Selecciona el código a mano.");
    }
  }

  async function leave() {
    if (!window.confirm(`¿Salir de «${team.name}»? Dejarás de ver sus proyectos. Para volver necesitarás el código.`)) return;
    try {
      await must(getSupabase().rpc("leave_team"));
      await reload();
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }

  const stats = data && [
    { label: "Tareas en curso", value: data.tasks.filter((t) => t.status === "active").length },
    { label: "Tareas hechas", value: data.tasks.filter((t) => t.status === "done").length },
    { label: "Repetidos confirmados", value: data.alerts.filter((a) => a.status === "confirmed").length },
    { label: "Decisiones guardadas", value: data.decisions.length },
  ];

  return (
    <>
      <PageTitle title={team.name} hint="Quién es quién y en qué está cada persona, sin tener que preguntar." />
      <ErrorText>{error || message}</ErrorText>

      <section className="card mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><PersonAddIcon className="text-muted" /> Invita a tu equipo</h2>
          <p className="text-sm opacity-70">Comparte este código: lo escriben al crear su cuenta.</p>
        </div>
        <div className="flex items-center gap-2">
          <code className="rounded-md bg-foreground/10 px-3 py-2 font-mono text-lg tracking-widest">{team.join_code}</code>
          <button onClick={copy} className="button-soft"><CopyIcon /> {copied ? "Copiado" : "Copiar"}</button>
        </div>
      </section>

      {stats && (
        <dl className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="card flex flex-col-reverse">
              <dt className="text-xs opacity-60">{s.label}</dt>
              <dd className="text-2xl font-bold">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {!data && !error && <Loading />}
      <ul className="grid gap-4 md:grid-cols-2">
        {members.map((member) => {
          const active = data?.tasks.filter((t) => t.status === "active" && (t.assignee_id ?? t.author_id) === member.id) ?? [];
          return (
            <li key={member.id} className="card">
              <div className="flex items-center gap-3">
                <Avatar name={member.display_name} url={member.avatar_url} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold"><Link href={`/people/${member.id}`} className="text-accent hover:underline">{member.display_name}</Link>{member.id === me.id && " (tú)"}</p>
                  <p className="truncate text-sm opacity-70">{member.title ?? "Sin rol indicado"}</p>
                </div>
                {member.role === "lead" && <Badge tone="accent">Líder</Badge>}
              </div>
              {member.bio && <p className="mt-3 text-sm">{member.bio}</p>}
              {member.skills.length > 0 && (
                <p className="mt-3 flex flex-wrap gap-1">{member.skills.map((s) => <Badge key={s}>{s}</Badge>)}</p>
              )}
              <p className="mt-3 text-xs font-semibold opacity-60">Ahora en</p>
              {active.length === 0 ? (
                <p className="text-sm opacity-60">Nada registrado</p>
              ) : (
                <ul className="list-disc pl-5 text-sm">
                  {active.slice(0, 4).map((t) => <li key={t.id}>{t.title}</li>)}
                  {active.length > 4 && <li className="opacity-60">y {active.length - 4} más</li>}
                </ul>
              )}
              {member.github_username && (
                <a href={`https://github.com/${member.github_username}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-muted hover:text-accent">
                  <MarkGithubIcon size={12} /> {member.github_username}
                </a>
              )}
            </li>
          );
        })}
      </ul>

      <button onClick={leave} className="mt-8 text-sm underline opacity-60 hover:opacity-100">Salir de este equipo</button>
    </>
  );
}
