"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { forgetGithub } from "@/lib/github-connection";
import { getSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Member } from "@/lib/types";
import { TeamSetup } from "./TeamSetup";
import { Avatar, Loading } from "./ui";

export type Session = {
  me: Member;
  team: { id: string; name: string; join_code: string };
  members: Member[];
  newAlerts: number;
  reload: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

// Datos de la persona y su equipo, disponibles en cualquier pantalla interna.
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession fuera de AppShell");
  return session;
}

const links = [
  { href: "/", label: "Inicio" },
  { href: "/projects", label: "Proyectos" },
  { href: "/ask", label: "Preguntar" },
  { href: "/alerts", label: "Alertas" },
  { href: "/team", label: "Equipo" },
  { href: "/profile", label: "Mi perfil" },
];

type State = { status: "loading" | "error" | "no-team" } | { status: "ready"; data: Omit<Session, "newAlerts" | "reload"> };

// Navegación y control de acceso: sin sesión va a /login, sin equipo lo pide.
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<State>({ status: "loading" });
  const [newAlerts, setNewAlerts] = useState(0);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) return router.replace("/login");
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return router.replace("/login");

    // RLS solo deja ver el equipo propio, así que basta con pedir "el" equipo.
    const [team, members] = await Promise.all([
      supabase.from("teams").select("id, name, join_code").maybeSingle(),
      supabase
        .from("profiles")
        .select("id, display_name, role, title, bio, skills, github_username, avatar_url, last_seen_at")
        .order("display_name"),
    ]);
    if (team.error || members.error) return setState({ status: "error" });
    if (!team.data) return setState({ status: "no-team" });
    const me = (members.data as Member[]).find((m) => m.id === data.session!.user.id);
    if (!me) return setState({ status: "error" });
    setState({ status: "ready", data: { me, team: team.data, members: members.data as Member[] } });
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void load();
  }, [load]);

  const ready = state.status === "ready";
  useEffect(() => {
    if (!ready) return;
    const supabase = getSupabase();
    const count = async () => {
      const result = await supabase.from("alerts").select("id", { count: "exact", head: true }).eq("status", "new");
      setNewAlerts(result.count ?? 0);
    };
    void count();
    // Realtime: el contador se actualiza sin recargar la página.
    const channel = supabase
      .channel("alerts-count")
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () => void count())
      .subscribe();
    return () => void supabase.removeChannel(channel);
  }, [ready]);

  async function signOut() {
    forgetGithub();
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-screen md:grid md:grid-cols-[14rem_1fr]">
      <aside className="border-b border-foreground/10 bg-foreground/[0.03] p-4 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center justify-between md:mb-6 md:block">
          <p className="text-xl font-bold text-accent">Contexto</p>
          {ready && <p className="truncate text-xs opacity-60">{state.data.team.name}</p>}
        </div>
        {ready && (
          <nav className="mt-3 flex gap-1 overflow-x-auto md:mt-0 md:flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className="flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm whitespace-nowrap hover:bg-foreground/10 aria-[current=page]:bg-accent aria-[current=page]:text-white"
              >
                {link.label}
                {link.href === "/alerts" && newAlerts > 0 && (
                  <span aria-label={`${newAlerts} nuevas`} className="rounded-full bg-red-600 px-1.5 text-xs font-semibold text-white">
                    {newAlerts}
                  </span>
                )}
              </Link>
            ))}
          </nav>
        )}
        <div className="mt-3 flex items-center gap-2 text-sm md:mt-auto">
          {ready && (
            <>
              <Avatar name={state.data.me.display_name} url={state.data.me.avatar_url} size={28} />
              <span className="min-w-0 flex-1 truncate">{state.data.me.display_name}</span>
            </>
          )}
          <button onClick={signOut} className="underline opacity-70 hover:opacity-100">Salir</button>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-8">
        {state.status === "loading" && <Loading />}
        {state.status === "error" && <p>No se pudo cargar tu equipo. Recarga la página.</p>}
        {state.status === "no-team" && <TeamSetup onDone={load} />}
        {ready && (
          <SessionContext.Provider value={{ ...state.data, newAlerts, reload: load }}>
            {children}
          </SessionContext.Provider>
        )}
      </main>
    </div>
  );
}
