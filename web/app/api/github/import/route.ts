import { z } from "zod";
import { commitToWork, getCommit, GitHubError, parseRepo } from "@/lib/github";
import { checkItem } from "@/lib/similarity/check-item";
import { authenticate } from "@/lib/supabase/server";

const schema = z.object({ repo: z.string(), sha: z.string().regex(/^[0-9a-f]{7,40}$/) });

// Importa UN commit y busca duplicados. La pantalla lo llama uno por uno para
// mostrar el avance y no superar el tiempo máximo de una función.
export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, user, teamId } = auth;

  const body = schema.safeParse(await request.json().catch(() => null));
  const repo = body.success ? parseRepo(body.data.repo) : null;
  if (!body.success || !repo) return Response.json({ error: "Datos inválidos." }, { status: 400 });

  let commit;
  try {
    commit = await getCommit(repo, body.data.sha, request.headers.get("x-github-token"));
  } catch (error) {
    if (error instanceof GitHubError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }

  const { data: item, error } = await supabase
    .from("work_items")
    .insert({
      ...commitToWork(commit),
      team_id: teamId,
      author_id: user.id,
      source: "github",
      external_url: commit.url,
      external_author: commit.author,
    })
    .select("id, author_id, title, description, external_author")
    .single();
  if (error?.code === "23505") return Response.json({ skipped: true, alerts: [] });
  if (error) return Response.json({ error: "No se pudo guardar el commit." }, { status: 500 });

  try {
    const alerts = await checkItem(supabase, teamId, item, 3);
    return Response.json({ skipped: false, alerts, checked: true }, { status: 201 });
  } catch (cause) {
    console.error("Falló la detección de duplicados", cause);
    return Response.json({ skipped: false, alerts: [], checked: false }, { status: 201 });
  }
}
