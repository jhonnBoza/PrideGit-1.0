"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { getSupabase } from "@/lib/supabase/browser";

type Item = { title: string; external_author: string | null; author: { display_name: string } | null };

type Alert = {
  id: string;
  overlap_level: "duplicate" | "partial" | "related";
  reason: string;
  suggestion: string | null;
  status: "new" | "seen" | "dismissed" | "confirmed";
  item: Item;
  related: Item;
};

const levelLabel = { duplicate: "Duplicado", partial: "Solapamiento parcial", related: "Relacionado" };
const statusLabel = { new: "Nueva", seen: "Conversada", dismissed: "Descartada", confirmed: "Confirmada" };
const actions = [
  { status: "confirmed", label: "Confirmar" },
  { status: "seen", label: "Ya lo hablé" },
  { status: "dismissed", label: "Descartar" },
] as const;

export default function AlertsPage() {
  return <AppShell>{() => <AlertList />}</AppShell>;
}

function AlertList() {
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setAlerts((await api<{ alerts: Alert[] }>("/api/alerts")).alerts);
    } catch (error) {
      setMessage((error as Error).message);
      setAlerts([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void load();
    // Realtime: si aparece o cambia una alerta del equipo, se recarga la lista.
    const channel = getSupabase()
      .channel("alerts")
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () => void load())
      .subscribe();
    return () => void getSupabase().removeChannel(channel);
  }, [load]);

  async function setStatus(id: string, status: Alert["status"]) {
    try {
      await api(`/api/alerts/${id}`, "PATCH", { status });
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  return (
    <>
      <h1 className="mb-4 text-lg font-semibold">Alertas</h1>
      <p role="status" className="text-sm text-red-600 dark:text-red-400">{message}</p>
      {alerts === null && <p className="opacity-70">Cargando…</p>}
      {alerts?.length === 0 && <p className="opacity-70">Sin alertas: nadie está repitiendo trabajo.</p>}

      <ul className="flex flex-col gap-4">
        {alerts?.map((alert) => (
          <li key={alert.id} className="rounded-lg border border-foreground/20 p-4">
            <p className="flex justify-between text-sm">
              <strong>{levelLabel[alert.overlap_level]}</strong>
              <span className="opacity-60">{statusLabel[alert.status]}</span>
            </p>
            <div className="my-3 grid gap-2 sm:grid-cols-2">
              {[alert.item, alert.related].map((item, index) => (
                <div key={index} className="rounded-md bg-foreground/5 p-3">
                  <p className="text-xs opacity-60">{item.external_author ?? item.author?.display_name}</p>
                  <p>{item.title}</p>
                </div>
              ))}
            </div>
            <p className="text-sm">{alert.reason}</p>
            {alert.suggestion && <p className="mt-1 text-sm font-medium">{alert.suggestion}</p>}
            <div className="mt-3 flex gap-4 text-sm">
              {actions
                .filter((action) => action.status !== alert.status)
                .map((action) => (
                  <button
                    key={action.status}
                    onClick={() => setStatus(alert.id, action.status)}
                    className="underline"
                  >
                    {action.label}
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
