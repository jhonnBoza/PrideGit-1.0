import { GitHubError, listRepos } from "@/lib/github";
import { authenticate } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const token = request.headers.get("x-github-token");
  if (!token) return Response.json({ error: "Conecta tu GitHub primero." }, { status: 400 });
  try {
    return Response.json({ repos: await listRepos(token) });
  } catch (error) {
    if (!(error instanceof GitHubError)) throw error;
    return Response.json({ error: error.message }, { status: error.status });
  }
}
