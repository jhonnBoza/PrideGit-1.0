"use client";

import { GitCommitIcon } from "@primer/octicons-react";
import { useState } from "react";
import type { Activity } from "@/lib/types";
import { KindIcon } from "@/components/icons";
import { Avatar, Badge, Empty, type Tone } from "../ui";

const KIND = { commit: "Commit", pull: "Pull request", issue: "Issue" };
const STATE: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Abierto", tone: "green" },
  merged: { label: "Integrado", tone: "accent" },
  closed: { label: "Cerrado", tone: "gray" },
};
const PAGE = 30;

const day = (date: string) =>
  new Date(date).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// Línea de tiempo del proyecto, con filtros.
export function History({ activity, hasRepo }: { activity: Activity[]; hasRepo: boolean }) {
  const [kind, setKind] = useState("");
  const [author, setAuthor] = useState("");
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);

  if (activity.length === 0) {
    return (
      <Empty title="Todavía no hay historial">
        {hasRepo
          ? "Usa «Actualizar desde GitHub» para traerlo."
          : "Conecta un repositorio en Ajustes para ver aquí sus commits, pull requests e issues."}
      </Empty>
    );
  }

  const found = activity.filter(
    (a) =>
      (!kind || a.kind === kind) &&
      (!author || a.author === author) &&
      `${a.title} ${a.body ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  const days = Map.groupBy(found.slice(0, limit), (a) => day(a.happened_at));

  return (
    <>
      <div className="mb-5 grid gap-2 sm:grid-cols-3">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar en el historial" placeholder="Buscar" className="field mt-0" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo" className="field mt-0">
          <option value="">Todo</option>
          {Object.entries(KIND).map(([value, label]) => <option key={value} value={value}>{label}s</option>)}
        </select>
        <select value={author} onChange={(e) => setAuthor(e.target.value)} aria-label="Persona" className="field mt-0">
          <option value="">Todas las personas</option>
          {[...new Set(activity.map((a) => a.author))].sort().map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>
      {found.length === 0 && <p className="opacity-70">Nada coincide con esos filtros.</p>}

      {[...days].map(([label, items]) => (
        <section key={label} className="mb-6">
          <h2 className="mb-2 flex items-center gap-3 text-sm text-muted"><GitCommitIcon /> {label}</h2>
          <ul className="box ml-7">
            {items.map((a) => (
              <li key={a.id} className="row">
                <span className="mt-0.5"><KindIcon kind={a.kind} state={a.state} /></span>
                <div className="min-w-0 flex-1">
                  <p>
                    <a href={a.url} target="_blank" rel="noreferrer" className="font-semibold hover:text-accent hover:underline">{a.title}</a>
                  </p>
                  {a.body && <p className="line-clamp-2 text-sm text-muted">{a.body}</p>}
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <Avatar name={a.author} size={18} /><span className="text-muted">{a.author}</span>
                    <Badge>{KIND[a.kind]}</Badge>
                    {a.state && STATE[a.state] && <Badge tone={STATE[a.state].tone}>{STATE[a.state].label}</Badge>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {found.length > limit && (
        <button onClick={() => setLimit(limit + PAGE)} className="button-soft">Ver más ({found.length - limit})</button>
      )}
    </>
  );
}
