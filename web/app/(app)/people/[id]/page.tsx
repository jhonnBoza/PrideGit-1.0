"use client";

import { MarkGithubIcon, PencilIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import { KindIcon, TaskIcon } from "@/components/icons";
import { useSession } from "@/components/AppShell";
import { Avatar, Badge, Empty, ErrorText, Loading, timeAgo } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { STATUS_LABEL, TASK_COLUMNS, type Activity, type Decision, type Member, type Task } from "@/lib/types";

const KIND = { commit: "Hizo un commit", pull: "Abrió un pull request", issue: "Reportó un issue" };

// Color de portada estable para cada persona.
const hueOf = (id: string) => parseInt(id.slice(0, 6), 16) % 360;

// Perfil de solo lectura: quién es y qué ha hecho en el equipo activo.
export default function PersonPage() {
  const { id } = useParams<{ id: string }>();
  const person = useSession().members.find((m) => m.id === id);
  if (!person) {
    return <Empty title="Esta persona no está en este equipo"><Link href="/team" className="underline">Ver el equipo</Link></Empty>;
  }
  return <Profile key={id} person={person} />;
}

function Profile({ person }: { person: Member }) {
  const { me, team } = useSession();
  const id = person.id;
  const github = person.github_username;

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [tasks, decisions, activity] = await Promise.all([
      must<Task[] | null>(
        supabase.from("work_items").select(TASK_COLUMNS).neq("source", "github")
          .or(`assignee_id.eq.${id},and(assignee_id.is.null,author_id.eq.${id})`)
          .order("updated_at", { ascending: false }).overrideTypes<Task[], { merge: false }>(),
      ),
      must<Decision[] | null>(
        supabase.from("decisions").select("id, title, rationale, decided_by, author_id, created_at")
          .eq("author_id", id).order("created_at", { ascending: false }).limit(20),
      ),
      github
        ? must<Activity[] | null>(
            supabase.from("activity").select("id, kind, title, body, author, url, state, happened_at")
              .eq("author", github).order("happened_at", { ascending: false }).limit(20),
          )
        : [],
    ]);
    return { tasks, decisions, activity };
  }, [id, github]);
  const { data, error } = useQuery(load);

  const hue = hueOf(person.id);
  const active = data?.tasks.filter((t) => t.status === "active") ?? [];
  const timeline = [
    ...(data?.tasks ?? []).map((t) => ({ id: t.id, date: t.created_at, icon: <TaskIcon status={t.status} />, text: `Tarea · ${STATUS_LABEL[t.status]}`, title: t.title })),
    ...(data?.decisions ?? []).map((d) => ({ id: d.id, date: d.created_at, icon: <KindIcon kind="decision" />, text: "Anotó una decisión", title: d.title })),
    ...(data?.activity ?? []).map((a) => ({ id: a.id, date: a.happened_at, icon: <KindIcon kind={a.kind} state={a.state} />, text: KIND[a.kind], title: a.title })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 15);

  const stats = [
    { label: "En curso", value: active.length },
    { label: "Hechas", value: data?.tasks.filter((t) => t.status === "done").length ?? 0 },
    { label: "Decisiones", value: data?.decisions.length ?? 0 },
  ];

  return (
    <>
      <header className="card overflow-hidden p-0">
        <div
          aria-hidden
          className="h-36 md:h-48"
          style={{ background: `linear-gradient(120deg, hsl(${hue} 65% 45%), hsl(${(hue + 60) % 360} 65% 35%))` }}
        />
        <div className="flex flex-col items-center gap-3 px-6 pb-5 text-center md:flex-row md:items-end md:text-left">
          <div className="-mt-14 rounded-full bg-background p-1">
            <Avatar name={person.display_name} url={person.avatar_url} size={120} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{person.display_name}</h1>
            <p className="opacity-75">{person.title ?? "Sin rol indicado"}</p>
            <p className="mt-1 flex flex-wrap justify-center gap-2 md:justify-start">
              <Badge tone="accent">{person.role === "lead" ? "Líder" : "Integrante"} de {team.name}</Badge>
            </p>
          </div>
          <dl className="flex gap-6">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse text-center">
                <dt className="text-xs opacity-60">{s.label}</dt>
                <dd className="text-xl font-bold">{s.value}</dd>
              </div>
            ))}
          </dl>
          {person.id === me.id && <Link href="/profile" className="button-soft"><PencilIcon /> Editar mi perfil</Link>}
        </div>
      </header>

      <ErrorText>{error}</ErrorText>
      <div className="mt-5 grid items-start gap-5 md:grid-cols-[1fr_2fr]">
        <div className="flex flex-col gap-5">
          <section className="card">
            <h2 className="font-semibold">Información</h2>
            <p className="mt-2 text-sm whitespace-pre-wrap">{person.bio ?? "Todavía no escribió nada sobre sí."}</p>
            {github && (
              <a href={`https://github.com/${github}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-accent">
                <MarkGithubIcon /> {github}
              </a>
            )}
          </section>
          <section className="card">
            <h2 className="font-semibold">Pregúntale sobre</h2>
            <p className="mt-2 flex flex-wrap gap-1">
              {person.skills.length > 0
                ? person.skills.map((s) => <Badge key={s}>{s}</Badge>)
                : <span className="text-sm opacity-60">Sin habilidades anotadas.</span>}
            </p>
          </section>
        </div>
        <div className="flex flex-col gap-5">
          <section className="card">
            <h2 className="font-semibold">Ahora está en</h2>
            {!data && !error && <Loading />}
            {data && active.length === 0 && <p className="mt-2 text-sm opacity-60">Nada registrado por ahora.</p>}
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {active.map((t) => <li key={t.id} className="flex gap-2"><span className="mt-0.5"><TaskIcon status={t.status} /></span>{t.title}</li>)}
            </ul>
          </section>
          <section className="card">
            <h2 className="font-semibold">Actividad en {team.name}</h2>
            {data && timeline.length === 0 && <p className="mt-2 text-sm opacity-60">Aún sin actividad.</p>}
            <ul className="mt-2 divide-y divide-line">
              {timeline.map((e) => (
                <li key={e.id} className="flex gap-3 py-3 text-sm">
                  <span className="mt-0.5">{e.icon}</span>
                  <div>
                    <p>{e.title}</p>
                    <p className="text-xs text-muted">{e.text} · {timeAgo(e.date)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
