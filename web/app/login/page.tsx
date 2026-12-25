"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    if (!isSupabaseConfigured) {
      setMessage("Falta configurar Supabase en web/.env.local.");
      return;
    }
    setLoading(true);
    setMessage("");

    const { data, error } = isSignUp
      ? await getSupabase().auth.signUp({
          email,
          password,
          options: { data: { display_name: String(form.get("name")) } },
        })
      : await getSupabase().auth.signInWithPassword({ email, password });

    setLoading(false);
    if (error) setMessage(error.message);
    else if (!data.session) setMessage("Revisa tu correo para confirmar la cuenta.");
    else router.replace("/");
  }

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold">Contexto</h1>
      <p className="mt-1 text-sm opacity-70">Que tu equipo no haga dos veces lo mismo.</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3">
        {isSignUp && (
          <label className="text-sm">
            Nombre
            <input name="name" required className="field" autoComplete="name" />
          </label>
        )}
        <label className="text-sm">
          Correo
          <input name="email" type="email" required className="field" autoComplete="email" />
        </label>
        <label className="text-sm">
          Contraseña
          <input
            name="password"
            type="password"
            required
            minLength={6}
            className="field"
            autoComplete={isSignUp ? "new-password" : "current-password"}
          />
        </label>
        <button disabled={loading} className="button">
          {loading ? "Un momento…" : isSignUp ? "Crear cuenta" : "Entrar"}
        </button>
        <p role="status" className="text-sm text-red-600 dark:text-red-400">{message}</p>
      </form>

      <button
        type="button"
        className="mt-2 text-sm underline"
        onClick={() => {
          setIsSignUp(!isSignUp);
          setMessage("");
        }}
      >
        {isSignUp ? "Ya tengo cuenta" : "Crear una cuenta nueva"}
      </button>
    </main>
  );
}
