import { describe, expect, it } from "vitest";
import { commitToWork, parseRepo } from "../lib/github";

describe("parseRepo", () => {
  it("acepta nombre corto o URL", () => {
    expect(parseRepo("vercel/next.js")).toBe("vercel/next.js");
    expect(parseRepo("https://github.com/vercel/next.js.git")).toBe("vercel/next.js");
  });

  it("rechaza rutas que no son un repositorio", () => {
    for (const bad of ["", "solo", "a/b/c", "a/..", "../x", "https://otro.com/a/b"]) {
      expect(parseRepo(bad)).toBeNull();
    }
  });
});

describe("commitToWork", () => {
  it("usa el asunto como título y agrega los archivos", () => {
    const work = commitToWork({
      sha: "abc1234",
      message: "fix: renovar sesión\n\nEl token vencía",
      author: "ana",
      date: "",
      url: "",
      additions: 1,
      deletions: 0,
      files: ["lib/auth.ts"],
    });
    expect(work).toEqual({
      title: "fix: renovar sesión",
      description: "El token vencía\nArchivos: lib/auth.ts",
    });
  });
});
