import type { SupabaseClient } from "@supabase/supabase-js";

export async function embed(supabase: SupabaseClient, text: string): Promise<number[]> {
  const { data, error } = await supabase.functions.invoke("embed", { body: { input: text } });
  if (error || !Array.isArray(data?.embedding)) {
    throw new Error(`No se pudo generar el embedding: ${error?.message ?? "respuesta vacía"}`);
  }
  return data.embedding;
}
