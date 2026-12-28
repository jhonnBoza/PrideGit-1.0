import { today } from "@/lib/ai/context";
import { generate } from "@/lib/ai/gemini";
import { extractedNote, newNote } from "@/lib/schemas";
import { authenticate } from "@/lib/supabase/server";

export const maxDuration = 60;

const SYSTEM = `Lees las notas o la transcripción de una reunión de un equipo de desarrollo y extraes:

- summary: de qué se habló, en 1 o 2 oraciones.
- decisions: solo lo que quedó DECIDIDO, con el porqué y quién lo decidió. Una idea suelta no es una decisión.
- action_items: tareas concretas y su responsable.
- open_questions: lo que quedó sin resolver.

Si un dato no aparece (por ejemplo, quién decidió), deja el texto vacío. No inventes.`;

export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, profile } = auth;

  const body = newNote.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Escribe un título y al menos 20 caracteres de notas." }, { status: 400 });
  }

  const owner = {
    team_id: profile.team_id,
    author_id: profile.id,
    project_id: body.data.project_id ?? null,
  };
  const { data: note, error } = await supabase
    .from("meeting_notes")
    .insert({ ...owner, title: body.data.title, content: body.data.content })
    .select("id")
    .single();
  if (error) return Response.json({ error: "No se pudo guardar la nota." }, { status: 500 });

  // La nota ya está guardada: si la IA falla, se avisa y no se pierde el texto.
  try {
    const extracted = await generate(
      extractedNote,
      SYSTEM,
      `Hoy es ${today()}.\nTÍTULO: ${body.data.title}\n\nNOTAS:\n${body.data.content}`,
    );
    const saved = await supabase.from("meeting_notes").update({ extracted }).eq("id", note.id);
    if (saved.error) throw saved.error;

    if (extracted.decisions.length > 0) {
      const decisions = await supabase.from("decisions").insert(
        extracted.decisions.map((d) => ({
          ...owner,
          title: d.title,
          rationale: d.rationale || null,
          decided_by: d.decided_by || null,
          source_note_id: note.id,
        })),
      );
      if (decisions.error) throw decisions.error;
    }
    return Response.json({ id: note.id, extracted }, { status: 201 });
  } catch (cause) {
    console.error("Falló la extracción de la nota", cause);
    return Response.json({ id: note.id, extracted: null }, { status: 201 });
  }
}
