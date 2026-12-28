import { describe, expect, it, vi } from "vitest";
import type { Memory } from "../lib/ai/memory";
import type { Verdict } from "../lib/schemas";
import { detectOverlaps, pickCandidates } from "../lib/similarity/detect";

const NOW = Date.parse("2026-12-28T00:00:00Z");
const luis = { id: "luis", github: "luis-gh" };

const memory = (over: Partial<Memory>): Memory => ({
  kind: "task",
  id: "1",
  project_id: null,
  title: "Arreglar login",
  body: null,
  author: "Ana",
  author_id: "ana",
  url: null,
  state: "active",
  happened_at: "2026-12-27T00:00:00Z",
  similarity: 0.8,
  ...over,
});
const pull = (over: Partial<Memory>) =>
  memory({ kind: "pull", state: "open", author: "ana-gh", author_id: null, ...over });

const pick = (...found: Memory[]) => pickCandidates(found, "nueva", luis, 0.7, NOW).map((m) => m.id);

describe("pickCandidates", () => {
  it("toma tareas y pull requests de otras personas", () => {
    expect(pick(memory({ id: "a" }), pull({ id: "b" }))).toEqual(["a", "b"]);
  });

  it("descarta lo propio, también lo hecho con mi usuario de GitHub", () => {
    expect(pick(memory({ author_id: "luis" }), pull({ author: "Luis-GH" }), memory({ id: "nueva" }))).toEqual([]);
  });

  it("descarta lo poco parecido, terminado, viejo o que no es trabajo", () => {
    expect(
      pick(
        memory({ similarity: 0.6 }),
        memory({ state: "done" }),
        pull({ state: "closed" }),
        pull({ happened_at: "2026-01-01T00:00:00Z" }),
        memory({ kind: "decision", state: null }),
      ),
    ).toEqual([]);
  });

  it("limita cuántos se envían a la IA", () => {
    expect(pick(...[1, 2, 3, 4, 5, 6].map((n) => memory({ id: String(n) })))).toHaveLength(4);
  });
});

describe("detectOverlaps", () => {
  const item = { title: "Corregir el inicio de sesión", author: "Luis" };
  const answer = (overlap_level: Verdict["overlap_level"]) =>
    vi.fn(async (): Promise<Verdict> => ({ overlap_level, reason: "r", suggestion: "s" }));

  it("enlaza la alerta a una tarea o a algo de GitHub", async () => {
    const alerts = await detectOverlaps(item, [memory({ id: "t" }), pull({ id: "p" })], answer("duplicate"));
    expect(alerts.map((a) => [a.related_item_id, a.related_activity_id])).toEqual([["t", null], [null, "p"]]);
  });

  it("no alerta si solo están relacionados", async () => {
    expect(await detectOverlaps(item, [memory({})], answer("related"))).toEqual([]);
  });
});
