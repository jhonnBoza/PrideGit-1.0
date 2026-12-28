"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { STATUS_LABEL, type Task, type TaskStatus } from "@/lib/types";
import { useSession } from "./AppShell";
import { TaskIcon } from "./icons";
import { TaskDialog } from "./TaskDialog";
import { Avatar, Badge, ErrorText } from "./ui";

const COLUMNS: TaskStatus[] = ["todo", "active", "done"];

const dayMonth = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-PE", { day: "numeric", month: "short" });

// Tablero: se arrastra la tarjeta o se cambia el estado con el selector
// (teclado y celular).
export function TaskBoard({ tasks, onChanged }: { tasks: Task[]; onChanged: () => void }) {
  const { members } = useSession();
  const [open, setOpen] = useState<Task | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [error, setError] = useState("");
  const today = new Date().toLocaleDateString("en-CA"); // AAAA-MM-DD, hora local

  async function move(id: string, status: TaskStatus) {
    if (tasks.find((t) => t.id === id)?.status === status) return;
    try {
      await api(`/api/work-items/${id}`, "PATCH", { status });
      setError("");
      onChanged();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  return (
    <>
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((column) => {
          const items = tasks.filter((t) => t.status === column);
          return (
            <section
              key={column}
              aria-label={STATUS_LABEL[column]}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(column);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                void move(e.dataTransfer.getData("text/plain"), column);
              }}
              className={`rounded-md border p-3 ${over === column ? "border-accent bg-accent/10" : "border-line bg-inset"}`}
            >
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <TaskIcon status={column} /> {STATUS_LABEL[column]} <span className="counter">{items.length}</span>
              </h3>
              {items.length === 0 && <p className="py-4 text-center text-sm opacity-50">Nada aquí</p>}
              <ul className="flex flex-col gap-2">
                {items.map((task) => {
                  const owner = members.find((m) => m.id === (task.assignee_id ?? task.author_id));
                  const late = task.due_date && task.due_date < today && column !== "done";
                  return (
                    <li
                      key={task.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", task.id)}
                      className="cursor-grab rounded-md border border-line bg-background p-3 hover:border-muted"
                    >
                      <button onClick={() => setOpen(task)} className="text-left text-sm font-medium hover:text-accent">
                        {task.title}
                      </button>
                      <div className="mt-2 flex items-center gap-2 text-xs">
                        <Avatar name={owner?.display_name ?? "?"} url={owner?.avatar_url} size={22} />
                        <span className="min-w-0 flex-1 truncate opacity-70">{owner?.display_name ?? "Ya no está"}</span>
                        {task.due_date && (
                          <Badge tone={late ? "red" : "gray"}>{late ? "Venció " : ""}{dayMonth(task.due_date)}</Badge>
                        )}
                        <select
                          aria-label={`Estado de ${task.title}`}
                          value={task.status}
                          onChange={(e) => void move(task.id, e.target.value as TaskStatus)}
                          className="rounded border border-line bg-background px-1 py-0.5"
                        >
                          {Object.entries(STATUS_LABEL).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {open && <TaskDialog task={open} onClose={() => setOpen(null)} onChanged={onChanged} />}
    </>
  );
}
