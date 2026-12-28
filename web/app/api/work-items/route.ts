import { embed } from "@/lib/ai/embed";
import { judge } from "@/lib/ai/judge";
import { newWorkItem } from "@/lib/schemas";
import { detectOverlaps, type Candidate } from "@/lib/similarity/detect";
import { authenticate } from "@/lib/supabase/server";

const COLUMNS = "id, title, description, status, created_at, author_id, author:profiles(display_name)";

export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const params = new URL(request.url).searchParams;
  let query = auth.supabase
    .from("work_items")
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(100);

  const status = params.get("status");
  const author = params.get("author");
  const since = params.get("since");
  if (status) query = query.eq("status", status);
  if (author) query = query.eq("author_id", author);
  if (since) query = query.gte("created_at", since);

  const { data, error } = await query;
  if (error) return Response.json({ error: "No se pudo listar los trabajos." }, { status: 400 });
  return Response.json({ items: data });
}

export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, user, teamId } = auth;

  const body = newWorkItem.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Escribe entre 3 y 140 caracteres." }, { status: 400 });
  }

  // 1) Guardar primero: si la IA falla, el trabajo no se pierde.
  const { data: item, error } = await supabase
    .from("work_items")
    .insert({ ...body.data, team_id: teamId, author_id: user.id })
    .select(COLUMNS)
    .single();
  if (error) return Response.json({ error: "No se pudo guardar." }, { status: 500 });

  try {
    // 2) Embedding del texto.
    const text = [item.title, item.description].filter(Boolean).join(". ");
    const embedding = JSON.stringify(await embed(supabase, text));
    const saved = await supabase.from("work_items").update({ embedding }).eq("id", item.id);
    if (saved.error) throw saved.error;

    // 3) Candidatos parecidos del mismo equipo.
    const matches = await supabase.rpc("match_work_items", {
      query_embedding: embedding,
      p_team_id: teamId,
      p_exclude_id: item.id,
    });
    if (matches.error) throw matches.error;

    const profiles = await supabase.from("profiles").select("id, display_name");
    if (profiles.error) throw profiles.error;
    const names = new Map(profiles.data.map((p) => [p.id, p.display_name]));
    const candidates = (matches.data as Omit<Candidate, "author">[]).map((c) => ({
      ...c,
      author: names.get(c.author_id) ?? "Alguien del equipo",
    }));

    // 4) El LLM juzga los candidatos y 5) se guardan las alertas.
    const alerts = await detectOverlaps(
      { ...body.data, author_id: user.id, author: names.get(user.id) ?? "Yo" },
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
    return Response.json({ item, alerts, checked: true }, { status: 201 });
  } catch (cause) {
    console.error("Falló la detección de duplicados", cause);
    return Response.json({ item, alerts: [], checked: false }, { status: 201 });
  }
}
