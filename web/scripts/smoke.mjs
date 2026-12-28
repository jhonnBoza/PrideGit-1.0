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
const { data: team } = await ana.supabase.from("teams").select("id").eq("name", "Equipo Demo").limit(1).single();
const switchTo = async (person, id) => {
  const { error } = await person.supabase.rpc("switch_team", { p_team: id });
  if (error) throw error;
};
await Promise.all([switchTo(ana, team.id), switchTo(luis, team.id)]);
const created = [];

try {
  await step("Cambiar de equipo: no se mezcla nada", async () => {
    const name = "Grupo de tesis (ejemplo)";
    const find = () => ana.supabase.from("teams").select("id").eq("name", name).limit(1).maybeSingle();
    let { data: thesis } = await find();
    if (!thesis) {
      const { error } = await ana.supabase.rpc("create_team", { p_name: name, p_kind: "Estudios" });
      if (error) throw error;
      ({ data: thesis } = await find());
    }
    try {
      await switchTo(ana, thesis.id);
      const { data } = await ana.supabase.from("work_items").select("team_id");
      check(data.every((t) => t.team_id === thesis.id), "se ven tareas del otro equipo");
    } finally {
      await switchTo(ana, team.id);
    }
    const { data } = await ana.supabase.from("work_items").select("id").limit(1);
    check(data.length === 1, "al volver no se ven las tareas del equipo");
  });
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
      await luis.api("/api/digest"); // desde su última visita a este equipo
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
    step("Chat: el mensaje de Ana le llega a Luis en vivo", async () => {
      const body = `Mensaje de prueba ${Date.now()}`;
      const channel = luis.supabase.channel("smoke");
      let sent;
      try {
        const received = new Promise((resolve, reject) => {
          setTimeout(() => reject(new Error("no llegó en 20 s")), 20_000).unref();
          channel
            .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, ({ new: row }) => {
              if (row.body === body) resolve();
            })
            // "system" avisa cuando el servidor ya escucha la tabla; antes, un mensaje se perdería.
            .on("system", {}, async ({ status, message }) => {
              if (status !== "ok") return reject(new Error(message));
              const { data, error } = await ana.supabase.from("messages").insert({ body }).select("id").single();
              if (error) return reject(error);
              sent = data.id;
            })
            .subscribe();
        });
        await received;
      } finally {
        await luis.supabase.removeChannel(channel);
        if (sent) await ana.supabase.from("messages").delete().eq("id", sent);
      }
    }),
    step("Mi día: cerrar una tarea de otro equipo sin entrar", async () => {
      const day = async () => (await ana.supabase.rpc("my_day").throwOnError()).data;
      const task = (await day()).find((t) => t.team_id !== team.id);
      if (!task) return "Ana no tiene tareas en otros equipos (falta npm run seed:groups)";
      const set = (person, p_status) => person.supabase.rpc("set_my_task_status", { p_item: task.id, p_status });
      check((await set(luis, "done")).error, "Luis pudo cerrar una tarea de Ana");
      check(!(await set(ana, "done")).error, "Ana no pudo cerrar su tarea");
      try {
        check(!(await day()).some((t) => t.id === task.id), "la tarea cerrada sigue saliendo");
      } finally {
        await set(ana, task.status);
      }
      return `${task.team_name}: ${task.title}`;
    }),
    step("Al asignar a Luis, se compara con lo de los demás y no con lo suyo", async () => {
      const { item, alerts } = await ana.api("/api/work-items", "POST", {
        title: "Corregir el inicio de sesión",
        description: "La sesión expira y no se renueva.",
        assignee_id: luis.id,
      });
      try {
        const { data } = await ana.supabase.from("work_items").select("id, author_id, assignee_id").throwOnError();
        const owner = (id) => data.filter((t) => t.id === id).map((t) => t.assignee_id ?? t.author_id)[0];
        const owners = alerts.filter((a) => a.related_item_id).map((a) => owner(a.related_item_id));
        check(!owners.includes(luis.id), "avisó contra una tarea del propio Luis");
        check(owners.includes(ana.id), "no avisó contra la tarea de Ana");
      } finally {
        await ana.supabase.from("work_items").delete().eq("id", item.id);
      }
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
