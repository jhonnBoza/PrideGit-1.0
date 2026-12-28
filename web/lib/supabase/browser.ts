import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./config";

let client: SupabaseClient | undefined;

// Se crea al primer uso para que el build no falle sin variables de entorno.
export function getSupabase(): SupabaseClient {
  client ??= createClient(supabaseUrl, supabaseKey, { auth: { flowType: "pkce" } });
  return client;
}
