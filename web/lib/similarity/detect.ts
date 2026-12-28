// Decide qué alertas crear. No sabe de Supabase ni de Gemini: el juez se recibe
// como parámetro, así se prueba sin red y sin costo.
import type { WorkText } from "../ai/judge";
import type { Memory } from "../ai/memory";
import type { Verdict } from "../schemas";

export type Me = { id: string; github: string | null };

export type NewAlert = {
  related_item_id: string | null;
  related_activity_id: string | null;
  similarity: number;
  overlap_level: "duplicate" | "partial";
  reason: string;
  suggestion: string;
};

const MAX_JUDGED = 4; // cada candidato es una llamada a la IA
const MAX_DAYS = 60;

const KIND_LABEL: Record<string, string> = {
  "task:todo": "tarea por hacer",
  "task:active": "tarea en curso",
  "pull:open": "pull request abierto",
  "pull:merged": "pull request ya integrado",
  "issue:open": "issue abierto",
  "commit:": "commit ya hecho",
};

// Lo que vale la pena comparar: trabajo de OTRA persona, vigente y reciente.
export function pickCandidates(found: Memory[], itemId: string, me: Me, threshold: number, now = Date.now()) {
  return found
    .filter((m) => m.id !== itemId && m.similarity >= threshold)
    .filter((m) => `${m.kind}:${m.state ?? ""}` in KIND_LABEL)
    .filter((m) => m.author_id !== me.id)
    .filter((m) => m.kind === "task" || m.author?.toLowerCase() !== me.github?.toLowerCase())
    .filter((m) => now - new Date(m.happened_at).getTime() < MAX_DAYS * 86_400_000)
    .slice(0, MAX_JUDGED);
}

export async function detectOverlaps(
  item: WorkText,
  candidates: Memory[],
  judge: (a: WorkText, b: WorkText) => Promise<Verdict>,
): Promise<NewAlert[]> {
  const judged = await Promise.all(
    candidates.map(async (c) => ({
      candidate: c,
      result: await judge(item, {
        title: c.title,
        description: c.body,
        author: c.author ?? "Alguien del equipo",
        kind: KIND_LABEL[`${c.kind}:${c.state ?? ""}`],
      }),
    })),
  );

  return judged.flatMap(({ candidate, result }) => {
    const { overlap_level, reason, suggestion } = result;
    if (overlap_level !== "duplicate" && overlap_level !== "partial") return [];
    const isTask = candidate.kind === "task";
    return [
      {
        related_item_id: isTask ? candidate.id : null,
        related_activity_id: isTask ? null : candidate.id,
        similarity: candidate.similarity,
        overlap_level,
        reason,
        suggestion,
      },
    ];
  });
}
