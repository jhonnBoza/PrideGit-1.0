import { describe, expect, it, vi } from "vitest";
import { detectOverlaps, type Candidate } from "../lib/similarity/detect";
import type { Verdict } from "../lib/schemas";

const item = { author_id: "luis", author: "Luis", title: "Corregir el inicio de sesión" };

const candidate = (over: Partial<Candidate>): Candidate => ({
  id: "1",
  author_id: "ana",
  author: "Ana",
  title: "Arreglar login",
  description: null,
  similarity: 0.9,
  ...over,
});

const answer = (overlap_level: Verdict["overlap_level"]) =>
  vi.fn(async (): Promise<Verdict> => ({ overlap_level, reason: "r", suggestion: "s" }));

describe("detectOverlaps", () => {
  it("crea alerta cuando el juez dice duplicado", async () => {
    const alerts = await detectOverlaps(item, [candidate({})], answer("duplicate"), 0.75);
    expect(alerts).toEqual([
      { related_item_id: "1", similarity: 0.9, overlap_level: "duplicate", reason: "r", suggestion: "s" },
    ]);
  });

  it("no alerta si solo están relacionados", async () => {
    expect(await detectOverlaps(item, [candidate({})], answer("related"), 0.75)).toEqual([]);
  });

  it("no llama al juez bajo el umbral ni con trabajos propios", async () => {
    const judge = answer("duplicate");
    const candidates = [candidate({ similarity: 0.5 }), candidate({ author_id: "luis" })];
    expect(await detectOverlaps(item, candidates, judge, 0.75)).toEqual([]);
    expect(judge).not.toHaveBeenCalled();
  });
});
