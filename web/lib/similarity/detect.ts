// Decide qué alertas crear. No sabe de Supabase ni de Claude: el juez se recibe
// como parámetro, así se prueba sin red y sin costo.
import type { WorkText } from "../ai/judge";
import type { Verdict } from "../schemas";

export type Candidate = {
  id: string;
  author_id: string;
  title: string;
  description: string | null;
  author: string;
  similarity: number;
};

export type NewAlert = {
  related_item_id: string;
  similarity: number;
  overlap_level: "duplicate" | "partial";
  reason: string;
  suggestion: string;
};

export async function detectOverlaps(
  item: WorkText & { author_id: string },
  candidates: Candidate[],
  judge: (a: WorkText, b: WorkText) => Promise<Verdict>,
  threshold: number,
): Promise<NewAlert[]> {
  // Solo se comparan trabajos de OTRAS personas y con similitud suficiente.
  const close = candidates.filter(
    (c) => c.author_id !== item.author_id && c.similarity >= threshold,
  );

  const judged = await Promise.all(
    close.map(async (c) => ({ candidate: c, result: await judge(item, c) })),
  );

  return judged.flatMap(({ candidate, result }) => {
    const { overlap_level, reason, suggestion } = result;
    if (overlap_level !== "duplicate" && overlap_level !== "partial") return [];
    return [
      {
        related_item_id: candidate.id,
        similarity: candidate.similarity,
        overlap_level,
        reason,
        suggestion,
      },
    ];
  });
}
