"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { must } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import type { Project } from "@/lib/types";
import { useSession } from "../AppShell";
import { ProjectFields, readProjectForm } from "../ProjectFields";
import { ErrorText } from "../ui";

export function Settings({ project, onSaved }: { project: Project; onSaved: () => Promise<void> }) {
  const router = useRouter();
  const { me } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setError("");
    try {
      const values = readProjectForm(event.currentTarget);
      const supabase = getSupabase();
      const repoChanged = values.repo !== project.repo;
      if (repoChanged && project.repo && !window.confirm("Al cambiar de repositorio se borra el historial del anterior. ¿Continuar?")) return;
      setBusy(true);
      if (repoChanged) await must(supabase.from("activity").delete().eq("project_id", project.id));
      await must(
        supabase
          .from("projects")
          .update({
            ...values,
            // Lo que se sabía del repositorio anterior ya no aplica.
            ...(repoChanged && { synced_at: null, readme: null, languages: [], summary: null, summary_at: null }),
          })
          .eq("id", project.id),
      );
      await onSaved();
      setSaved(true);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`¿Borrar «${project.name}»? Se pierden sus tareas, historial, decisiones y notas. En GitHub no cambia nada.`)) return;
    setBusy(true);
    try {
      await must(getSupabase().from("projects").delete().eq("id", project.id));
      router.push("/projects");
    } catch (cause) {
      setError((cause as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <form onSubmit={save} className="flex flex-col gap-3">
        <ProjectFields project={project} categories={[]} />
        <button disabled={busy} className="button self-start">Guardar cambios</button>
        <ErrorText>{error}</ErrorText>
        {saved && <p role="status" className="text-sm">Cambios guardados.</p>}
      </form>
      {(project.created_by === me.id || me.role === "lead") && (
        <section className="rounded-lg border border-red-500/40 p-4">
          <h2 className="font-semibold">Borrar proyecto</h2>
          <p className="my-2 text-sm opacity-75">Se borra de PrideGit para todo el equipo. Tu repositorio en GitHub no se toca.</p>
          <button onClick={remove} disabled={busy} className="button-soft text-red-600 dark:text-red-400">Borrar proyecto</button>
        </section>
      )}
    </div>
  );
}
