"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import type { Commit, CommitDetail } from "@/lib/github";
import { captureGithubToken, connectGithub, githubToken } from "@/lib/github-connection";

const ANALYZE = 10; // límite para cuidar el nivel gratuito de la IA

const githubHeaders = (): Record<string, string> => {
  const token = githubToken();
  return token ? { "x-github-token": token } : {};
};

export default function RepoPage() {
  return <AppShell>{() => <Repo />}</AppShell>;
}

function Repo() {
  const [connected, setConnected] = useState(false);
  const [input, setInput] = useState("");
  const [repo, setRepo] = useState("");
  const [commits, setCommits] = useState<Commit[] | null>(null);
  const [details, setDetails] = useState<Record<string, CommitDetail>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [found, setFound] = useState(0);

  useEffect(() => {
    void captureGithubToken().then(() => {
      setConnected(githubToken() !== null);
      setInput(localStorage.getItem("repo") ?? "");
    });
  }, []);

  async function connect() {
    const { error } = await connectGithub();
    if (error) setMessage(error.message);
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setFound(0);
    try {
      const result = await api<{ repo: string; commits: Commit[] }>(
        `/api/github/commits?repo=${encodeURIComponent(input)}`,
        "GET",
        undefined,
        githubHeaders(),
      );
      setRepo(result.repo);
      setCommits(result.commits);
      localStorage.setItem("repo", result.repo);
    } catch (error) {
      setMessage((error as Error).message);
      setCommits(null);
    } finally {
      setBusy(false);
    }
  }

  async function showDetail(sha: string) {
    try {
      const { commit } = await api<{ commit: CommitDetail }>(
        `/api/github/commits?repo=${repo}&sha=${sha}`,
        "GET",
        undefined,
        githubHeaders(),
      );
      setDetails((current) => ({ ...current, [sha]: commit }));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function analyze() {
    // Del más antiguo al más nuevo, para comparar cada uno con los anteriores.
    const batch = (commits ?? [])
      .filter((c) => !c.message.startsWith("Merge "))
      .slice(0, ANALYZE)
      .reverse();
    setBusy(true);
    setFound(0);
    let alerts = 0;
    let unchecked = 0;
    try {
      for (const [index, commit] of batch.entries()) {
        setMessage(`Analizando ${index + 1} de ${batch.length}…`);
        const result = await api<{ alerts: unknown[]; checked?: boolean }>(
          "/api/github/import",
          "POST",
          { repo, sha: commit.sha },
          githubHeaders(),
        );
        alerts += result.alerts.length;
        if (result.checked === false) unchecked++;
        setFound(alerts);
      }
      setMessage(
        unchecked > 0
          ? `Listo, pero ${unchecked} commit(s) no se pudieron revisar.`
          : `Listo: ${batch.length} commits revisados, ${alerts} alerta(s).`,
      );
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-lg font-semibold">Repositorio</h1>
      <p className="mb-4 text-sm opacity-70">
        Revisa si dos personas están haciendo lo mismo en sus commits.
      </p>

      <form onSubmit={search} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          required
          aria-label="Repositorio de GitHub"
          placeholder="dueño/repositorio o URL de GitHub"
          className="field mt-0"
        />
        <button disabled={busy} className="button shrink-0">Ver commits</button>
      </form>

      <p className="mt-2 text-sm">
        {connected ? (
          <span className="opacity-70">GitHub conectado: puedes ver repositorios privados.</span>
        ) : (
          <button onClick={connect} className="underline">
            Conectar GitHub para repositorios privados
          </button>
        )}
      </p>

      <p role="status" className="mt-3 text-sm">{message}</p>
      {found > 0 && (
        <p role="alert" className="mt-2 rounded-md border border-amber-500 p-3 text-sm">
          Se detectó trabajo parecido. <Link href="/alerts" className="underline">Ver las alertas</Link>
        </p>
      )}

      {commits && (
        <>
          <button onClick={analyze} disabled={busy} className="button mt-4 w-full">
            Buscar trabajo duplicado (últimos {ANALYZE})
          </button>
          <ul className="mt-4 flex flex-col gap-2">
            {commits.map((commit) => {
              const detail = details[commit.sha];
              return (
                <li key={commit.sha} className="card">
                  <p className="font-medium break-words">{commit.message.split("\n")[0]}</p>
                  <p className="text-xs opacity-60">
                    {commit.author} · {new Date(commit.date).toLocaleString("es-PE")} ·{" "}
                    <a href={commit.url} target="_blank" rel="noreferrer" className="underline">
                      {commit.sha.slice(0, 7)}
                    </a>
                  </p>
                  {detail ? (
                    <div className="mt-2 text-xs">
                      <p>
                        <span className="text-green-600">+{detail.additions}</span>{" "}
                        <span className="text-red-600">−{detail.deletions}</span> en {detail.files.length} archivo(s)
                      </p>
                      <ul className="mt-1 font-mono opacity-70">
                        {detail.files.slice(0, 15).map((file) => (
                          <li key={file} className="break-all">{file}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <button onClick={() => showDetail(commit.sha)} className="mt-1 text-xs underline">
                      Ver archivos
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
