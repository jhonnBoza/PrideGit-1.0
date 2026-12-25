"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { TeamSetup } from "@/components/TeamSetup";
import { getSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "no-team" }
  | { status: "ready"; team: { name: string; join_code: string } };

export default function TodayPage() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return router.replace("/login");

    // RLS solo deja ver el equipo propio, así que basta con pedir "el" equipo.
    const { data: team, error } = await supabase
      .from("teams")
      .select("name, join_code")
      .maybeSingle();

    if (error) setState({ status: "error" });
    else setState(team ? { status: "ready", team } : { status: "no-team" });
  }, [router]);

  useEffect(() => {
    if (!isSupabaseConfigured) return router.replace("/login");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void load();
  }, [load, router]);

  async function signOut() {
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Hoy</h1>
        <button onClick={signOut} className="text-sm underline">Salir</button>
      </header>

      {state.status === "loading" && <p className="opacity-70">Cargando…</p>}
      {state.status === "error" && <p>No se pudo cargar tu equipo. Recarga la página.</p>}
      {state.status === "no-team" && <TeamSetup onDone={load} />}
      {state.status === "ready" && (
        <p>
          Equipo <strong>{state.team.name}</strong>. Código para invitar:{" "}
          <code className="font-mono">{state.team.join_code}</code>
        </p>
      )}
    </main>
  );
}
