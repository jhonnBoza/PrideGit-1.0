"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Activity, Project, Task } from "@/lib/types";
import { Empty, ErrorText, timeAgo } from "../ui";

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="card">
      <h2 className="mb-2 font-semibold">{title}</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    </section>
  );
}

// Explicación del proyecto en lenguaje sencillo, generada a pedido.
export function Summary({
  project,
  tasks,
  activity,
  onChanged,
}: {
  project: Project;
  tasks: Task[];
  activity: Activity[];
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { summary } = project;

  async function generate() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/projects/${project.id}/summary`, "POST");
      await onChanged();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const stats = [
    { label: "Tareas en curso", value: tasks.filter((t) => t.status === "active").length },
    { label: "Tareas hechas", value: tasks.filter((t) => t.status === "done").length },
    { label: "PRs e issues abiertos", value: activity.filter((a) => a.state === "open").length },
    { label: "Personas en el historial", value: new Set(activity.map((a) => a.author)).size },
  ];

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex flex-col-reverse">
            <dt className="text-xs opacity-60">{s.label}</dt>
            <dd className="text-2xl font-bold">{s.value}</dd>
          </div>
        ))}
      </dl>

      <ErrorText>{error}</ErrorText>
      {!summary && (
        <Empty title="Entiende este proyecto en un minuto">
          <p>La IA lee el README, el historial, las tareas y las decisiones, y te explica qué es, en qué va y qué sigue.</p>
          <button onClick={generate} disabled={busy} className="button mt-3">{busy ? "Leyendo el proyecto…" : "Explícame este proyecto"}</button>
        </Empty>
      )}

      {summary && (
        <>
          <section className="card border-accent/40 bg-accent/5">
            <h2 className="font-semibold">Qué es</h2>
            <p className="mt-1">{summary.what_is}</p>
            <h2 className="mt-4 font-semibold">En qué va</h2>
            <p className="mt-1">{summary.current_state}</p>
          </section>
          <div className="grid gap-4 md:grid-cols-2">
            <List title="Avances recientes" items={summary.highlights} />
            <List title="Qué sigue" items={summary.next_steps} />
            <List title="Quién está en qué" items={summary.people.map((p) => `${p.name}: ${p.focus}`)} />
            <List title="Riesgos y bloqueos" items={summary.risks} />
          </div>
          <p className="flex flex-wrap items-center gap-3 text-sm">
            <button onClick={generate} disabled={busy} className="button-soft">{busy ? "Leyendo el proyecto…" : "Volver a generar"}</button>
            <span className="opacity-60">
              Generado por IA {project.summary_at && timeAgo(project.summary_at)}. Puede equivocarse: confirma lo importante en el historial.
            </span>
          </p>
        </>
      )}
    </div>
  );
}
