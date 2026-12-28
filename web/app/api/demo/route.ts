import { authenticate } from "@/lib/supabase/server";
import { checkItem } from "@/lib/similarity/check-item";

export const maxDuration = 60;

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

// Crea un proyecto ficticio con historial, decisiones y tareas para que la app
// se entienda sin conectar nada. La alerta que aparece la genera la IA de verdad.
export async function POST(request: Request) {
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  const { supabase, profile } = auth;

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      team_id: profile.team_id,
      created_by: profile.id,
      name: "Tienda online (ejemplo)",
      description: "Tienda web ficticia para probar PrideGit: catálogo, carrito y pagos.",
      category: "Ejemplo",
      languages: ["TypeScript", "SQL"],
    })
    .select("id")
    .single();
  if (error) return Response.json({ error: "No se pudo crear el ejemplo." }, { status: 500 });

  const base = { team_id: profile.team_id, project_id: project.id };
  const mine = { ...base, author_id: profile.id };
  const activity = [
    { kind: "pull", state: "open", author: "ana-demo", days: 1, title: "Renovar la sesión cuando vence el token", body: "Los usuarios quedaban fuera a los 60 minutos. Se renueva el token en segundo plano." },
    { kind: "commit", state: null, author: "luis-demo", days: 2, title: "Guardar el carrito en Redis", body: "El carrito sobrevive si el usuario cambia de dispositivo." },
    { kind: "issue", state: "open", author: "carla-demo", days: 3, title: "El pago falla con tarjetas extranjeras", body: "La pasarela responde error 402 cuando la moneda no es PEN." },
    { kind: "pull", state: "merged", author: "carla-demo", days: 5, title: "Filtros por categoría y precio en el catálogo", body: "Incluye paginación." },
    { kind: "commit", state: null, author: "ana-demo", days: 6, title: "Agregar pruebas al cálculo de descuentos", body: null },
  ];

  const inserted = await Promise.all([
    supabase.from("activity").insert(
      activity.map(({ days, ...a }, i) => ({
        ...a,
        ...base,
        external_id: `demo-${i}`,
        url: "https://example.com",
        happened_at: daysAgo(days),
      })),
    ),
    supabase.from("decisions").insert([
      { ...mine, title: "Usar Redis para el carrito", rationale: "Se consulta en cada página y Postgres sumaba 200 ms. Si se pierde, el usuario solo vuelve a llenarlo.", decided_by: "Luis", created_at: daysAgo(4) },
      { ...mine, title: "Cobrar solo en soles en la primera versión", rationale: "El 95 % de las ventas es local y la pasarela cobra extra por multimoneda.", decided_by: "Carla", created_at: daysAgo(8) },
    ]),
    supabase.from("meeting_notes").insert({
      ...mine,
      title: "Planificación de la semana",
      content: "Ana sigue con el problema de sesiones. Luis termina el carrito y pasa a correos de confirmación. Carla revisa el error de pagos con tarjetas extranjeras. Queda por definir si se ofrece envío gratis.",
      extracted: {
        summary: "Reparto de la semana entre sesiones, carrito y pagos.",
        decisions: [],
        action_items: [
          { task: "Revisar el error de pagos con tarjetas extranjeras", owner: "Carla" },
          { task: "Preparar los correos de confirmación", owner: "Luis" },
        ],
        open_questions: ["¿Se ofrece envío gratis?"],
      },
      created_at: daysAgo(3),
    }),
    supabase.from("work_items").insert([
      { ...mine, title: "Enviar correo de confirmación de compra", status: "todo", description: "Con el detalle del pedido y el número de seguimiento." },
      { ...mine, title: "Escribir la guía de despliegue", status: "done", description: null },
    ]),
  ]);
  const { data: task, error: taskError } = await supabase
    .from("work_items")
    .insert({ ...mine, title: "Corregir que el login se cierra solo", description: "La sesión expira y no se renueva.", status: "active" })
    .select("id, title, description")
    .single();
  if (taskError || inserted.some((r) => r.error)) {
    return Response.json({ error: "El ejemplo quedó incompleto. Bórralo e intenta de nuevo." }, { status: 500 });
  }

  await checkItem(supabase, profile, task).catch((cause) => console.error("Ejemplo sin revisar", cause));
  return Response.json({ id: project.id }, { status: 201 });
}
