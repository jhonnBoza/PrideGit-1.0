import { getCommit, GitHubError, listCommits, parseRepo } from "@/lib/github";
import { authenticate } from "@/lib/supabase/server";

// GET ?repo=duenio/nombre          -> últimos commits
// GET ?repo=duenio/nombre&sha=abc  -> detalle de un commit
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;

  const params = new URL(request.url).searchParams;
  const repo = parseRepo(params.get("repo") ?? "");
  const sha = params.get("sha");
  if (!repo || (sha && !/^[0-9a-f]{7,40}$/.test(sha))) {
    return Response.json({ error: "Escribe el repositorio como dueño/nombre o pega su URL." }, { status: 400 });
  }

  const token = request.headers.get("x-github-token");
  try {
    if (sha) return Response.json({ commit: await getCommit(repo, sha, token) });
    return Response.json({ repo, commits: await listCommits(repo, token) });
  } catch (error) {
    if (error instanceof GitHubError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
