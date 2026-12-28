// Token de GitHub del navegador. Vive solo en esta pestaña (sessionStorage):
// no se guarda en la base de datos.
import { getSupabase } from "./supabase/browser";

const TOKEN = "github_token";
const RETURN_TO = "github_return_to";

export const githubToken = () => sessionStorage.getItem(TOKEN);
export const forgetGithub = () => sessionStorage.removeItem(TOKEN);

export function githubHeaders(): Record<string, string> {
  const token = githubToken();
  return token ? { "x-github-token": token } : {};
}

// Pide permiso y vuelve a la pantalla actual (pasando por /login).
export async function connectGithub() {
  const { auth } = getSupabase();
  sessionStorage.setItem(RETURN_TO, window.location.pathname);
  const credentials = {
    provider: "github" as const,
    // "repo" es el único permiso de GitHub OAuth que alcanza repositorios privados.
    options: { scopes: "repo", redirectTo: `${window.location.origin}/login` },
  };

  const { data } = await auth.getUserIdentities();
  const hasGithub = data?.identities.some((i) => i.provider === "github");
  // Quien entró con correo debe VINCULAR GitHub: iniciar sesión con otro correo
  // lo cambiaría de cuenta sin avisar.
  const { error } = hasGithub
    ? await auth.signInWithOAuth(credentials)
    : await auth.linkIdentity(credentials);
  if (error) {
    sessionStorage.removeItem(RETURN_TO);
    throw new Error("No se pudo vincular GitHub a esta cuenta. Sal y entra con «Continuar con GitHub».");
  }
}

// Al volver de GitHub, supabase-js trae el token una sola vez en la sesión.
// Devuelve a qué pantalla ir.
export function finishGithub(providerToken: string | null | undefined): string {
  const returnTo = sessionStorage.getItem(RETURN_TO);
  sessionStorage.removeItem(RETURN_TO);
  if (!returnTo) return "/";
  if (providerToken) sessionStorage.setItem(TOKEN, providerToken);
  return returnTo;
}
