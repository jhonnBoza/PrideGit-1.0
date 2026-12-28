// Embedding + candidatos + juez + alertas para un trabajo ya guardado.
// Lo usan el registro manual y la importación de commits.
import type { SupabaseClient } from "@supabase/supabase-js";
import { embed } from "../ai/embed";
import { judge } from "../ai/judge";
import { detectOverlaps, type Candidate, type NewAlert } from "./detect";

type Item = {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  external_author?: string | null;
};

export async function checkItem(
  supabase: SupabaseClient,
  teamId: string,
  item: Item,
  matchCount = 5,
): Promise<NewAlert[]> {
  const text = [item.title, item.description].filter(Boolean).join(". ").slice(0, 2000);
  const embedding = JSON.stringify(await embed(supabase, text));
  const saved = await supabase.from("work_items").update({ embedding }).eq("id", item.id);
  if (saved.error) throw saved.error;

  const matches = await supabase.rpc("match_work_items", {
    query_embedding: embedding,
    p_team_id: teamId,
    p_exclude_id: item.id,
    match_count: matchCount,
  });
  if (matches.error) throw matches.error;
  const found = matches.data as Omit<Candidate, "author">[];

  const [profiles, external] = await Promise.all([
    supabase.from("profiles").select("id, display_name"),
    supabase.from("work_items").select("id, external_author").in("id", found.map((c) => c.id)),
  ]);
  if (profiles.error) throw profiles.error;
  if (external.error) throw external.error;
  const names = new Map(profiles.data.map((p) => [p.id, p.display_name as string]));
  const externalNames = new Map(external.data.map((w) => [w.id, w.external_author as string | null]));

  // "Persona" es quien hizo el trabajo: el autor del commit o el usuario de la app.
  const person = (id: string, authorId: string) => externalNames.get(id) ?? authorId;
  const candidates = found.map((c) => ({
    ...c,
    author_id: person(c.id, c.author_id),
    author: externalNames.get(c.id) ?? names.get(c.author_id) ?? "Alguien del equipo",
  }));

  const alerts = await detectOverlaps(
    {
      title: item.title,
      description: item.description,
      author_id: item.external_author ?? item.author_id,
      author: item.external_author ?? names.get(item.author_id) ?? "Yo",
    },
    candidates,
    judge,
    Number(process.env.SIMILARITY_THRESHOLD || 0.75),
  );
  if (alerts.length > 0) {
    const inserted = await supabase
      .from("alerts")
      .insert(alerts.map((a) => ({ ...a, team_id: teamId, item_id: item.id })));
    if (inserted.error) throw inserted.error;
  }
  return alerts;
}
