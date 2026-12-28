// Lectura de la API REST de GitHub. El token llega en cada petición y no se guarda.

export type Repo = { name: string; description: string | null; private: boolean; pushed_at: string };

export type ActivityRow = {
  kind: "commit" | "pull" | "issue";
  external_id: string;
  title: string;
  body: string | null;
  author: string;
  url: string;
  state: string | null;
  happened_at: string;
};

export type RepoSnapshot = { activity: ActivityRow[]; readme: string | null; languages: string[] };

type RawUser = { login: string } | null;
type RawCommit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name: string; date: string } };
  author: RawUser;
};
type RawIssue = {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  state: string;
  user: RawUser;
  created_at: string;
  merged_at?: string | null;
  pull_request?: object;
};

// Acepta "dueño/repo" o la URL completa. Devuelve null si no tiene esa forma,
// así nadie puede usar este campo para pedir otras rutas.
export function parseRepo(input: string): string | null {
  const path = input
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/(\.git)?\/?$/, "");
  return /^[A-Za-z0-9-]+\/(?!\.{1,2}$)[A-Za-z0-9._-]+$/.test(path) ? path : null;
}

export class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request(path: string, token: string | null, accept = "application/vnd.github+json") {
  const response = await fetch(`https://api.github.com/${path}`, {
    headers: {
      Accept: accept,
      "User-Agent": "contexto-app",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    cache: "no-store",
  });
  if (response.ok) return response;
  if (response.status === 401) throw new GitHubError(401, "La conexión con GitHub venció. Vuelve a conectar.");
  if (response.status === 404) {
    throw new GitHubError(404, "No encontré el repositorio. Si es privado, conecta tu GitHub.");
  }
  if (response.status === 403 || response.status === 429) {
    throw new GitHubError(429, "GitHub limitó las consultas. Conecta tu GitHub o espera unos minutos.");
  }
  if (response.status === 409) return Response.json([]); // repositorio vacío
  throw new GitHubError(502, "GitHub no respondió. Intenta de nuevo.");
}

const json = async <T>(path: string, token: string | null) =>
  (await request(path, token)).json() as Promise<T>;

export async function listRepos(token: string): Promise<Repo[]> {
  const raw = await json<(Repo & { full_name: string })[]>("user/repos?sort=pushed&per_page=100", token);
  return raw.map((r) => ({
    name: r.full_name,
    description: r.description,
    private: r.private,
    pushed_at: r.pushed_at,
  }));
}

export function toActivity(commits: RawCommit[], pulls: RawIssue[], issues: RawIssue[]): ActivityRow[] {
  const fromIssue = (kind: "pull" | "issue") => (i: RawIssue): ActivityRow => ({
    kind,
    external_id: String(i.number),
    title: i.title.slice(0, 300),
    body: i.body?.slice(0, 2000) ?? null,
    author: i.user?.login ?? "desconocido",
    url: i.html_url,
    state: i.merged_at ? "merged" : i.state,
    happened_at: i.created_at,
  });
  return [
    ...commits
      .filter((c) => !c.commit.message.startsWith("Merge ")) // repiten lo que ya dice el PR
      .map((c): ActivityRow => {
        const [title, ...body] = c.commit.message.split("\n");
        return {
          kind: "commit",
          external_id: c.sha,
          title: title.slice(0, 300),
          body: body.join("\n").trim().slice(0, 2000) || null,
          author: c.author?.login ?? c.commit.author.name,
          url: c.html_url,
          state: null,
          happened_at: c.commit.author.date,
        };
      }),
    ...pulls.map(fromIssue("pull")),
    // La API de issues también devuelve los pull requests.
    ...issues.filter((i) => !i.pull_request).map(fromIssue("issue")),
  ];
}

export async function readRepo(repo: string, token: string | null): Promise<RepoSnapshot> {
  const [commits, pulls, issues, languages, readme] = await Promise.all([
    json<RawCommit[]>(`repos/${repo}/commits?per_page=50`, token),
    json<RawIssue[]>(`repos/${repo}/pulls?state=all&per_page=30`, token),
    json<RawIssue[]>(`repos/${repo}/issues?state=all&per_page=30`, token),
    json<Record<string, number>>(`repos/${repo}/languages`, token),
    request(`repos/${repo}/readme`, token, "application/vnd.github.raw+json")
      .then((r) => r.text())
      .catch(() => null), // muchos repositorios no tienen README
  ]);
  return {
    activity: toActivity(commits, pulls, issues),
    readme: readme?.slice(0, 8000) ?? null,
    languages: Object.keys(languages).slice(0, 6),
  };
}
