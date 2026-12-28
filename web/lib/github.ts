// Lectura de la API REST de GitHub. El token llega en cada petición y no se guarda.
export type Commit = { sha: string; message: string; author: string; date: string; url: string };
export type CommitDetail = Commit & { additions: number; deletions: number; files: string[] };

type RawCommit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name: string; date: string } };
  author: { login: string } | null;
  stats?: { additions: number; deletions: number };
  files?: { filename: string }[];
};

// Acepta "duenio/repo" o la URL completa. Devuelve null si no tiene esa forma,
// así nadie puede usar este campo para pedir otras rutas.
export function parseRepo(input: string): string | null {
  const path = input
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/(\.git)?\/?$/, "");
  const valid = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(path) && !path.endsWith("/..") && !path.endsWith("/.");
  return valid ? path : null;
}

export class GitHubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function github<T>(path: string, token: string | null): Promise<T> {
  const response = await fetch(`https://api.github.com/repos/${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "contexto-app",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    cache: "no-store",
  });
  if (response.ok) return response.json() as Promise<T>;
  if (response.status === 404) {
    throw new GitHubError(404, "No encontré el repositorio. Si es privado, conecta GitHub.");
  }
  if (response.status === 401) throw new GitHubError(401, "La conexión con GitHub venció. Vuelve a conectar.");
  if (response.status === 403 || response.status === 429) {
    throw new GitHubError(429, "GitHub limitó las consultas. Conecta GitHub o espera unos minutos.");
  }
  throw new GitHubError(502, "GitHub no respondió. Intenta de nuevo.");
}

const toCommit = (raw: RawCommit): Commit => ({
  sha: raw.sha,
  message: raw.commit.message,
  author: raw.author?.login ?? raw.commit.author.name,
  date: raw.commit.author.date,
  url: raw.html_url,
});

export async function listCommits(repo: string, token: string | null): Promise<Commit[]> {
  return (await github<RawCommit[]>(`${repo}/commits?per_page=20`, token)).map(toCommit);
}

export async function getCommit(repo: string, sha: string, token: string | null): Promise<CommitDetail> {
  const raw = await github<RawCommit>(`${repo}/commits/${sha}`, token);
  return {
    ...toCommit(raw),
    additions: raw.stats?.additions ?? 0,
    deletions: raw.stats?.deletions ?? 0,
    files: (raw.files ?? []).map((f) => f.filename),
  };
}

// Texto del trabajo que se compara: asunto, cuerpo y archivos tocados.
export function commitToWork(commit: CommitDetail) {
  const [subject, ...body] = commit.message.split("\n");
  const files = commit.files.slice(0, 15).join(", ");
  return {
    title: subject.slice(0, 140),
    description: [body.join(" ").trim(), files && `Archivos: ${files}`].filter(Boolean).join("\n").slice(0, 1000),
  };
}
