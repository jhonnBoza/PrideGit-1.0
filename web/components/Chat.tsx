"use client";

import { SparkleIcon } from "@primer/octicons-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { KindIcon } from "./icons";
import { ErrorText, Loading, timeAgo } from "./ui";

type Source = {
  id: string;
  kind: "task" | "commit" | "pull" | "issue" | "decision" | "note";
  title: string;
  url: string | null;
  project_id: string | null;
  author: string | null;
  happened_at: string;
};
type Turn = { question: string; answer: string; sources: Source[] };

const KIND = {
  task: { label: "Tarea", tab: "tareas" },
  commit: { label: "Commit", tab: "historial" },
  pull: { label: "Pull request", tab: "historial" },
  issue: { label: "Issue", tab: "historial" },
  decision: { label: "Decisión", tab: "memoria" },
  note: { label: "Nota", tab: "memoria" },
};

function SourceLink({ source }: { source: Source }) {
  const text = `${KIND[source.kind].label}: ${source.title}`;
  const detail = [source.author, timeAgo(source.happened_at)].filter(Boolean).join(" · ");
  const className = "flex items-start gap-2 rounded-md border border-line px-3 py-2 text-sm hover:bg-foreground/5";
  const body = (
    <>
      <span className="mt-0.5"><KindIcon kind={source.kind} /></span>
      <span>{text} <span className="text-muted">({detail})</span></span>
    </>
  );
  if (source.project_id) {
    return <Link href={`/projects/${source.project_id}?tab=${KIND[source.kind].tab}`} className={className}>{body}</Link>;
  }
  return <span className={className}>{body}</span>;
}

// Pregunta al equipo o a un proyecto. Cada respuesta muestra de dónde salió.
// "initial" es una pregunta que llega desde el buscador de la barra superior.
export function Chat({ projectId, examples, initial = "" }: { projectId?: string; examples: string[]; initial?: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  async function ask(question: string) {
    setPending(question);
    setError("");
    try {
      const reply = await api<Omit<Turn, "question">>("/api/chat", "POST", {
        question,
        project_id: projectId,
        history: turns.slice(-4).map(({ question, answer }) => ({ question, answer: answer.slice(0, 4000) })),
      });
      setTurns((previous) => [...previous, { question, ...reply }]);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setPending("");
    }
  }

  const askInitial = useEffectEvent((question: string) => void ask(question));
  const asked = useRef("");
  useEffect(() => {
    if (asked.current === initial) return;
    asked.current = initial;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la pregunta viene de la URL
    if (initial.length >= 3) askInitial(initial);
  }, [initial]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const question = String(new FormData(form).get("question")).trim();
    if (question.length < 3) return;
    form.reset();
    void ask(question);
  }

  return (
    <div className="flex flex-col gap-5">
      {turns.length === 0 && !pending && (
        <div>
          <p className="mb-2 text-sm opacity-70">Prueba con una de estas:</p>
          <div className="flex flex-wrap gap-2">
            {examples.map((example) => (
              <button key={example} onClick={() => void ask(example)} className="button-soft text-left">{example}</button>
            ))}
          </div>
        </div>
      )}

      <ol aria-live="polite" className="flex flex-col gap-5">
        {turns.map((turn, i) => (
          <li key={i} className="flex flex-col gap-2">
            <p className="max-w-[85%] self-end rounded-md bg-solid px-4 py-2 text-white">{turn.question}</p>
            <div className="rounded-md border border-line bg-inset px-4 py-3">
              <p className="mb-2 flex items-center gap-2 text-xs text-muted"><SparkleIcon className="text-accent" /> Respuesta de la IA</p>
              <p className="whitespace-pre-wrap">{turn.answer}</p>
              {turn.sources.length > 0 && (
                <div className="mt-3">
                  <p className="mb-1 text-xs font-semibold opacity-60">Basado en</p>
                  <ul className="flex flex-col gap-1">
                    {turn.sources.map((s) => <li key={s.id}><SourceLink source={s} /></li>)}
                  </ul>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {pending && (
        <>
          <p className="max-w-[85%] self-end rounded-md bg-solid px-4 py-2 text-white">{pending}</p>
          <Loading text="Buscando en la memoria del equipo…" />
        </>
      )}
      <ErrorText>{error}</ErrorText>

      <form onSubmit={submit} className="flex gap-2">
        <input
          name="question"
          required
          minLength={3}
          maxLength={500}
          aria-label="Pregunta"
          placeholder="Escribe tu pregunta"
          autoComplete="off"
          className="field mt-0"
        />
        <button disabled={Boolean(pending)} className="button">Preguntar</button>
      </form>
    </div>
  );
}
