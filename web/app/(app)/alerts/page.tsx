"use client";

import { AlertIcon, FilterIcon, LightBulbIcon } from "@primer/octicons-react";
import { useEffect, useState } from "react";
import { KindIcon } from "@/components/icons";
import { Badge, Empty, ErrorText, Loading, PageTitle, timeAgo } from "@/components/ui";
import { api } from "@/lib/api";
import { useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";

type Item = {
  title: string;
  kind?: "commit" | "pull" | "issue";
  external_url?: string | null;
  external_author: string | null;
  author: { display_name: string } | null;
};
type Status = "new" | "seen" | "dismissed" | "confirmed";
type Alert = {
  id: string;
  overlap_level: "duplicate" | "partial" | "related";
  reason: string;
  suggestion: string | null;
  status: Status;
  created_at: string;
  item: Item;
  related: Item;
};

const LEVEL = { duplicate: "Trabajo repetido", partial: "Se cruzan en parte", related: "Relacionado" };
const STATUS = { new: "Nueva", seen: "Conversada", dismissed: "Descartada", confirmed: "Confirmada" };
const KIND = { commit: "Commit", pull: "Pull request", issue: "Issue" };
const ACTIONS = [
  { status: "confirmed", label: "Sí, es repetido" },
  { status: "seen", label: "Ya lo hablamos" },
  { status: "dismissed", label: "No es repetido" },
] as const;

const load = async () => (await api<{ alerts: Alert[] }>("/api/alerts")).alerts;

export default function AlertsPage() {
  const { data: alerts, error, reload } = useQuery(load);
  const [message, setMessage] = useState("");
  const [onlyNew, setOnlyNew] = useState(true);

  useEffect(() => {
    // Realtime: si aparece o cambia una alerta del equipo, se recarga la lista.
    const channel = getSupabase()
      .channel("alerts-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () => void reload())
      .subscribe();
    return () => void getSupabase().removeChannel(channel);
  }, [reload]);

  async function setStatus(id: string, status: Status) {
    try {
      await api(`/api/alerts/${id}`, "PATCH", { status });
      setMessage("");
      await reload();
    } catch (cause) {
      setMessage((cause as Error).message);
    }
  }

  const shown = alerts?.filter((a) => !onlyNew || a.status === "new");

  return (
    <>
      <PageTitle title="Alertas" hint="Cuando alguien registra una tarea, la IA la compara con lo que hacen los demás y con lo que ya está en GitHub. Si se parece, avisa aquí y explica por qué.">
        <button onClick={() => setOnlyNew(!onlyNew)} className="button-soft"><FilterIcon /> {onlyNew ? "Ver todas" : "Ver solo nuevas"}</button>
      </PageTitle>
      <ErrorText>{error || message}</ErrorText>
      {!alerts && !error && <Loading />}
      {shown?.length === 0 && (
        <Empty title={onlyNew ? "No hay alertas nuevas" : "Todavía no hay alertas"}>
          Si alguien registra algo que ya se está haciendo, saldrá aquí.
        </Empty>
      )}

      <ul className="flex flex-col gap-4">
        {shown?.map((alert) => (
          <li key={alert.id} className="box">
            <p className="box-head flex-wrap">
              <AlertIcon className={alert.overlap_level === "duplicate" ? "text-red-600 dark:text-red-400" : "text-amber-600 dark:text-amber-400"} />
              <Badge tone={alert.overlap_level === "duplicate" ? "red" : "amber"}>{LEVEL[alert.overlap_level]}</Badge>
              <Badge>{STATUS[alert.status]}</Badge>
              <span className="ml-auto text-xs font-normal text-muted">{timeAgo(alert.created_at)}</span>
            </p>
            <div className="p-4">
            <div className="mb-3 grid gap-2 sm:grid-cols-2">
              {[alert.item, alert.related].map((item, i) => (
                <div key={i} className="rounded-md border border-line bg-inset p-3 text-sm">
                  <p className="mb-1 flex items-center gap-2 text-xs text-muted">
                    <KindIcon kind={item.kind ?? "task"} />
                    {item.kind ? `${KIND[item.kind]} de ` : "Tarea de "}
                    {item.external_author ?? item.author?.display_name ?? "alguien que ya no está"}
                  </p>
                  {item.external_url ? (
                    <a href={item.external_url} target="_blank" rel="noreferrer" className="underline">{item.title}</a>
                  ) : (
                    <p>{item.title}</p>
                  )}
                </div>
              ))}
            </div>
            <p className="text-sm"><strong>Por qué:</strong> {alert.reason}</p>
            {alert.suggestion && <p className="mt-2 flex items-start gap-2 text-sm"><LightBulbIcon className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" /><span><strong>Sugerencia:</strong> {alert.suggestion}</span></p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {ACTIONS.filter((a) => a.status !== alert.status).map((a) => (
                <button key={a.status} onClick={() => void setStatus(alert.id, a.status)} className="button-soft">{a.label}</button>
              ))}
            </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
