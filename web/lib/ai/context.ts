// Reúne datos del equipo y los convierte en texto para la IA.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Memory } from "./memory";

export type Entry = Omit<Memory, "similarity" | "author_id">;

const KIND = {
  task: "Tarea",
  commit: "Commit",
  pull: "Pull request",
  issue: "Issue",
  decision: "Decisión",
  note: "Nota de reunión",
};

const STATE: Record<string, string> = {
  todo: "por hacer",
  active: "en curso",
  done: "hecha",
  dropped: "descartada",
  open: "abierto",
  closed: "cerrado",
  merged: "integrado",
};

type Filter = { projectId?: string | null; since?: string; limit?: number };

// Lo más reciente de cada tipo, del equipo completo o de un proyecto.
export async function recentEntries(supabase: SupabaseClient, filter: Filter): Promise<Entry[]> {
  const { projectId, since, limit = 30 } = filter;

  const load = async (table: string, columns: string, date: string) => {
    let query = supabase.from(table).select(columns).order(date, { ascending: false }).limit(limit);
    if (table === "work_items") query = query.neq("source", "github");
    if (projectId) query = query.eq("project_id", projectId);
    if (since) query = query.gte(date, since);
    const { data, error } = await query;
    if (error) throw error;
    return data as unknown as Record<string, never>[];
  };

  const name = "display_name";
  const [tasks, activity, decisions, notes] = await Promise.all([
    load(
      "work_items",
      `id, project_id, title, body:description, state:status, happened_at:updated_at,
       author:profiles!work_items_author_id_fkey(${name}), assignee:profiles!work_items_assignee_id_fkey(${name})`,
      "updated_at",
    ),
    load("activity", "id, project_id, kind, title, body, author, url, state, happened_at", "happened_at"),
    load("decisions", "id, project_id, title, body:rationale, author:decided_by, happened_at:created_at", "created_at"),
    load(
      "meeting_notes",
      `id, project_id, title, body:content, happened_at:created_at, author:profiles(${name})`,
      "created_at",
    ),
  ]);

  const person = (row: Record<string, never>, key: string) =>
    (row[key] as { display_name: string } | null)?.display_name ?? null;
  const base = { url: null, state: null };
  return [
    ...tasks.map((t) => ({ ...base, ...t, kind: "task", author: person(t, "assignee") ?? person(t, "author") })),
    ...activity,
    ...decisions.map((d) => ({ ...base, ...d, kind: "decision" })),
    ...notes.map((n) => ({ ...base, ...n, kind: "note", author: person(n, "author") })),
  ] as unknown as Entry[];
}

export function describeEntry(entry: Entry, maxBody = 300): string {
  const state = entry.state ? ` (${STATE[entry.state] ?? entry.state})` : "";
  const body = entry.body ? ` — ${entry.body.replace(/\s+/g, " ").slice(0, maxBody)}` : "";
  return `${KIND[entry.kind]}${state} · ${entry.author ?? "sin autor"} · ${entry.happened_at.slice(0, 10)}: ${entry.title}${body}`;
}

export const today = () =>
  new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: "America/Lima" }).format(new Date());
