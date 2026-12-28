import { fillEmbeddings } from "@/lib/ai/memory";
import { GitHubError, readRepo } from "@/lib/github";
import { authenticate } from "@/lib/supabase/server";

export const maxDuration = 60;

// Trae lo último del repositorio y lo guarda en el historial del proyecto.
export async function POST(request: Request, context: RouteContext<"/api/projects/[id]/sync">) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, profile } = auth;
  const { id } = await context.params;

  const { data: project } = await supabase.from("projects").select("id, repo").eq("id", id).maybeSingle();
  if (!project) return Response.json({ error: "Proyecto no encontrado." }, { status: 404 });
  if (!project.repo) return Response.json({ error: "Este proyecto no tiene repositorio." }, { status: 400 });

  let snapshot;
  try {
    snapshot = await readRepo(project.repo, request.headers.get("x-github-token"));
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    return Response.json({ error: error.message }, { status: error.status });
  }

  if (snapshot.activity.length > 0) {
    // Si ya existía (p. ej. un PR que se cerró), se actualiza en vez de duplicarse.
    const { error } = await supabase.from("activity").upsert(
      snapshot.activity.map((a) => ({ ...a, project_id: id, team_id: profile.team_id })),
      { onConflict: "project_id,kind,external_id" },
    );
    if (error) return Response.json({ error: "No se pudo guardar el historial." }, { status: 500 });
  }
  const { error } = await supabase
    .from("projects")
    .update({ readme: snapshot.readme, languages: snapshot.languages, synced_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return Response.json({ error: "No se pudo actualizar el proyecto." }, { status: 500 });

  // Si la IA no responde, el historial igual queda y los vectores se completan después.
  await fillEmbeddings(supabase).catch((cause) => console.error("Embeddings pendientes", cause));
  return Response.json({ count: snapshot.activity.length });
}
