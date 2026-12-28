"use client";

import { HistoryIcon, SparkleIcon } from "@primer/octicons-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { must } from "@/lib/query";
import type { Digest } from "@/lib/schemas";
import { getSupabase } from "@/lib/supabase/browser";
import { useSession } from "./AppShell";
import { ErrorText, timeAgo } from "./ui";

type Reply = { since: string; count: number; digest: Digest | null };

// "Qué me perdí": se genera a pedido, para no gastar IA en cada visita.
export function DigestCard() {
  const { me, team, reload } = useSession();
  const [days, setDays] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const generate = () =>
    run(async () => setReply(await api<Reply>(`/api/digest${days ? `?days=${days}` : ""}`)));

  const markRead = () =>
    run(async () => {
      await must(
        getSupabase().from("team_members").update({ last_seen_at: new Date().toISOString() }).eq("team_id", team.id).eq("profile_id", me.id),
      );
      setReply(null);
      await reload();
    });

  return (
    <section className="card">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><HistoryIcon className="text-muted" /> Qué me perdí</h2>
      <p className="mt-1 text-sm text-muted">Un resumen de lo que hizo y decidió tu equipo mientras no estabas.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select value={days} onChange={(e) => setDays(e.target.value)} aria-label="Periodo" className="field mt-0 w-auto max-w-full text-sm">
          <option value="">Desde que me puse al día ({timeAgo(me.last_seen_at)})</option>
          <option value="1">Último día</option>
          <option value="7">Últimos 7 días</option>
          <option value="30">Últimos 30 días</option>
        </select>
        <button onClick={generate} disabled={busy} className="button"><SparkleIcon /> {busy ? "Un momento…" : "Ponme al día"}</button>
      </div>
      <ErrorText>{error}</ErrorText>

      {reply && !reply.digest && (
        <p role="status" className="mt-3 text-sm">No hubo novedades en ese periodo. Prueba con uno más largo.</p>
      )}
      {reply?.digest && (
        <div role="status" className="mt-4 flex flex-col gap-3 border-t border-foreground/10 pt-4">
          <p className="font-medium">{reply.digest.headline}</p>
          {reply.digest.for_you.length > 0 && (
            <div className="rounded-md bg-accent/10 p-3">
              <p className="text-sm font-semibold">Para ti</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{reply.digest.for_you.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}
          {reply.digest.sections.map((s, i) => (
            <div key={i}>
              <p className="text-sm font-semibold">{s.title}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{s.points.map((p, j) => <li key={j}>{p}</li>)}</ul>
            </div>
          ))}
          <p className="flex flex-wrap items-center gap-3 text-xs opacity-80">
            <button onClick={markRead} disabled={busy} className="button-soft">Listo, ya estoy al día</button>
            Generado por IA a partir de {reply.count} movimientos.
          </p>
        </div>
      )}
    </section>
  );
}
