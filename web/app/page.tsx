"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell, type Session } from "@/components/AppShell";
import { api } from "@/lib/api";

type Item = {
  id: string;
  title: string;
  status: "active" | "done" | "dropped";
  author_id: string;
  author: { display_name: string } | null;
  external_author: string | null;
};

const statusLabel = { active: "En curso", done: "Hecho", dropped: "Descartado" };

export default function TodayPage() {
  return <AppShell>{(session) => <Board session={session} />}</AppShell>;
}

function Board({ session }: { session: Session }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [found, setFound] = useState(0);

  const load = useCallback(async () => {
    try {
      setItems((await api<{ items: Item[] }>("/api/work-items")).items);
    } catch (error) {
      setMessage((error as Error).message);
      setItems([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void load();
  }, [load]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setSaving(true);
    setMessage("");
    setFound(0);
    try {
      const result = await api<{ alerts: unknown[]; checked: boolean }>("/api/work-items", "POST", {
        title: String(data.get("title")),
        description: String(data.get("description")) || undefined,
      });
      form.reset();
      setFound(result.alerts.length);
      if (!result.checked) setMessage("Guardado, pero no se pudo revisar si está duplicado.");
      else if (result.alerts.length === 0) setMessage("Guardado. Sin duplicados.");
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(id: string, status: Item["status"]) {
    try {
      await api(`/api/work-items/${id}`, "PATCH", { status });
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <>
      <form onSubmit={add} className="flex flex-col gap-2">
        <label className="text-lg font-semibold">
          ¿En qué trabajas hoy?
          <input name="title" required minLength={3} maxLength={140} className="field font-normal" />
        </label>
        <textarea
          name="description"
          rows={2}
          maxLength={1000}
          placeholder="Detalle (opcional)"
          aria-label="Detalle"
          className="field"
        />
        <button disabled={saving} className="button">
          {saving ? "Revisando duplicados…" : "Registrar"}
        </button>
      </form>

      <p role="status" className="mt-3 text-sm">{message}</p>
      {found > 0 && (
        <p role="alert" className="mt-3 rounded-md border border-amber-500 p-3 text-sm">
          Ojo: hay {found === 1 ? "un trabajo parecido" : `${found} trabajos parecidos`}.{" "}
          <Link href="/alerts" className="underline">Ver por qué</Link>
        </p>
      )}

      <h2 className="mt-8 mb-2 font-semibold">El equipo</h2>
      {items === null && <p className="opacity-70">Cargando…</p>}
      {items?.length === 0 && <p className="opacity-70">Todavía no hay nada. Registra lo primero.</p>}
      <ul className="divide-y divide-foreground/10">
        {items?.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-sm"
            >
              {(item.external_author ?? item.author?.display_name)?.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className={item.status === "active" ? "" : "line-through opacity-60"}>{item.title}</p>
              <p className="text-xs opacity-60">
                {item.external_author ? `${item.external_author} · commit` : item.author?.display_name} · {statusLabel[item.status]}
              </p>
            </div>
            {item.author_id === session.userId && item.status === "active" && (
              <div className="flex gap-3 text-sm">
                <button onClick={() => setStatus(item.id, "done")} className="underline">Hecho</button>
                <button onClick={() => setStatus(item.id, "dropped")} className="underline">Descartar</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm opacity-70">
        Equipo <strong>{session.team.name}</strong> · código para invitar:{" "}
        <code className="font-mono">{session.team.join_code}</code>
      </p>
    </>
  );
}
