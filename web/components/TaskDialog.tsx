"use client";

import { useCallback, useState, type FormEvent } from "react";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { STATUS_LABEL, type Task } from "@/lib/types";
import { useSession } from "./AppShell";
import { Avatar, ErrorText, Loading, Modal, timeAgo } from "./ui";

type Comment = { id: string; body: string; author_id: string; created_at: string };

export function TaskDialog({ task, onClose, onChanged }: { task: Task; onClose: () => void; onChanged: () => void }) {
  const { me, team, members } = useSession();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    () =>
      must<Comment[] | null>(
        getSupabase()
          .from("task_comments")
          .select("id, body, author_id, created_at")
          .eq("item_id", task.id)
          .order("created_at"),
      ),
    [task.id],
  );
  const comments = useQuery(load);
  const canDelete = task.author_id === me.id || me.role === "lead";
  const nameOf = (id: string) => members.find((m) => m.id === id);

  async function run(action: () => Promise<unknown>) {
    setSaving(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim() || null;
    const title = text("title") ?? task.title;
    const description = text("description");
    const rewritten = title !== task.title || description !== task.description;
    void run(async () => {
      await must(
        getSupabase()
          .from("work_items")
          .update({
            title,
            description,
            status: text("status"),
            assignee_id: text("assignee"),
            due_date: text("due"),
            updated_at: new Date().toISOString(),
            // Si cambió el texto, su vector ya no sirve: se recalcula al buscar.
            ...(rewritten && { embedding: null }),
          })
          .eq("id", task.id),
      );
      onChanged();
      onClose();
    });
  }

  function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body")).trim();
    if (!body) return;
    void run(async () => {
      await must(
        getSupabase().from("task_comments").insert({ body, item_id: task.id, team_id: team.id, author_id: me.id }),
      );
      form.reset();
      await comments.reload();
    });
  }

  function remove() {
    if (!window.confirm("¿Borrar esta tarea y sus comentarios? No se puede deshacer.")) return;
    void run(async () => {
      await must(getSupabase().from("work_items").delete().eq("id", task.id));
      onChanged();
      onClose();
    });
  }

  return (
    <Modal title="Detalle de la tarea" onClose={onClose}>
      <form onSubmit={save} className="flex flex-col gap-3">
        <label className="text-sm">
          Título
          <input name="title" defaultValue={task.title} required minLength={3} maxLength={140} className="field" />
        </label>
        <label className="text-sm">
          Detalle
          <textarea name="description" defaultValue={task.description ?? ""} rows={3} maxLength={1000} className="field" />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            Estado
            <select name="status" defaultValue={task.status} className="field">
              {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="text-sm">
            Responsable
            <select name="assignee" defaultValue={task.assignee_id ?? ""} className="field">
              <option value="">Sin asignar</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}
            </select>
          </label>
          <label className="text-sm">
            Fecha límite
            <input type="date" name="due" defaultValue={task.due_date ?? ""} className="field" />
          </label>
        </div>
        <div className="flex items-center justify-between">
          <button disabled={saving} className="button">Guardar</button>
          {canDelete && (
            <button type="button" onClick={remove} disabled={saving} className="text-sm text-red-600 underline dark:text-red-400">
              Borrar tarea
            </button>
          )}
        </div>
        <p className="text-xs opacity-60">
          Creada por {nameOf(task.author_id)?.display_name ?? "alguien que ya no está"} {timeAgo(task.created_at)}
        </p>
      </form>

      <h3 className="mt-6 mb-2 font-semibold">Comentarios</h3>
      <ErrorText>{error || comments.error}</ErrorText>
      {!comments.data && !comments.error && <Loading />}
      {comments.data?.length === 0 && <p className="text-sm opacity-60">Todavía no hay comentarios.</p>}
      <ul className="flex flex-col gap-3">
        {comments.data?.map((c) => {
          const author = nameOf(c.author_id);
          return (
            <li key={c.id} className="flex gap-2 text-sm">
              <Avatar name={author?.display_name ?? "?"} url={author?.avatar_url} size={28} />
              <div>
                <p className="opacity-60">{author?.display_name ?? "Ya no está"} · {timeAgo(c.created_at)}</p>
                <p className="whitespace-pre-wrap">{c.body}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <form onSubmit={comment} className="mt-3 flex gap-2">
        <input name="body" maxLength={2000} aria-label="Comentario" placeholder="Escribe un comentario" className="field mt-0" />
        <button disabled={saving} className="button-soft">Enviar</button>
      </form>
    </Modal>
  );
}
