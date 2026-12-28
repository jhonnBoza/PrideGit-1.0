// Datos de ejemplo ficticios. Usa el flujo real (registro, equipo y POST
// /api/work-items), así que las alertas las genera la IA. Requiere la app
// corriendo y "Confirm email" desactivado en Supabase.
//   npm run seed
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key } = process.env;
const password = process.env.SEED_PASSWORD;
const domain = process.env.SEED_EMAIL_DOMAIN || "example.org";
const app = process.env.SEED_APP_URL || "http://localhost:3000";

if (!url || !key || !password) {
  console.error("Completa las variables de Supabase y SEED_PASSWORD en web/.env.local.");
  process.exit(1);
}

async function signIn(name) {
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const email = `${name.toLowerCase()}@${domain}`;
  let { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    ({ data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name } },
    }));
  }
  if (error || !data.session) throw new Error(`No se pudo entrar como ${name}: ${error?.message ?? "sin sesión"}`);
  return { name, supabase, token: data.session.access_token };
}

const people = {};
for (const name of ["Ana", "Luis", "Carla"]) people[name] = await signIn(name);

// Ana crea el equipo (si no lo tiene) y el resto se une con el código.
const findTeam = () =>
  people.Ana.supabase.from("teams").select("id, join_code").eq("name", "Equipo Demo").limit(1).maybeSingle();
let { data: team } = await findTeam();
if (!team) {
  const created = await people.Ana.supabase.rpc("create_team", { p_name: "Equipo Demo" });
  if (created.error) throw created.error;
  ({ data: team } = await findTeam());
}
for (const name of ["Luis", "Carla"]) {
  const { error } = await people[name].supabase.rpc("join_team", { p_code: team.join_code });
  if (error && error.message !== "already_in_team") throw error;
}
for (const { supabase } of Object.values(people)) await supabase.rpc("switch_team", { p_team: team.id });

const work = [
  ["Ana", "Arreglar el login", "Los usuarios quedan fuera cuando vence el token."],
  ["Carla", "Diseñar el panel de reportes", "Gráficos semanales para el líder."],
  ["Luis", "Corregir el inicio de sesión", "La sesión expira y no se renueva."],
  ["Carla", "Exportar reportes a PDF", ""],
  ["Luis", "Configurar el pipeline de despliegue", "Desplegar al hacer merge a main."],
  ["Ana", "Agregar recuperación de contraseña", "Enviar un enlace por correo."],
];

for (const [name, title, description] of work) {
  const response = await fetch(`${app}/api/work-items`, {
    method: "POST",
    headers: { Authorization: `Bearer ${people[name].token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ title, description: description || undefined }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  console.log(`${name}: ${title} -> ${result.checked ? `${result.alerts.length} alerta(s)` : "sin revisar (mira la consola del servidor)"}`);
}
console.log(`\nListo. Entra con ana@${domain} y tu SEED_PASSWORD.`);
