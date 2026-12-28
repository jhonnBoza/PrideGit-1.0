"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase/browser";
import { CATEGORIES } from "@/lib/types";
import { ErrorText } from "./ui";

const errors: Record<string, string> = {
  invalid_code: "Ese código no existe.",
  already_in_team: "Ya perteneces a ese equipo.",
};

// Crear un equipo o unirse con un código. Al terminar, ese queda activo.
export function TeamSetup({ onDone }: { onDone: () => void }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(event: FormEvent<HTMLFormElement>, fn: "create_team" | "join_team") {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const args =
      fn === "create_team"
        ? { p_name: String(data.get("name")), p_kind: String(data.get("kind")) }
        : { p_code: String(data.get("code")) };
    setBusy(true);
    setMessage("");
    const { error } = await getSupabase().rpc(fn, args);
    setBusy(false);
    if (error) return setMessage(errors[error.message] ?? "No se pudo completar. Intenta de nuevo.");
    form.reset();
    onDone();
  }

  return (
    <section>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <form onSubmit={(e) => call(e, "create_team")} className="card flex flex-col gap-3">
          <h3 className="font-semibold">Crear un equipo</h3>
          <label className="text-sm">
            Nombre
            <input name="name" required minLength={2} maxLength={60} placeholder="Ej.: Grupo de tesis" className="field" />
          </label>
          <label className="text-sm">
            Tipo (elige uno o escribe el tuyo)
            <input name="kind" list="team-kinds" defaultValue="Trabajo" required minLength={2} maxLength={30} className="field" />
            <datalist id="team-kinds">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          </label>
          <button disabled={busy} className="button">Crear equipo</button>
        </form>
        <form onSubmit={(e) => call(e, "join_team")} className="card flex flex-col gap-3">
          <h3 className="font-semibold">Unirme con un código</h3>
          <label className="text-sm">
            Código que te pasó tu equipo
            <input name="code" required autoComplete="off" className="field uppercase" />
          </label>
          <button disabled={busy} className="button">Unirme</button>
        </form>
      </div>
      <ErrorText>{message}</ErrorText>
    </section>
  );
}
