"use client";

import { MarkGithubIcon } from "@primer/octicons-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { finishGithub } from "@/lib/github-connection";
import { getSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // Al volver de GitHub la sesión llega en la URL; supabase-js la procesa.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const failure = new URLSearchParams(window.location.search).get("error_description");
    getSupabase()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) router.replace(finishGithub(data.session.provider_token));
        else if (failure) setMessage(failure);
      });
  }, [router]);

  async function signInWithGithub() {
    if (!isSupabaseConfigured) {
      setMessage("Falta configurar Supabase en web/.env.local.");
      return;
    }
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/login` },
    });
    if (error) setMessage(error.message);
  }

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
      <Image src="/logo.png" alt="" width={112} height={112} className="mx-auto mb-4" />
      <h1 className="text-center text-2xl font-semibold">Entra a PrideGit</h1>
      <p className="mt-1 text-center text-sm text-muted">Entiende tus proyectos, recuerda lo que se decidió y no repitas trabajo.</p>

      <div className="mt-8 flex flex-col gap-2">
        <button type="button" onClick={() => signInWithGithub()} className="button">
          <MarkGithubIcon /> Continuar con GitHub
        </button>
      </div>
      <p className="mt-6 text-center text-sm opacity-60">o con tu correo</p>

      <form onSubmit={handleSubmit} className="card mt-3 flex flex-col gap-3 bg-inset">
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
        className="mt-4 w-full text-center text-sm text-accent hover:underline"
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
