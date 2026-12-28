"use client";

import { useCallback, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { must, useQuery } from "@/lib/query";
import type { ExtractedNote } from "@/lib/schemas";
import { getSupabase } from "@/lib/supabase/browser";
import type { Decision, Note } from "@/lib/types";
import { useSession } from "../AppShell";
import { Empty, ErrorText, Loading, Modal, timeAgo } from "../ui";

// Lo que el equipo no debe olvidar: decisiones con su porqué y notas de reunión.
export function Memory({ projectId, onTaskCreated }: { projectId: string; onTaskCreated: () => void }) {
  const { me, team } = useSession();
  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [decisions, notes] = await Promise.all([
      must<Decision[] | null>(
        supabase.from("decisions").select("id, title, rationale, decided_by, author_id, created_at")
          .eq("project_id", projectId).order("created_at", { ascending: false }),
      ),
      must<Note[] | null>(
        supabase.from("meeting_notes").select("id, title, content, extracted, author_id, created_at")
          .eq("project_id", projectId).order("created_at", { ascending: false }),
      ),
    ]);
    return { decisions, notes };
  }, [projectId]);
  const { data, error, reload } = useQuery(load);

  const [open, setOpen] = useState<"" | "decision" | "note">("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    setBusy(true);
    setMessage("");
    try {
      if (open === "decision") {
        await must(
          getSupabase().from("decisions").insert({
            team_id: team.id,
            author_id: me.id,
            project_id: projectId,
            title: text("title"),
            rationale: text("rationale") || null,
            decided_by: text("decided_by") || null,
          }),
        );
      } else {
        const { extracted } = await api<{ extracted: ExtractedNote | null }>("/api/meeting-notes", "POST", {
          title: text("title"),
          content: text("content"),
          project_id: projectId,
        });
        if (!extracted) setMessage("La nota se guardó, pero la IA no pudo extraer las decisiones.");
      }
      setOpen("");
      await reload();
    } catch (cause) {
      setMessage((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(table: "decisions" | "meeting_notes", id: string) {
    if (!window.confirm("¿Borrar esto? No se puede deshacer.")) return;
    try {
      await must(getSupabase().from(table).delete().eq("id", id));
      await reload();
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }

  const removeButton = (table: "decisions" | "meeting_notes", row: Decision | Note) =>
    (row.author_id === me.id || me.role === "lead") && (
      <button onClick={() => void remove(table, row.id)} aria-label={`Borrar ${row.title}`} className="text-xs underline opacity-60 hover:opacity-100">
        Borrar
      </button>
    );

  if (!data) return error ? <ErrorText>{error}</ErrorText> : <Loading />;
  return (
    <div className="flex flex-col gap-8">
      {!open && <ErrorText>{message}</ErrorText>}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Decisiones</h2>
          <button onClick={() => setOpen("decision")} className="button-soft">Anotar decisión</button>
        </div>
        {data.decisions.length === 0 && (
          <Empty title="Sin decisiones anotadas">Anota qué se decidió y por qué: en un mes nadie se va a acordar.</Empty>
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {data.decisions.map((d) => (
            <li key={d.id} className="card">
              <p className="font-medium">{d.title}</p>
              {d.rationale && <p className="mt-1 text-sm"><strong>Por qué:</strong> {d.rationale}</p>}
              <p className="mt-2 flex justify-between text-xs">
                <span className="opacity-60">{[d.decided_by, timeAgo(d.created_at)].filter(Boolean).join(" · ")}</span>
                {removeButton("decisions", d)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Notas de reunión</h2>
          <button onClick={() => setOpen("note")} className="button-soft">Pegar notas</button>
        </div>
        {data.notes.length === 0 && (
          <Empty title="Sin notas">Pega las notas o la transcripción: la IA saca las decisiones, los pendientes y lo que quedó abierto.</Empty>
        )}
        <ul className="flex flex-col gap-3">
          {data.notes.map((n) => (
            <li key={n.id} className="card">
              <p className="flex justify-between gap-2">
                <span className="font-medium">{n.title}</span>
                <span className="text-xs opacity-60">{timeAgo(n.created_at)}</span>
              </p>
              {n.extracted && <Extracted note={n.extracted} projectId={projectId} onTaskCreated={onTaskCreated} />}
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer opacity-70">Texto original</summary>
                <p className="mt-2 whitespace-pre-wrap">{n.content}</p>
              </details>
              <p className="mt-2 text-right">{removeButton("meeting_notes", n)}</p>
            </li>
          ))}
        </ul>
      </section>

      {open && (
        <Modal title={open === "decision" ? "Anotar decisión" : "Notas de reunión"} onClose={() => setOpen("")}>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <label className="text-sm">
              {open === "decision" ? "Qué se decidió" : "Título"}
              <input name="title" required minLength={3} maxLength={140} className="field" />
            </label>
            {open === "decision" ? (
              <>
                <label className="text-sm">
                  Por qué
                  <textarea name="rationale" rows={3} maxLength={1000} className="field" />
                </label>
                <label className="text-sm">
                  Quién lo decidió
                  <input name="decided_by" defaultValue={me.display_name} maxLength={80} className="field" />
                </label>
              </>
            ) : (
              <label className="text-sm">
                Notas o transcripción
                <textarea name="content" required minLength={20} maxLength={20000} rows={10} className="field" />
              </label>
            )}
            <ErrorText>{message}</ErrorText>
            <button disabled={busy} className="button">
              {busy ? (open === "note" ? "Leyendo las notas…" : "Guardando…") : "Guardar"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Extracted({ note, projectId, onTaskCreated }: { note: ExtractedNote; projectId: string; onTaskCreated: () => void }) {
  const { members } = useSession();
  // La IA propone; la persona decide qué pendientes se vuelven tareas.
  const [state, setState] = useState<Record<number, string>>({});

  async function createTask(index: number) {
    const item = note.action_items[index];
    const owner = item.owner.trim().toLowerCase();
    const assignee = owner && members.find((m) => m.display_name.toLowerCase().split(" ")[0] === owner.split(" ")[0]);
    setState((s) => ({ ...s, [index]: "Creando…" }));
    try {
      await api("/api/work-items", "POST", {
        title: item.task.slice(0, 140),
        status: "todo",
        project_id: projectId,
        assignee_id: assignee ? assignee.id : undefined,
      });
      setState((s) => ({ ...s, [index]: "Tarea creada" }));
      onTaskCreated();
    } catch (cause) {
      setState((s) => ({ ...s, [index]: (cause as Error).message }));
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-3 text-sm">
      <p>{note.summary}</p>
      {note.decisions.length > 0 && (
        <p className="opacity-70">
          {note.decisions.length === 1 ? "1 decisión guardada arriba." : `${note.decisions.length} decisiones guardadas arriba.`}
        </p>
      )}
      {note.action_items.length > 0 && (
        <div>
          <p className="font-semibold">Pendientes</p>
          <ul className="mt-1 flex flex-col gap-1">
            {note.action_items.map((item, i) => (
              <li key={i} className="flex items-center justify-between gap-3">
                <span>{item.task}{item.owner && <span className="opacity-60"> · {item.owner}</span>}</span>
                {state[i] ? (
                  <span role="status" className="shrink-0 text-xs opacity-70">{state[i]}</span>
                ) : (
                  <button onClick={() => void createTask(i)} className="shrink-0 text-xs underline">Crear tarea</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {note.open_questions.length > 0 && (
        <div>
          <p className="font-semibold">Quedó sin resolver</p>
          <ul className="mt-1 list-disc pl-5">{note.open_questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
