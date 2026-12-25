// Solo valores públicos: la publishable (anon) key puede llegar al navegador
// porque los datos están protegidos por RLS.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const isSupabaseConfigured = supabaseUrl !== "" && supabaseKey !== "";
