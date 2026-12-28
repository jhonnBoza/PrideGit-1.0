import { z } from "zod";

// ------------------------------------------------ Entradas de la API

const STATUS = ["todo", "active", "done", "dropped"] as const;

export const newWorkItem = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(1000).optional(),
  project_id: z.uuid().nullish(),
  assignee_id: z.uuid().nullish(),
  due_date: z.iso.date().nullish(),
  status: z.enum(STATUS).default("active"),
});

export const workItemStatus = z.object({ status: z.enum(STATUS) });

export const alertStatus = z.object({ status: z.enum(["seen", "dismissed", "confirmed"]) });

export const chatQuestion = z.object({
  question: z.string().trim().min(3).max(500),
  project_id: z.uuid().nullish(),
  history: z
    .array(z.object({ question: z.string().max(500), answer: z.string().max(4000) }))
    .max(5)
    .default([]),
});

export const newNote = z.object({
  title: z.string().trim().min(3).max(140),
  content: z.string().trim().min(20).max(20_000),
  project_id: z.uuid().nullish(),
});

// ------------------------------------------------ Salidas de la IA

export const verdict = z.object({
  overlap_level: z.enum(["duplicate", "partial", "related", "unrelated"]),
  reason: z.string(),
  suggestion: z.string(),
});
export type Verdict = z.infer<typeof verdict>;

export const projectSummary = z.object({
  what_is: z.string(),
  current_state: z.string(),
  highlights: z.array(z.string()),
  people: z.array(z.object({ name: z.string(), focus: z.string() })),
  risks: z.array(z.string()),
  next_steps: z.array(z.string()),
});
export type ProjectSummary = z.infer<typeof projectSummary>;

export const digest = z.object({
  headline: z.string(),
  sections: z.array(z.object({ title: z.string(), points: z.array(z.string()) })),
  for_you: z.array(z.string()),
});
export type Digest = z.infer<typeof digest>;

export const chatAnswer = z.object({
  found: z.boolean(),
  answer: z.string(),
  sources: z.array(z.number()),
});

export const extractedNote = z.object({
  summary: z.string(),
  decisions: z.array(z.object({ title: z.string(), rationale: z.string(), decided_by: z.string() })),
  action_items: z.array(z.object({ task: z.string(), owner: z.string() })),
  open_questions: z.array(z.string()),
});
export type ExtractedNote = z.infer<typeof extractedNote>;
