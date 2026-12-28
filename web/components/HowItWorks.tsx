import { BellIcon, PencilIcon, RepoIcon, SparkleIcon } from "@primer/octicons-react";
import Link from "next/link";

const steps = [
  { icon: RepoIcon, title: "1. Agrega un proyecto", text: "Con tu nombre y categoría. Si tiene repo en GitHub, trae su historial.", href: "/projects", action: "Ver proyectos" },
  { icon: PencilIcon, title: "2. Di en qué trabajas", text: "Escribes la tarea y la IA revisa si alguien ya la está haciendo.", href: "/", action: "Anotar una tarea" },
  { icon: BellIcon, title: "3. Mira los avisos", text: "Si algo se repite, te explica por qué y con quién hablar.", href: "/alerts", action: "Ver alertas" },
  { icon: SparkleIcon, title: "4. Pregunta", text: "«¿Por qué usamos Redis?» Responde con lo que tu equipo anotó.", href: "/ask", action: "Preguntar" },
];

// Guía corta para entender la app de un vistazo.
export function HowItWorks({ open }: { open: boolean }) {
  return (
    <details open={open} className="card">
      <summary className="cursor-pointer text-sm font-semibold">¿Cómo funciona PrideGit?</summary>
      <ol className="mt-4 grid gap-4 sm:grid-cols-2">
        {steps.map((s) => (
          <li key={s.title} className="flex flex-col gap-1 rounded-md border border-line bg-inset p-4 text-sm">
            <s.icon size={20} className="mb-1 text-accent" />
            <span className="font-medium">{s.title}</span>
            <span className="flex-1 text-sm text-muted">{s.text}</span>
            <Link href={s.href} className="mt-1 text-sm text-accent underline">{s.action}</Link>
          </li>
        ))}
      </ol>
    </details>
  );
}
