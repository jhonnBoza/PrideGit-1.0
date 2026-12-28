"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase/browser";

const errors: Record<string, string> = {
  invalid_code: "Ese código no existe.",
  already_in_team: "Ya perteneces a un equipo.",
};

// Primer ingreso: crear un equipo o unirse con un código.
export function TeamSetup({ onDone }: { onDone: () => void }) {
  const [message, setMessage] = useState("");

  async function call(event: FormEvent<HTMLFormElement>, fn: "create_team" | "join_team") {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("value"));
    const args = fn === "create_team" ? { p_name: value } : { p_code: value };
    const { error } = await getSupabase().rpc(fn, args);
    if (error) setMessage(errors[error.message] ?? "No se pudo completar. Intenta de nuevo.");
    else onDone();
  }

  return (
    <section className="flex max-w-md flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Empecemos por tu equipo</h1>
        <p className="mt-1 text-sm opacity-70">Los proyectos se comparten dentro de un equipo. Si trabajas por tu cuenta, crea uno igual.</p>
      </div>
      <form onSubmit={(e) => call(e, "create_team")} className="flex flex-col gap-2">
        <label className="text-sm">
          Crea tu equipo
          <input name="value" required minLength={2} maxLength={60} className="field" />
        </label>
        <button className="button">Crear equipo</button>
      </form>
      <form onSubmit={(e) => call(e, "join_team")} className="flex flex-col gap-2">
        <label className="text-sm">
          O únete con un código
          <input name="value" required className="field uppercase" />
        </label>
        <button className="button">Unirme</button>
      </form>
      <p role="status" className="text-sm text-red-600 dark:text-red-400">{message}</p>
    </section>
  );
}
