"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { getSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { forgetGithub } from "@/lib/github-connection";
import { TeamSetup } from "./TeamSetup";

export type Session = { userId: string; team: { name: string; join_code: string } };

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "no-team" }
  | ({ status: "ready" } & Session);

const links = [
  { href: "/", label: "Hoy" },
  { href: "/repo", label: "Repositorio" },
  { href: "/alerts", label: "Alertas" },
];

// Cabecera y control de acceso comunes: sin sesión va a /login, sin equipo lo pide.
export function AppShell({ children }: { children: (session: Session) => ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) return router.replace("/login");
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return router.replace("/login");

    // RLS solo deja ver el equipo propio, así que basta con pedir "el" equipo.
    const { data: team, error } = await supabase
      .from("teams")
      .select("name, join_code")
      .maybeSingle();

    if (error) setState({ status: "error" });
    else if (!team) setState({ status: "no-team" });
    else setState({ status: "ready", team, userId: data.session.user.id });
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void load();
  }, [load]);

  async function signOut() {
    forgetGithub();
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-foreground/10 pb-4">
        <span className="text-xl font-bold text-accent">Contexto</span>
        <nav className="flex gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="rounded-full px-3 py-1 text-sm opacity-70 hover:opacity-100 aria-[current=page]:bg-accent aria-[current=page]:text-white aria-[current=page]:opacity-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="text-sm underline">Salir</button>
      </header>

      {state.status === "loading" && <p className="opacity-70">Cargando…</p>}
      {state.status === "error" && <p>No se pudo cargar tu equipo. Recarga la página.</p>}
      {state.status === "no-team" && <TeamSetup onDone={load} />}
      {state.status === "ready" && children(state)}
    </main>
  );
}
