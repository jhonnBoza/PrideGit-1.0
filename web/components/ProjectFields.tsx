"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import { connectGithub, githubHeaders, githubToken } from "@/lib/github-connection";
import { parseRepo, type Repo } from "@/lib/github";
import { useQuery } from "@/lib/query";
import { CATEGORIES, type Project } from "@/lib/types";
import { ErrorText } from "./ui";

// Lee el formulario; lanza un error legible si el repositorio no es válido.
export function readProjectForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? "").trim();
  const repo = text("repo") ? parseRepo(text("repo")) : null;
  if (text("repo") && !repo) throw new Error("Escribe el repositorio como dueño/nombre o pega su enlace.");
  return {
    name: text("name"),
    description: text("description") || null,
    category: text("category"),
    repo,
  };
}

// Campos comunes para crear y editar un proyecto.
export function ProjectFields({ project, categories }: { project?: Project; categories: string[] }) {
  const [connected] = useState(() => Boolean(githubToken()));
  const [error, setError] = useState("");
  const load = useCallback(
    async () =>
      connected ? (await api<{ repos: Repo[] }>("/api/github/repos", "GET", undefined, githubHeaders())).repos : [],
    [connected],
  );
  const repos = useQuery(load);

  return (
    <>
      <label className="text-sm">
        Nombre que le quieres poner
        <input name="name" defaultValue={project?.name} required minLength={2} maxLength={80} placeholder="Ej.: Tesis, App de la chamba" className="field" />
      </label>
      <label className="text-sm">
        Categoría (elige una o escribe la tuya)
        <input name="category" list="categories" defaultValue={project?.category ?? "Trabajo"} required minLength={2} maxLength={30} className="field" />
        <datalist id="categories">
          {[...new Set([...CATEGORIES, ...categories])].map((c) => <option key={c} value={c} />)}
        </datalist>
      </label>
      <label className="text-sm">
        ¿De qué trata? (opcional)
        <textarea name="description" defaultValue={project?.description ?? ""} rows={2} maxLength={500} className="field" />
      </label>
      <label className="text-sm">
        Repositorio de GitHub (opcional)
        <input
          name="repo"
          list="repos"
          defaultValue={project?.repo ?? ""}
          placeholder={connected ? "Escribe para buscar entre tus repositorios" : "dueño/nombre o el enlace"}
          autoComplete="off"
          className="field"
        />
        <datalist id="repos">
          {repos.data?.map((r) => (
            <option key={r.name} value={r.name}>{r.private ? "Privado" : "Público"}</option>
          ))}
        </datalist>
      </label>
      {connected ? (
        <p className="text-xs opacity-70">
          GitHub conectado{repos.data ? `: ${repos.data.length} repositorios disponibles` : ""}.
        </p>
      ) : (
        <button
          type="button"
          className="button-soft self-start"
          onClick={() => connectGithub().catch((cause: Error) => setError(cause.message))}
        >
          Conectar GitHub para ver mis repos privados
        </button>
      )}
      <ErrorText>{error || repos.error}</ErrorText>
      <p className="rounded-md bg-foreground/5 p-3 text-xs">
        Al agregar un repo, <strong>todo tu equipo</strong> verá sus commits, pull requests e issues dentro del
        proyecto, y esos textos y el README se envían a Gemini (Google) para resumir y buscar. El código fuente no se lee.
      </p>
    </>
  );
}
