import { describeEntry, recentEntries, today } from "@/lib/ai/context";
import { aiErrorResponse, generate } from "@/lib/ai/gemini";
import { digest } from "@/lib/schemas";
import { authenticate } from "@/lib/supabase/server";

export const maxDuration = 60;

const SYSTEM = `Pones al día a una persona que estuvo ausente de su equipo de desarrollo.

- headline: lo más importante en una oración.
- sections: hasta 4 temas; cada uno con hasta 4 puntos cortos. Destaca las decisiones y su porqué.
- for_you: solo lo que le toca o le afecta a esa persona. Vacío si no hay nada.

No inventes nada que no esté en los datos.`;

// ?days=7 mira esa cantidad de días; sin ese dato, desde la última visita.
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, profile } = auth;

  const days = Number(new URL(request.url).searchParams.get("days"));
  let since = new Date(Date.now() - days * 86_400_000).toISOString();
  if (!(days >= 1 && days <= 90)) {
    const { data, error } = await supabase
      .from("team_members")
      .select("last_seen_at")
      .eq("team_id", profile.team_id)
      .eq("profile_id", profile.id)
      .single();
    if (error) return Response.json({ error: "No se pudo leer tu última visita." }, { status: 500 });
    since = data.last_seen_at;
  }

  const [entries, projects] = await Promise.all([
    recentEntries(supabase, { since, limit: 40 }),
    supabase.from("projects").select("id, name"),
  ]);
  if (entries.length === 0) return Response.json({ since, count: 0, digest: null });

  const names = new Map(projects.data?.map((p) => [p.id, p.name]));
  try {
    const result = await generate(
      digest,
      SYSTEM,
      `Hoy es ${today()}.
PERSONA: ${profile.display_name}${profile.github_username ? ` (en GitHub: ${profile.github_username})` : ""}

NOVEDADES DESDE ${since.slice(0, 10)}:
${entries.map((e) => `[${names.get(e.project_id) ?? "sin proyecto"}] ${describeEntry(e)}`).join("\n")}`,
    );
    return Response.json({ since, count: entries.length, digest: result });
  } catch (cause) {
    return aiErrorResponse(cause);
  }
}
