import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./config";

export type Profile = {
  id: string;
  team_id: string;
  display_name: string;
  github_username: string | null;
  last_seen_at: string;
};

type Auth =
  | { ok: true; supabase: SupabaseClient; profile: Profile }
  | { ok: false; response: Response };

const fail = (status: number, error: string): Auth => ({
  ok: false,
  response: Response.json({ error }, { status }),
});

// Para las rutas /api: valida el JWT del header Authorization (web o móvil) y
// devuelve un cliente que consulta COMO ese usuario, así que RLS se aplica.
export async function authenticate(request: Request): Promise<Auth> {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return fail(401, "Falta el token de sesión.");

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return fail(401, "Sesión inválida o vencida.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, team_id, display_name, github_username, last_seen_at")
    .eq("id", data.user.id)
    .single();
  if (profileError) return fail(500, "No se pudo leer tu perfil.");
  if (!profile.team_id) return fail(403, "Todavía no perteneces a un equipo.");

  return { ok: true, supabase, profile };
}
