// Busca trabajo parecido a una tarea ya guardada y crea las alertas.
import type { SupabaseClient } from "@supabase/supabase-js";
import { judge } from "../ai/judge";
import { searchMemory } from "../ai/memory";
import type { Profile } from "../supabase/server";
import { detectOverlaps, pickCandidates, type NewAlert } from "./detect";

type Item = { id: string; title: string; description: string | null };

export async function checkItem(
  supabase: SupabaseClient,
  profile: Profile,
  item: Item,
): Promise<NewAlert[]> {
  const text = [item.title, item.description].filter(Boolean).join(". ");
  const found = await searchMemory(supabase, text, { count: 15 });
  const candidates = pickCandidates(
    found,
    item.id,
    { id: profile.id, github: profile.github_username },
    Number(process.env.SIMILARITY_THRESHOLD || 0.7),
  );

  const alerts = await detectOverlaps({ ...item, author: profile.display_name }, candidates, judge);
  if (alerts.length > 0) {
    const { error } = await supabase
      .from("alerts")
      .insert(alerts.map((a) => ({ ...a, team_id: profile.team_id, item_id: item.id })));
    if (error) throw error;
  }
  return alerts;
}
