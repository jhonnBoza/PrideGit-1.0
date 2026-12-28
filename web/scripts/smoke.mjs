// Prueba de punta a punta contra los servicios reales (Supabase, GitHub, Gemini)
// con las cuentas ficticias del seed. Borra los proyectos que crea.
//   npm run smoke        (con la app corriendo y después de npm run seed)
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
const password = process.env.SEED_PASSWORD;
const domain = process.env.SEED_EMAIL_DOMAIN || "example.org";
const app = process.env.SEED_APP_URL || "http://localhost:3000";

async function signIn(name) {
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.auth.signInWithPassword({ email: `${name}@${domain}`, password });
  if (error) throw error;
  const api = async (path, method = "GET", body) => {
    const response = await fetch(app + path, {
      method,
      headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(70_000),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`${response.status} ${json.error}`);
    return json;
  };
  return { id: data.user.id, supabase, api };
}

let failures = 0;
async function step(name, run) {
  const start = Date.now();
  try {
    const detail = await run();
    console.log(`OK    ${name} (${((Date.now() - start) / 1000).toFixed(1)} s)${detail ? `\n      ${detail}` : ""}`);
  } catch (error) {
    failures++;
    console.log(`FALLA ${name}: ${error.message}`);
  }
}
const check = (condition, message) => {
  if (!condition) throw new Error(message);
};

const [ana, luis] = await Promise.all([signIn("ana"), signIn("luis")]);
const { data: team } = await ana.supabase.from("teams").select("id").single();
const created = [];

try {
  await step("Proyecto de ejemplo", async () => {
    created.push((await ana.api("/api/demo", "POST")).id);
  });
  const demo = created[0];
  check(demo, "Sin proyecto de ejemplo no se puede seguir.");

  await Promise.all([
    step("El ejemplo genera una alerta contra un PR", async () => {
      const { alerts } = await luis.api("/api/alerts");
      const alert = alerts.find((a) => a.item.project_id === demo);
      check(alert, "no se creó ninguna alerta");
      check(alert.related?.title, "la alerta no trae con qué se cruza");
      return `[${alert.overlap_level}] ${alert.item.title} <-> ${alert.related.title}. ${alert.reason}`;
    }),
    step("Resumen del proyecto", async () => {
      const { summary } = await ana.api(`/api/projects/${demo}/summary`, "POST");
      return summary.what_is;
    }),
    step("Chat con citas", async () => {
      const reply = await luis.api("/api/chat", "POST", {
        question: "¿Por qué usamos Redis para el carrito?",
        project_id: demo,
      });
      check(reply.sources.some((s) => s.kind === "decision"), "no citó la decisión");
      return `${reply.answer} [${reply.sources.map((s) => s.title).join(" | ")}]`;
    }),
    step("Chat sin evidencia: no inventa", async () => {
      const reply = await luis.api("/api/chat", "POST", {
        question: "¿Cuánto pagamos de alquiler por la oficina?",
        project_id: demo,
      });
      check(reply.sources.length === 0, `inventó: ${reply.answer}`);
      return reply.answer;
    }),
    step("Notas de reunión", async () => {
      const { extracted } = await ana.api("/api/meeting-notes", "POST", {
        title: "Revisión de pagos",
        project_id: demo,
        content:
          "Carla propuso cambiar de pasarela, pero decidimos quedarnos con la actual porque migrar tomaría tres semanas. Luis va a documentar el error 402 antes del viernes. No quedó claro quién habla con el banco.",
      });
      check(extracted?.decisions.length === 1, `esperaba 1 decisión, hubo ${extracted?.decisions.length}`);
      check(extracted.action_items.length >= 1, "no sacó pendientes");
      return `${extracted.decisions[0].title} | ${extracted.action_items.map((a) => `${a.task} (${a.owner})`).join("; ")}`;
    }),
    step("Repositorio público: historial", async () => {
      const { data, error } = await ana.supabase
        .from("projects")
        .insert({ team_id: team.id, created_by: ana.id, name: "Prueba GitHub", category: "Ejemplo", repo: "octocat/Hello-World" })
        .select("id")
        .single();
      if (error) throw error;
      created.push(data.id);
      const { count } = await ana.api(`/api/projects/${data.id}/sync`, "POST");
      await ana.api(`/api/projects/${data.id}/sync`, "POST");
      const saved = await luis.supabase.from("activity").select("id", { count: "exact", head: true }).eq("project_id", data.id);
      check(count > 0 && saved.count === count, `trajo ${count} y guardó ${saved.count}: se duplicó o faltó`);
      return `${count} movimientos, sin repetirse al sincronizar dos veces`;
    }),
  ]);

  await Promise.all([
    step("Qué me perdí", async () => {
      const { digest, count } = await luis.api("/api/digest?days=7");
      check(digest, "sin resumen");
      return `${count} movimientos. ${digest.headline}`;
    }),
    step("Un compañero mueve y comenta una tarea", async () => {
      const { data: task } = await luis.supabase.from("work_items").select("id").eq("project_id", demo).eq("status", "todo").limit(1).single();
      await luis.api(`/api/work-items/${task.id}`, "PATCH", { status: "active" });
      const { error } = await luis.supabase
        .from("task_comments")
        .insert({ item_id: task.id, team_id: team.id, author_id: luis.id, body: "La tomo yo" });
      if (error) throw error;
    }),
    step("Perfil", async () => {
      const { error } = await luis.supabase.from("profiles").update({ title: "Backend", skills: ["Node.js", "PostgreSQL"] }).eq("id", luis.id);
      if (error) throw error;
    }),
    step("Sin sesión no se entra", async () => {
      const response = await fetch(`${app}/api/alerts`);
      check(response.status === 401, `respondió ${response.status}`);
    }),
  ]);
} finally {
  if (created.length > 0) {
    const { error } = await ana.supabase.from("projects").delete().in("id", created);
    console.log(error ? `No se pudo limpiar: ${error.message}` : "Proyectos de prueba borrados.");
  }
}
console.log(failures ? `\n${failures} fallas.` : "\nTodo bien.");
process.exitCode = failures ? 1 : 0;
