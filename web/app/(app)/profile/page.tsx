"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useSession } from "@/components/AppShell";
import { Avatar, ErrorText, PageTitle } from "@/components/ui";
import { connectGithub, githubToken } from "@/lib/github-connection";
import { must } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";

export default function ProfilePage() {
  const { me, reload } = useSession();
  const [connected] = useState(() => Boolean(githubToken()));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim() || null;
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      await must(
        getSupabase()
          .from("profiles")
          .update({
            display_name: text("name") ?? me.display_name,
            title: text("title"),
            bio: text("bio"),
            skills: [...new Set((text("skills") ?? "").split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 15),
            github_username: text("github")?.replace(/^@/, "") ?? null,
          })
          .eq("id", me.id),
      );
      await reload();
      setSaved(true);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle title="Mi perfil" hint="Tu equipo ve esto en la sección Equipo. Ayuda a saber a quién preguntarle qué.">
        <Link href={`/people/${me.id}`} className="button-soft">Ver cómo se ve</Link>
      </PageTitle>
      <div className="flex max-w-xl flex-col gap-8">
        <form onSubmit={save} className="flex flex-col gap-3">
          <Avatar name={me.display_name} url={me.avatar_url} size={72} />
          <label className="text-sm">
            Nombre
            <input name="name" defaultValue={me.display_name} required maxLength={80} className="field" />
          </label>
          <label className="text-sm">
            A qué te dedicas
            <input name="title" defaultValue={me.title ?? ""} maxLength={80} placeholder="Ej.: Desarrollo backend" className="field" />
          </label>
          <label className="text-sm">
            Sobre ti
            <textarea name="bio" defaultValue={me.bio ?? ""} maxLength={500} rows={3} className="field" />
          </label>
          <label className="text-sm">
            Habilidades, separadas por comas
            <input name="skills" defaultValue={me.skills.join(", ")} maxLength={300} placeholder="React, PostgreSQL, Flutter" className="field" />
          </label>
          <label className="text-sm">
            Usuario de GitHub
            <input name="github" defaultValue={me.github_username ?? ""} maxLength={39} className="field" />
            <span className="text-xs opacity-60">Sirve para que tus propios commits no te salgan como trabajo repetido.</span>
          </label>
          <button disabled={busy} className="button self-start">{busy ? "Guardando…" : "Guardar perfil"}</button>
          {saved && <p role="status" className="text-sm">Perfil guardado.</p>}
        </form>

        <section className="card">
          <h2 className="font-semibold">Conexión con GitHub</h2>
          <p className="my-2 text-sm opacity-75">
            {connected
              ? "Conectado en esta pestaña: puedes agregar y actualizar tus repos privados."
              : "Conéctalo para agregar repos privados. GitHub pedirá permiso sobre tus repositorios; PrideGit solo los lee. El permiso no se guarda en la base de datos: al cerrar la pestaña hay que conectar de nuevo."}
          </p>
          {!connected && (
            <button onClick={() => connectGithub().catch((cause: Error) => setError(cause.message))} className="button-soft">
              Conectar GitHub
            </button>
          )}
        </section>
        <ErrorText>{error}</ErrorText>
      </div>
    </>
  );
}
