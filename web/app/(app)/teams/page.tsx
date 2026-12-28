"use client";

import { BellIcon, IssueOpenedIcon, PeopleIcon, RepoIcon } from "@primer/octicons-react";
import { TeamIcon } from "@/components/icons";
import { useSession } from "@/components/AppShell";
import { TeamSetup } from "@/components/TeamSetup";
import { Badge, ErrorText, Loading, PageTitle } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import type { TeamOverview } from "@/lib/types";

const loadTeams = () => must<TeamOverview[] | null>(getSupabase().rpc("my_teams"));
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function TeamsPage() {
  const { team, switchTeam, reload } = useSession();
  const { data, error } = useQuery(loadTeams);
  const kinds = [...Map.groupBy(data ?? [], (t) => t.kind)];

  return (
    <>
      <PageTitle title="Mis equipos" hint="Todos tus grupos de un vistazo. Cada uno tiene sus propios proyectos, chat y alertas: no se mezclan." />
      {error && <ErrorText>No se pudieron cargar tus equipos.</ErrorText>}
      {!data && !error && <Loading />}
      {kinds.map(([kind, list]) => (
        <section key={kind} className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <TeamIcon kind={kind} /> {kind} <span className="counter">{list.length}</span>
          </h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {list.map((t) => (
              <li key={t.id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 truncate font-semibold">{t.name}</h3>
                  {t.id === team.id && <Badge tone="accent">Estás aquí</Badge>}
                </div>
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                  <span className="inline-flex items-center gap-1"><PeopleIcon /> {plural(t.members, "persona", "personas")}</span>
                  <span className="inline-flex items-center gap-1"><RepoIcon /> {plural(t.projects, "proyecto", "proyectos")}</span>
                  <span className="inline-flex items-center gap-1"><IssueOpenedIcon /> {plural(t.open_tasks, "pendiente", "pendientes")}</span>
                </p>
                <p className="text-sm">
                  {t.my_tasks > 0 ? `Te tocan ${plural(t.my_tasks, "tarea", "tareas")}.` : "No tienes tareas pendientes."}
                  {t.new_alerts > 0 && (
                    <span className="ml-2 inline-flex items-center gap-1 text-accent">
                      <BellIcon /> {plural(t.new_alerts, "alerta nueva", "alertas nuevas")}
                    </span>
                  )}
                </p>
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-sm text-muted">
                  <span>{t.role === "lead" ? "Eres líder" : "Integrante"} · Código <code>{t.join_code}</code></span>
                  {t.id !== team.id && <button onClick={() => void switchTeam(t.id)} className="button-soft">Entrar</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <h2 className="mb-3 font-semibold">Agregar otro equipo</h2>
      <TeamSetup onDone={reload} />
    </>
  );
}
