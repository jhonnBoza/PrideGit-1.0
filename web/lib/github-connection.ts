// Token de GitHub del navegador. Vive solo en esta pestaña (sessionStorage):
// no se guarda en la base de datos.
import { getSupabase } from "./supabase/browser";

const TOKEN = "github_token";
const PENDING = "github_connecting";

export const githubToken = () => sessionStorage.getItem(TOKEN);
export const forgetGithub = () => sessionStorage.removeItem(TOKEN);

export async function connectGithub() {
  sessionStorage.setItem(PENDING, "1");
  return getSupabase().auth.signInWithOAuth({
    provider: "github",
    // "repo" es el único permiso de GitHub OAuth que alcanza repositorios privados.
    options: { scopes: "repo", redirectTo: `${window.location.origin}/repo` },
  });
}

// Al volver de GitHub, supabase-js trae el token una sola vez en la sesión.
export async function captureGithubToken() {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.provider_token;
  if (token && sessionStorage.getItem(PENDING)) {
    sessionStorage.setItem(TOKEN, token);
    sessionStorage.removeItem(PENDING);
  }
}
