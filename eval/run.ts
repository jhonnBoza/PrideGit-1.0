// Evalúa la detección de trabajo repetido con pares etiquetados, usando el mismo
// código que la app (embeddings y juez). Desde web/:
//   npm run eval            usa las respuestas guardadas en eval/results.json
//   npm run eval -- --fresh vuelve a preguntarle todo a la IA
// Los pares en posición par sirven para elegir el umbral ("ajuste"); los demás,
// para comprobarlo con casos que no influyeron en la elección ("control").
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import type { Verdict } from "../web/lib/schemas";

type Level = Verdict["overlap_level"];
type Case = { label: Level; style: "chat" | "formal"; a: string; a_detail?: string; b: string; b_detail?: string };
type Result = Case & { set: "ajuste" | "control"; similarity: number; verdict: Verdict };

const LEVELS: Level[] = ["duplicate", "partial", "related", "unrelated"];
const THRESHOLDS = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
const file = (name: string) => new URL(name, import.meta.url);
const isAlert = (level: Level) => level === "duplicate" || level === "partial";

async function ask(): Promise<Result[]> {
  // Node pide la extensión en los import; el código de la app no la escribe.
  registerHooks({
    resolve: (name, context, next) =>
      next(
        name.startsWith(".") && !/\.\w+$/.test(name) && !context.parentURL?.includes("node_modules") ? `${name}.ts` : name,
        context,
      ),
  });
  const { embedMany } = await import("../web/lib/ai/gemini.ts");
  const { judge } = await import("../web/lib/ai/judge.ts");

  const cases: Case[] = JSON.parse(readFileSync(file("cases.json"), "utf8"));
  const text = (title: string, detail?: string) => [title, detail].filter(Boolean).join(". ");
  const [a, b] = await Promise.all([
    embedMany(cases.map((c) => text(c.a, c.a_detail))),
    embedMany(cases.map((c) => text(c.b, c.b_detail))),
  ]);

  // De a 4 y con espera si la IA llega a su límite por minuto.
  const verdicts: Verdict[] = [];
  let next = 0;
  const worker = async () => {
    while (next < cases.length) {
      const i = next++;
      const c = cases[i];
      for (let attempt = 1; ; attempt++) {
        try {
          verdicts[i] = await judge(
            { title: c.a, description: c.a_detail, author: "Ana" },
            { title: c.b, description: c.b_detail, author: "Luis", kind: "tarea en curso" },
          );
          break;
        } catch (error) {
          if (attempt === 4 || (error as { status?: number }).status !== 429) throw error;
          await new Promise((resolve) => setTimeout(resolve, 20_000));
        }
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);

  return cases.map((c, i) => ({
    ...c,
    set: i % 2 === 0 ? "ajuste" : "control",
    similarity: cosine(a[i], b[i]),
    verdict: verdicts[i],
  }));
}

function cosine(a: number[], b: number[]) {
  const dot = (x: number[], y: number[]) => x.reduce((sum, v, i) => sum + v * y[i], 0);
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// Avisa solo si pasa el umbral Y el juez dice repetido o parcial, como la app.
function measure(results: Result[], threshold: number) {
  const judged = results.filter((r) => r.similarity >= threshold);
  const alerts = judged.filter((r) => isAlert(r.verdict.overlap_level));
  const hits = alerts.filter((r) => isAlert(r.label)).length;
  const real = results.filter((r) => isAlert(r.label)).length;
  return { judged: judged.length, hits, real, false: alerts.length - hits, alerts: alerts.length };
}

const percent = (part: number, total: number) => (total ? `${Math.round((part / total) * 100)} % (${part}/${total})` : "sin casos");
const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => "---"), ...rows].map((r) => `| ${r.join(" | ")} |`).join("\n");

const fresh = process.argv.includes("--fresh") || !existsSync(file("results.json"));
const results: Result[] = fresh ? await ask() : JSON.parse(readFileSync(file("results.json"), "utf8"));
if (fresh) writeFileSync(file("results.json"), `${JSON.stringify(results, null, 2)}\n`);

const byThreshold = (set: Result[]) =>
  table(
    ["Umbral", "Repetidos detectados", "Avisos correctos", "Falsas alarmas", "Pares que lee la IA"],
    THRESHOLDS.map((t) => {
      const m = measure(set, t);
      return [t.toFixed(2), percent(m.hits, m.real), percent(m.hits, m.alerts), m.false, `${m.judged}/${set.length}`];
    }),
  );
const similarity = (level: Level) => {
  const values = results.filter((r) => r.label === level).map((r) => r.similarity).sort((x, y) => x - y);
  return [level, values[0].toFixed(3), values[Math.floor(values.length / 2)].toFixed(3), values.at(-1)!.toFixed(3)];
};
const wrong = results.filter((r) => isAlert(r.label) !== isAlert(r.verdict.overlap_level));
const styles = (["formal", "chat"] as const).map((style) => {
  const real = results.filter((r) => r.style === style && isAlert(r.label));
  return [style, ...[0.7, 0.6, 0.5].map((t) => percent(real.filter((r) => r.similarity >= t).length, real.length))];
});

const report = `# Evaluación de la detección de trabajo repetido

Generado por \`npm run eval\` (desde \`web/\`) con los ${results.length} pares de \`eval/cases.json\`. Umbral elegido: **0.60** (motivo en \`DECISIONS.md\`, D30).

"Repetidos detectados" es el recall y "Avisos correctos" la precisión, contando como aviso \`duplicate\` y \`partial\`.

**Límites:** los pares y sus etiquetas los redactó la IA que ayudó a programar, antes de ver resultados; falta que los revise una persona. Son pocos, inventados y con una sola respuesta del juez por par. Se mide par contra par, no la búsqueda dentro de un equipo con muchas tareas.

## Por umbral: mitad de ajuste (${results.filter((r) => r.set === "ajuste").length} pares)

${byThreshold(results.filter((r) => r.set === "ajuste"))}

## Por umbral: mitad de control (${results.filter((r) => r.set === "control").length} pares)

${byThreshold(results.filter((r) => r.set === "control"))}

## Parecido según la etiqueta

${table(["Etiqueta", "Mínimo", "Mediana", "Máximo"], LEVELS.map(similarity))}

## Repetidos o parciales que pasan el umbral, según cómo están escritos

${table(["Estilo", "0.70", "0.60", "0.50"], styles)}

## Matriz de confusión del juez (los ${results.length} pares, sin umbral)

${table(
  ["Etiqueta real ↓ / IA →", ...LEVELS],
  LEVELS.map((real) => [real, ...LEVELS.map((ai) => results.filter((r) => r.label === real && r.verdict.overlap_level === ai).length)]),
)}

## Errores del juez al decidir si avisa

${table(
  ["Tarea nueva", "Ya existe", "Etiqueta", "IA", "Parecido", "Motivo que dio"],
  wrong.map((r) => [r.a, r.b, r.label, r.verdict.overlap_level, r.similarity.toFixed(3), r.verdict.reason]),
)}
`;
writeFileSync(file("../docs/eval-results.md"), report);
console.log(report);
