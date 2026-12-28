import { z } from "zod";
import { authenticate } from "./supabase/server";

// PATCH común para trabajos y alertas: solo cambia "status".
export async function updateStatus(
  request: Request,
  table: "work_items" | "alerts",
  id: string,
  schema: z.ZodType<{ status: string }>,
) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success || !z.uuid().safeParse(id).success) {
    return Response.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const changes =
    table === "work_items" ? { ...body.data, updated_at: new Date().toISOString() } : body.data;
  const { data, error } = await auth.supabase
    .from(table)
    .update(changes)
    .eq("id", id)
    .select("id, status")
    .maybeSingle();

  if (error) return Response.json({ error: "No se pudo actualizar." }, { status: 500 });
  // RLS oculta lo que no es tuyo: para el cliente es como si no existiera.
  if (!data) return Response.json({ error: "No encontrado." }, { status: 404 });
  return Response.json(data);
}
