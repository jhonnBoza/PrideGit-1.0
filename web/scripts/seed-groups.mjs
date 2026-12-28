// Tres grupos ficticios (estudios, trabajo y amigos) con las mismas personas en
// roles distintos, para ver cómo se manejan varios equipos. Ejecutar después de
// "npm run seed". Un grupo que ya tiene proyectos no se vuelve a llenar.
//   npm run seed:groups
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
const password = process.env.SEED_PASSWORD;
const domain = process.env.SEED_EMAIL_DOMAIN || "example.org";
const app = process.env.SEED_APP_URL || "http://localhost:3000";

if (!url || !key || !password) {
  console.error("Completa las variables de Supabase y SEED_PASSWORD en web/.env.local.");
  process.exit(1);
}

const ok = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const date = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

const people = {};
for (const name of ["Ana", "Luis", "Carla"]) {
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { session, user } = ok(
    await db.auth.signInWithPassword({ email: `${name.toLowerCase()}@${domain}`, password }),
  );
  people[name] = { db, id: user.id, token: session.access_token };
}

// Tareas: [proyecto, título, responsable, estado, días para vencer]
const groups = [
  {
    name: "Grupo de tesis (ejemplo)",
    kind: "Estudios",
    lead: "Ana",
    projects: [
      ["Tesis: app de reciclaje", "Estudios", "App para ubicar puntos de reciclaje cercanos en Lima."],
      ["Curso de Base de Datos", "Estudios", "Trabajo final: modelo y consultas de una biblioteca."],
    ],
    tasks: [
      [0, "Escribir el marco teórico", "Ana", "active", 3],
      [0, "Entrevistar a 10 vecinos", "Carla", "active", 5],
      [0, "Preparar las diapositivas de la sustentación", "Luis", "todo", 12],
      [0, "Definir el problema y los objetivos", "Ana", "done", null],
      [1, "Diagrama entidad-relación de la biblioteca", "Luis", "done", null],
      [1, "Escribir las consultas de préstamos vencidos", "Carla", "todo", 6],
    ],
    decision: [0, "Usar encuestas y entrevistas, no solo encuestas", "El asesor pidió entender el porqué, y las encuestas solas no lo muestran.", "Ana"],
    note: ["Ana", 0, "Reunión con el asesor", "El asesor aprobó los objetivos. Decidimos limitar el estudio a dos distritos porque no alcanza el tiempo para toda Lima. Carla coordina las entrevistas. Luis arma las diapositivas. Falta definir si la app funcionará sin internet."],
    check: ["Luis", 0, "Redactar las bases teóricas de la tesis", "Antecedentes y conceptos sobre reciclaje."],
    chat: [
      ["Ana", "Chicos, el asesor respondió: aprobó los objetivos 🎉"],
      ["Carla", "¡Genial! Yo ya tengo 4 entrevistas listas."],
      ["Luis", "Yo avanzo con las diapositivas el fin de semana."],
    ],
  },
  {
    name: "Agencia web (ejemplo)",
    kind: "Trabajo",
    lead: "Luis",
    projects: [
      ["Reservas para una clínica", "Cliente", "Web ficticia para reservar citas médicas en línea."],
      ["Web de un restaurante", "Cliente", "Carta digital y pedidos para un restaurante ficticio."],
    ],
    tasks: [
      [0, "Calendario de citas por doctor", "Luis", "active", 2],
      [0, "Enviar recordatorio de cita por correo", "Ana", "active", 4],
      [0, "Diseñar la pantalla de reserva", "Carla", "done", null],
      [1, "Subir las fotos de la carta", "Carla", "todo", 7],
      [1, "Botón para pedir por WhatsApp", "Ana", "todo", 9],
    ],
    decision: [0, "Confirmar la cita sin pago previo", "El cliente prefiere menos pasos; se cobrará en recepción.", "Luis"],
    note: ["Luis", 1, "Llamada con el restaurante", "El cliente quiere abrir la web a fin de mes. Se decidió empezar solo con recojo en tienda porque todavía no tienen repartidores. Carla pide las fotos de los platos. Queda pendiente saber si aceptarán tarjeta."],
    check: ["Carla", 0, "Avisar al paciente por email antes de su cita", "Un correo automático un día antes."],
    chat: [
      ["Luis", "Buenos días. Hoy cerramos el calendario de citas."],
      ["Ana", "Yo sigo con los recordatorios, lo tengo casi listo."],
      ["Carla", "El restaurante me manda las fotos mañana."],
    ],
  },
  {
    name: "Proyecto con amigos (ejemplo)",
    kind: "Amigos",
    lead: "Carla",
    projects: [
      ["App para dividir gastos", "Personal", "Para saber quién debe a quién después de un viaje."],
      ["Videojuego retro", "Experimento", "Juego de plataformas en 2D hecho los fines de semana."],
    ],
    tasks: [
      [0, "Calcular quién le debe a quién", "Ana", "active", null],
      [0, "Escanear boletas con la cámara", "Luis", "todo", null],
      [0, "Elegir los colores de la app", "Carla", "done", null],
      [1, "Dibujar al personaje principal", "Carla", "active", null],
      [1, "Programar el salto y las colisiones", "Luis", "active", null],
    ],
    decision: [1, "Hacer un solo nivel, pero bien terminado", "Ya dejamos dos juegos a medias por querer hacer demasiado.", "Carla"],
    note: ["Carla", 0, "Llamada del domingo", "Acordamos que la primera versión funcione sin crear cuenta, porque nadie quiere registrarse para dividir una pizza. Ana hace el cálculo de deudas. Luis prueba la lectura de boletas. No sabemos si publicarla en la tienda."],
    check: ["Luis", 0, "Sacar la cuenta de cuánto debe cada amigo", "Que reste lo que cada uno ya pagó."],
    chat: [
      ["Carla", "¿Hoy a las 8 avanzamos un rato?"],
      ["Luis", "Yo sí, el salto ya funciona 😎"],
      ["Ana", "Me uno a las 8:30."],
    ],
  },
];

