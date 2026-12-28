// La "memoria" del equipo: todo lo que tiene embedding y se puede buscar.
import type { SupabaseClient } from "@supabase/supabase-js";
import { embedMany } from "./gemini";

export type Memory = {
  kind: "task" | "commit" | "pull" | "issue" | "decision" | "note";
  id: string;
  project_id: string | null;
  title: string;
  body: string | null;
  author: string | null;
  author_id: string | null;
  url: string | null;
  state: string | null;
  happened_at: string;
  similarity: number;
};

const SOURCES = [
  { table: "work_items", text: "description" },
  { table: "activity", text: "body" },
  { table: "decisions", text: "rationale" },
  { table: "meeting_notes", text: "content" },
] as const;

const BATCH = 50;

// Calcula los embeddings que falten. Guardar algo nunca depende de la IA: si
// falla, la fila queda sin vector y se completa en la siguiente búsqueda.
export async function fillEmbeddings(supabase: SupabaseClient) {
  for (const { table, text } of SOURCES) {
    const { data, error } = await supabase
      .from(table)
      .select(`id, title, text:${text}`)
      .is("embedding", null)
      .limit(BATCH * 2)
      .overrideTypes<{ id: string; title: string; text: string | null }[], { merge: false }>();
    if (error) throw error;

    for (let start = 0; start < data.length; start += BATCH) {
      const rows = data.slice(start, start + BATCH);
      const vectors = await embedMany(rows.map((r) => [r.title, r.text].filter(Boolean).join(". ")));
      const results = await Promise.all(
        rows.map((row, i) =>
          supabase.from(table).update({ embedding: JSON.stringify(vectors[i]) }).eq("id", row.id),
        ),
      );
      const failed = results.find((r) => r.error);
      if (failed) throw failed.error;
    }
  }
}

export async function searchMemory(
  supabase: SupabaseClient,
  text: string,
  options: { projectId?: string | null; count?: number } = {},
): Promise<Memory[]> {
  await fillEmbeddings(supabase);
  const [vector] = await embedMany([text]);
  const { data, error } = await supabase.rpc("search_memory", {
    query_embedding: JSON.stringify(vector),
    p_project_id: options.projectId ?? null,
    match_count: options.count ?? 8,
  });
  if (error) throw error;
  return data as Memory[];
}
