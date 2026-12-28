import { describeEntry, recentEntries, today, type Entry } from "@/lib/ai/context";
import { aiErrorResponse, generate } from "@/lib/ai/gemini";
import { searchMemory } from "@/lib/ai/memory";
import { chatAnswer, chatQuestion } from "@/lib/schemas";
import { authenticate } from "@/lib/supabase/server";

export const maxDuration = 60;

const NOT_FOUND = "No encontré información sobre eso.";

const SYSTEM = `Respondes preguntas de un equipo de desarrollo usando SOLO las fuentes numeradas.

- Responde directo y breve, con nombres y fechas cuando ayuden.
- "sources": los números de las fuentes que realmente usaste.
- Si las fuentes no alcanzan para responder, pon "found" en false y no adivines.
- No escribas los números de las fuentes dentro del texto.`;

export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, profile } = auth;

  const body = chatQuestion.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Escribe una pregunta de entre 3 y 500 caracteres." }, { status: 400 });
  }
  const { question, project_id, history } = body.data;

  try {
    // Con una repregunta ("¿y por qué?") la búsqueda necesita el tema anterior.
    const query = [history.at(-1)?.question, question].filter(Boolean).join(" ");
    const [found, recent, projects] = await Promise.all([
      searchMemory(supabase, query, { projectId: project_id, count: 12 }),
      // Lo reciente responde preguntas como "¿en qué está Luis?", que no se
      // parecen al texto de ninguna tarea.
      recentEntries(supabase, { projectId: project_id, limit: 10 }),
      supabase.from("projects").select("id, name, description, readme"),
    ]);

    const sources: Entry[] = [...found];
    for (const entry of recent) if (!sources.some((s) => s.id === entry.id)) sources.push(entry);

    const names = new Map(projects.data?.map((p) => [p.id, p.name]));
    const about = projects.data
      ?.filter((p) => !project_id || p.id === project_id)
      .map((p) => `${p.name}: ${p.description ?? ""} ${project_id ? (p.readme ?? "") : ""}`.slice(0, 5000));

    const result = await generate(
      chatAnswer,
      SYSTEM,
      `Hoy es ${today()}. Pregunta ${profile.display_name}.

PROYECTOS:
${about?.join("\n") || "(ninguno)"}

FUENTES:
${sources.map((s, i) => `[${i + 1}] [${names.get(s.project_id) ?? "sin proyecto"}] ${describeEntry(s, 1200)}`).join("\n") || "(ninguna)"}

CONVERSACIÓN PREVIA:
${history.map((h) => `P: ${h.question}\nR: ${h.answer}`).join("\n") || "(ninguna)"}

PREGUNTA: ${question}`,
    );

    if (!result.found) return Response.json({ answer: NOT_FOUND, sources: [] });
    const used = [...new Set(result.sources)].flatMap((n) => sources[n - 1] ?? []);
    return Response.json({
      answer: result.answer,
      sources: used.map(({ id, kind, title, url, project_id, author, happened_at }) => ({
        id, kind, title, url, project_id, author, happened_at,
      })),
    });
  } catch (cause) {
    return aiErrorResponse(cause);
  }
}
