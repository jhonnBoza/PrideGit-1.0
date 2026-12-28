import { describeEntry, recentEntries, today } from "@/lib/ai/context";
import { aiErrorResponse, generate } from "@/lib/ai/gemini";
import { projectSummary } from "@/lib/schemas";
import { authenticate } from "@/lib/supabase/server";

export const maxDuration = 60;

const SYSTEM = `Explicas un proyecto de software a alguien que no ha leído el código ni el historial.
Usa frases cortas y lenguaje sencillo; si usas un término técnico, acláralo en pocas palabras.

- what_is: qué es y para qué sirve, en 2 o 3 oraciones.
- current_state: en qué punto está ahora, en 2 o 3 oraciones.
- highlights: hasta 5 avances recientes, contados por su efecto y no por el nombre del commit.
- people: en qué está cada persona.
- risks: hasta 3 bloqueos o riesgos que se vean en los datos. Vacío si no hay.
- next_steps: hasta 4 pasos siguientes que se desprendan de los datos.

No inventes: si algo no está en los datos, no lo digas.`;

export async function POST(request: Request, context: RouteContext<"/api/projects/[id]/summary">) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase } = auth;
  const { id } = await context.params;

  const { data: project } = await supabase
    .from("projects")
    .select("name, description, category, repo, readme, languages")
    .eq("id", id)
    .maybeSingle();
  if (!project) return Response.json({ error: "Proyecto no encontrado." }, { status: 404 });

  const entries = await recentEntries(supabase, { projectId: id, limit: 30 });
  if (entries.length === 0 && !project.readme) {
    return Response.json(
      { error: "Todavía no hay nada que resumir. Agrega tareas, notas o sincroniza un repositorio." },
      { status: 400 },
    );
  }

  try {
    const summary = await generate(
      projectSummary,
      SYSTEM,
      [
        `Hoy es ${today()}.`,
        `PROYECTO: ${project.name} (${project.category})`,
        project.description && `Descripción: ${project.description}`,
        project.languages.length > 0 && `Lenguajes: ${project.languages.join(", ")}`,
        project.readme && `README:\n${project.readme}`,
        `MOVIMIENTOS:\n${entries.map((e) => describeEntry(e)).join("\n")}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
    );
    const summary_at = new Date().toISOString();
    const { error } = await supabase.from("projects").update({ summary, summary_at }).eq("id", id);
    if (error) throw error;
    return Response.json({ summary, summary_at });
  } catch (cause) {
    return aiErrorResponse(cause);
  }
}
