"use client";

import { AlertIcon, CheckCircleIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { useSession } from "./AppShell";
import { ErrorText, Modal } from "./ui";

const loadProjects = () =>
  must<{ id: string; name: string }[] | null>(
    getSupabase().from("projects").select("id, name").order("created_at", { ascending: false }),
  );

// Convierte un mensaje del chat en una tarea o en una decisión del proyecto.
export function FromMessage({ body, author, onClose }: { body: string; author: string; onClose: () => void }) {
  const { me, team, members } = useSession();
  const { data: projects, error: loadError } = useQuery(loadProjects);
  const [kind, setKind] = useState<"task" | "decision">("task");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ text: string; alert: boolean } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim() || undefined;
    setSaving(true);
    setError("");
    try {
      const title = text("title");
      if (kind === "task") {
        const result = await api<{ alerts: unknown[]; checked: boolean }>("/api/work-items", "POST", {
          title,
          // Repetir el mismo texto empeora la comparación con otras tareas.
          description: body === title ? undefined : body.slice(0, 1000),
          project_id: text("project"),
          assignee_id: text("assignee"),
          due_date: text("due"),
          status: "todo",
        });
        setSaved({
          alert: result.alerts.length > 0,
          text: !result.checked
            ? "Tarea creada, pero la IA no respondió y no se pudo revisar si está repetida."
            : result.alerts.length > 0
              ? "Tarea creada. Ojo: alguien ya hace algo parecido."
              : "Tarea creada. No encontré trabajo parecido.",
        });
      } else {
        await must(
          getSupabase().from("decisions").insert({
            team_id: team.id,
            author_id: me.id,
            project_id: text("project") ?? null,
            title,
            rationale: text("rationale") ?? null,
            decided_by: author,
          }),
        );
        setSaved({ alert: false, text: "Decisión guardada en la memoria del equipo." });
      }
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Guardar del chat" onClose={onClose}>
      {saved ? (
        <div role="status" className="flex flex-col gap-4 text-sm">
          <p className="flex items-center gap-2">
            {saved.alert ? <AlertIcon className="shrink-0 text-amber-600 dark:text-amber-400" /> : <CheckCircleIcon className="shrink-0 text-emerald-600 dark:text-emerald-400" />}
            {saved.text}
          </p>
          <div className="flex justify-end gap-2">
            {saved.alert && <Link href="/alerts" className="button-soft">Ver alerta</Link>}
            <button onClick={onClose} className="button">Listo</button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 text-sm">
          <div className="grid grid-cols-2 gap-2">
            {([["task", "Tarea"], ["decision", "Decisión"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)} className={`${kind === value ? "button" : "button-soft"} justify-center`}>
                {label}
              </button>
            ))}
          </div>
          <label>
            {kind === "task" ? "¿Qué hay que hacer?" : "¿Qué se decidió?"}
            <textarea name="title" required minLength={3} maxLength={140} rows={2} defaultValue={body.slice(0, 140)} className="field" />
          </label>
          <label>
            Proyecto
            {/* La key aplica el valor inicial cuando terminan de cargar los proyectos. */}
            <select key={projects?.length ?? 0} name="project" defaultValue={projects?.[0]?.id ?? ""} className="field">
              {projects?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value="">Sin proyecto</option>
            </select>
          </label>
          {kind === "task" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                Responsable
                <select name="assignee" defaultValue={me.id} className="field">
                  {members.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}
                </select>
              </label>
              <label>
                Fecha límite (opcional)
                <input type="date" name="due" className="field" />
              </label>
            </div>
          ) : (
            <label>
              ¿Por qué? (opcional)
              <textarea name="rationale" rows={2} maxLength={1000} className="field" />
            </label>
          )}
          <p className="text-xs text-muted">La IA no lee el chat, pero sí lo que guardes aquí.</p>
          <ErrorText>{error || loadError}</ErrorText>
          <button disabled={saving || !projects} className="button">{saving ? "Guardando…" : "Guardar"}</button>
        </form>
      )}
    </Modal>
  );
}
