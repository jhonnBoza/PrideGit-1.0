"use client";

import { AlertIcon, CheckCircleIcon, PaperAirplaneIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useSession } from "./AppShell";
import { ErrorText } from "./ui";

type Found = { overlap_level: "duplicate" | "partial"; reason: string; suggestion: string };
type Result = { alerts: Found[]; checked: boolean };

// Registrar una tarea y mostrar al momento si alguien ya hace algo parecido.
export function TaskForm({
  projectId,
  projects,
  onCreated,
}: {
  projectId?: string;
  projects?: { id: string; name: string }[];
  onCreated: () => void;
}) {
  const { me, members } = useSession();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim() || undefined;
    setSaving(true);
    setError("");
    setResult(null);
    try {
      setResult(
        await api<Result>("/api/work-items", "POST", {
          title: text("title"),
          description: text("description"),
          project_id: projectId ?? text("project"),
          assignee_id: text("assignee"),
          due_date: text("due"),
          status: text("status"),
        }),
      );
      form.reset();
      onCreated();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-2 focus-within:border-accent">
      <input
        name="title"
        required
        minLength={3}
        maxLength={140}
        aria-label="Tarea"
        placeholder="¿En qué vas a trabajar? Ej.: Corregir el inicio de sesión"
        className="w-full bg-transparent py-1 outline-none placeholder:text-muted"
      />
      <details>
        <summary className="cursor-pointer text-sm text-muted">Proyecto, responsable y fecha</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <textarea
            name="description"
            rows={2}
            maxLength={1000}
            aria-label="Detalle"
            placeholder="Detalle: ayuda a detectar mejor si ya se está haciendo"
            className="field mt-0 sm:col-span-2"
          />
          {projects && (
            <label className="text-sm">
              Proyecto
              <select name="project" className="field">
                <option value="">Sin proyecto</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          )}
          <label className="text-sm">
            Responsable
            <select name="assignee" defaultValue={me.id} className="field">
              <option value="">Sin asignar</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}
            </select>
          </label>
          <label className="text-sm">
            Estado
            <select name="status" defaultValue="active" className="field">
              <option value="active">En curso</option>
              <option value="todo">Por hacer</option>
            </select>
          </label>
          <label className="text-sm">
            Fecha límite
            <input type="date" name="due" className="field" />
          </label>
        </div>
      </details>
      <button disabled={saving} className="button self-end">
        <PaperAirplaneIcon /> {saving ? "Guardando y revisando si ya se hace…" : "Agregar tarea"}
      </button>

      <ErrorText>{error}</ErrorText>
      {result && result.alerts.length === 0 && (
        <p role="status" className="flex items-center gap-2 text-sm">
          {result.checked && <CheckCircleIcon className="shrink-0 text-emerald-600 dark:text-emerald-400" />}
          {result.checked
            ? "Guardada. No encontré trabajo parecido."
            : "Guardada, pero la IA no respondió y no se pudo revisar si está repetida."}
        </p>
      )}
      {result?.alerts.map((alert, i) => (
        <div key={i} role="alert" className="rounded-md border border-amber-500 bg-amber-500/10 p-3 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <AlertIcon className="text-amber-600 dark:text-amber-400" />
            {alert.overlap_level === "duplicate" ? "Ojo: esto ya se está haciendo" : "Ojo: se cruza con otro trabajo"}
          </p>
          <p className="mt-1">{alert.reason}</p>
          <p className="mt-1 font-medium">{alert.suggestion}</p>
          <Link href="/alerts" className="mt-1 inline-block underline">Ver en alertas</Link>
        </div>
      ))}
    </form>
  );
}
