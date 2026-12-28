import { z } from "zod";

export const newWorkItem = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(1000).optional(),
});

export const workItemStatus = z.object({
  status: z.enum(["active", "done", "dropped"]),
});

export const alertStatus = z.object({
  status: z.enum(["seen", "dismissed", "confirmed"]),
});

// Salida obligatoria del juez de duplicados.
export const verdict = z.object({
  overlap_level: z.enum(["duplicate", "partial", "related", "unrelated"]),
  reason: z.string(),
  suggestion: z.string(),
});

export type Verdict = z.infer<typeof verdict>;
