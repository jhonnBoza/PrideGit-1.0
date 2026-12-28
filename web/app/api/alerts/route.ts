import { authenticate } from "@/lib/supabase/server";

const ITEM = "id, title, status, project_id, external_author, author:profiles!work_items_author_id_fkey(display_name)";

type Activity = { id: string; kind: string; title: string; state: string | null; url: string; author: string; project_id: string };

export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("alerts")
    .select(
      `id, similarity, overlap_level, reason, suggestion, status, created_at,
       item:work_items!alerts_item_id_fkey(${ITEM}),
       related:work_items!alerts_related_item_id_fkey(${ITEM}),
       activity(id, kind, title, state, url, author, project_id)`,
    )
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return Response.json({ error: "No se pudo listar las alertas." }, { status: 500 });

  // "related" siempre tiene la misma forma, sea tarea o algo de GitHub: así la
  // web y el móvil no necesitan distinguirlos.
  const alerts = data.map(({ activity, ...alert }) => {
    const a = activity as unknown as Activity | null;
    return {
      ...alert,
      related: a
        ? {
            id: a.id,
            kind: a.kind,
            title: a.title,
            status: a.state,
            project_id: a.project_id,
            external_url: a.url,
            external_author: a.author,
            author: null,
          }
        : alert.related,
    };
  });
  return Response.json({ alerts });
}
