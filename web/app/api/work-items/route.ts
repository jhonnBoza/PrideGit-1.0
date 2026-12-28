import { newWorkItem } from "@/lib/schemas";
import { checkItem } from "@/lib/similarity/check-item";
import { authenticate } from "@/lib/supabase/server";

const COLUMNS =
  "id, title, description, status, source, external_url, external_author, created_at, author_id, author:profiles(display_name)";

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

  // Guardar primero: si la IA falla, el trabajo no se pierde.
  const { data: item, error } = await supabase
    .from("work_items")
    .insert({ ...body.data, team_id: teamId, author_id: user.id })
    .select(COLUMNS)
    .single();
  if (error) return Response.json({ error: "No se pudo guardar." }, { status: 500 });

  try {
    const alerts = await checkItem(supabase, teamId, item);
    return Response.json({ item, alerts, checked: true }, { status: 201 });
  } catch (cause) {
    console.error("Falló la detección de duplicados", cause);
    return Response.json({ item, alerts: [], checked: false }, { status: 201 });
  }
}
