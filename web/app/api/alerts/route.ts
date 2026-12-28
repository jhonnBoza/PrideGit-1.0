import { authenticate } from "@/lib/supabase/server";

const ITEM = "id, title, status, external_url, external_author, author:profiles(display_name)";

export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("alerts")
    .select(
      `id, similarity, overlap_level, reason, suggestion, status, created_at,
       item:work_items!alerts_item_id_fkey(${ITEM}),
       related:work_items!alerts_related_item_id_fkey(${ITEM})`,
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return Response.json({ error: "No se pudo listar las alertas." }, { status: 500 });
  return Response.json({ alerts: data });
}
