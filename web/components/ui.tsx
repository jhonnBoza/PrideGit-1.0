"use client";

// Piezas visuales compartidas.
import { useEffect, useRef, type ReactNode } from "react";

export function Avatar({ name, url, size = 32 }: { name: string; url?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- foto externa pequeña, no necesita optimizarse
    return <img src={url} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  }
  return (
    <span
      aria-hidden
      style={style}
      className="flex shrink-0 items-center justify-center rounded-full bg-accent/15 font-semibold text-accent"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

const tones = {
  gray: "bg-foreground/10",
  accent: "bg-accent/15 text-accent",
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  amber: "bg-amber-500/20 text-amber-800 dark:text-amber-300",
  red: "bg-red-500/15 text-red-700 dark:text-red-400",
};
export type Tone = keyof typeof tones;

export function Badge({ tone = "gray", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function PageTitle({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {hint && <p className="mt-1 max-w-2xl text-sm opacity-70">{hint}</p>}
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-foreground/25 p-8 text-center">
      <p className="font-medium">{title}</p>
      <div className="mx-auto mt-1 max-w-md text-sm opacity-70">{children}</div>
    </div>
  );
}

export const Loading = ({ text = "Cargando…" }: { text?: string }) => (
  <p role="status" className="animate-pulse py-4 text-sm opacity-70">{text}</p>
);

export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? <p role="alert" className="my-2 text-sm text-red-600 dark:text-red-400">{children}</p> : null;

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="m-auto max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar" className="px-2 text-xl opacity-60 hover:opacity-100">
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
export function timeAgo(date: string): string {
  const minutes = Math.round((new Date(date).getTime() - Date.now()) / 60_000);
  if (minutes > -1) return "ahora";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -1440) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -43_200) return relative.format(Math.round(minutes / 1440), "day");
  return new Date(date).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });
}
