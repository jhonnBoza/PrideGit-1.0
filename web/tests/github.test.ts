import { describe, expect, it } from "vitest";
import { parseRepo, toActivity } from "../lib/github";

describe("parseRepo", () => {
  it("acepta nombre corto o URL", () => {
    expect(parseRepo("vercel/next.js")).toBe("vercel/next.js");
    expect(parseRepo("https://github.com/vercel/next.js.git")).toBe("vercel/next.js");
    expect(parseRepo("https://github.com/ana/tienda/")).toBe("ana/tienda");
  });

  it("rechaza rutas que no son un repositorio", () => {
    for (const bad of ["", "solo", "a/b/c", "a/..", "../x", "https://otro.com/a/b"]) {
      expect(parseRepo(bad)).toBeNull();
    }
  });
});

describe("toActivity", () => {
  const commit = (message: string) => ({
    sha: "abc",
    html_url: "u",
    commit: { message, author: { name: "Ana Pérez", date: "2026-12-01T00:00:00Z" } },
    author: null,
  });
  const issue = (over: object) => ({
    number: 1,
    title: "t",
    body: null,
    html_url: "u",
    state: "closed",
    user: { login: "ana" },
    created_at: "2026-12-01T00:00:00Z",
    ...over,
  });

  it("separa asunto y cuerpo, y omite los commits de merge", () => {
    const rows = toActivity([commit("fix: sesión\n\nEl token vencía"), commit("Merge branch x")], [], []);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ title: "fix: sesión", body: "El token vencía", author: "Ana Pérez" });
  });

  it("distingue un PR integrado y no lo repite como issue", () => {
    const rows = toActivity([], [issue({ merged_at: "2026-12-02" })], [issue({ pull_request: {} }), issue({ number: 2 })]);
    expect(rows.map((r) => [r.kind, r.state])).toEqual([["pull", "merged"], ["issue", "closed"]]);
  });
});
