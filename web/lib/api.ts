import { getSupabase } from "./supabase/browser";

// fetch hacia /api con el token de la sesión actual.
export async function api<T>(
  path: string,
  method = "GET",
  body?: object,
  headers: Record<string, string> = {},
): Promise<T> {
  const { data } = await getSupabase().auth.getSession();
  const response = await fetch(path, {
    method,
    headers: {
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
      "Content-Type": "application/json",
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error ?? "Algo salió mal. Intenta de nuevo.");
  return json as T;
}