const switchAll = (id) =>
  Promise.all(Object.values(people).map(({ db }) => db.rpc("switch_team", { p_team: id }).then(ok)));

async function post(name, path, body) {
  const response = await fetch(`${app}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${people[name].token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

async function fill(group) {
  const lead = people[group.lead];
  const find = async () =>
    ok(await lead.db.from("teams").select("id, join_code").eq("name", group.name).limit(1).maybeSingle());
  let team = await find();
  if (!team) {
    ok(await lead.db.rpc("create_team", { p_name: group.name, p_kind: group.kind }));
    team = await find();
  }
  for (const { db } of Object.values(people)) {
    const { error } = await db.rpc("join_team", { p_code: team.join_code });
    if (error && error.message !== "already_in_team") throw error;
  }
  await switchAll(team.id);

  const existing = ok(await lead.db.from("projects").select("id").limit(1));
  if (existing.length > 0) return console.log(`${group.name}: ya tenía datos (código ${team.join_code})`);

  const base = { team_id: team.id };
  const projects = [];
  for (const [name, category, description] of group.projects) {
    const row = { ...base, created_by: lead.id, name, category, description };
    projects.push(ok(await lead.db.from("projects").insert(row).select("id").single()).id);
  }
  ok(await lead.db.from("work_items").insert(
    group.tasks.map(([project, title, assignee, status, due]) => ({
      ...base,
      author_id: lead.id,
      project_id: projects[project],
      title,
      status,
      assignee_id: people[assignee].id,
      due_date: due === null ? null : date(due).slice(0, 10),
    })),
  ));
  const [project, title, rationale, decided_by] = group.decision;
  ok(await lead.db.from("decisions").insert({
    ...base, author_id: lead.id, project_id: projects[project], title, rationale, decided_by, created_at: date(-3),
  }));
  for (const [name, body] of group.chat) ok(await people[name].db.from("messages").insert({ body }));

  // Lo que sigue pasa por la IA de verdad: la nota y la alerta de duplicado.
  const [noteAuthor, noteProject, noteTitle, content] = group.note;
  const note = await post(noteAuthor, "/api/meeting-notes", { title: noteTitle, content, project_id: projects[noteProject] });
  const [author, taskProject, taskTitle, description] = group.check;
  const task = await post(author, "/api/work-items", { title: taskTitle, description, project_id: projects[taskProject] });
  console.log(
    `${group.name}: código ${team.join_code} · nota ${note.extracted ? "leída" : "SIN leer"} · ` +
      (task.checked ? `${task.alerts.length} alerta(s)` : "tarea SIN revisar"),
  );
}

const home = ok(await people.Ana.db.from("teams").select("id").eq("name", "Equipo Demo").limit(1).single());
try {
  for (const group of groups) await fill(group);
} finally {
  await switchAll(home.id);
}
