"use client";

import { PaperAirplaneIcon, TasklistIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSession } from "@/components/AppShell";
import { FromMessage } from "@/components/FromMessage";
import { Avatar, Empty, ErrorText, Loading, PageTitle, timeAgo } from "@/components/ui";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";

type Message = { id: string; body: string; author_id: string; created_at: string };

// Los 100 más recientes, del más antiguo al más nuevo.
const load = async () =>
  (
    await must<Message[] | null>(
      getSupabase()
        .from("messages")
        .select("id, body, author_id, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    )
  ).reverse();

export default function TeamChatPage() {
  const { me, team, members } = useSession();
  const { data: messages, error, reload } = useQuery(load);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState<{ body: string; author: string } | null>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const channel = getSupabase()
      .channel("team-chat")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => void reload())
      .subscribe();
    return () => void getSupabase().removeChannel(channel);
  }, [reload]);

  // Baja al último mensaje moviendo solo la lista, no la página.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("body")).trim();
    if (!body) return;
    setSending(true);
    setMessage("");
    try {
      await must(getSupabase().from("messages").insert({ body }));
      form.reset();
      await reload();
    } catch (cause) {
      setMessage((cause as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageTitle title="Chat del equipo" hint={`Conversación de ${team.name}, la misma en la web y en el celular. La IA no la lee, salvo lo que guardes como tarea o decisión.`} />
      {!messages && !error && <Loading />}
      {messages?.length === 0 && <Empty title="Todavía no hay mensajes">Saluda a tu equipo.</Empty>}
      <ol ref={list} aria-live="polite" className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto empty:hidden">
        {messages?.map((m) => {
          const author = members.find((p) => p.id === m.author_id);
          const mine = m.author_id === me.id;
          return (
            <li key={m.id} className={`flex max-w-[85%] gap-2 ${mine ? "flex-row-reverse self-end" : ""}`}>
              <Link href={`/people/${m.author_id}`} aria-label={`Perfil de ${author?.display_name ?? "alguien que ya no está"}`}><Avatar name={author?.display_name ?? "?"} url={author?.avatar_url} size={28} /></Link>
              <div className={`min-w-0 rounded-md border px-3 py-2 text-sm ${mine ? "border-solid bg-solid text-white" : "border-line bg-inset"}`}>
                <p className="text-xs opacity-75">{mine ? "Tú" : (author?.display_name ?? "Ya no está")} · {timeAgo(m.created_at)}</p>
                <p className="break-words whitespace-pre-wrap">{m.body}</p>
              </div>
              <button
                onClick={() => setPicked({ body: m.body, author: author?.display_name ?? "Alguien" })}
                aria-label={`Guardar como tarea o decisión: ${m.body.slice(0, 40)}`}
                title="Guardar como tarea o decisión"
                className="self-center rounded-md p-1.5 text-muted hover:bg-foreground/10 hover:text-accent"
              >
                <TasklistIcon />
              </button>
            </li>
          );
        })}
      </ol>
      <ErrorText>{error || message}</ErrorText>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <input name="body" required maxLength={2000} autoComplete="off" aria-label="Mensaje" placeholder="Mensaje para tu equipo" className="field mt-0" />
        <button disabled={sending} className="button"><PaperAirplaneIcon /> Enviar</button>
      </form>
      {picked && <FromMessage {...picked} onClose={() => setPicked(null)} />}
    </>
  );
}
