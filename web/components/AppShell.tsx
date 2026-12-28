"use client";

import {
  BellIcon,
  CalendarIcon,
  CommentDiscussionIcon,
  HomeIcon,
  OrganizationIcon,
  PeopleIcon,
  PlusIcon,
  RepoIcon,
  SearchIcon,
  SignOutIcon,
  SparkleIcon,
} from "@primer/octicons-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { forgetGithub } from "@/lib/github-connection";
import { must, useQuery } from "@/lib/query";
import { getSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Member, Team } from "@/lib/types";
import { TeamSetup } from "./TeamSetup";
import { Avatar, Loading } from "./ui";

export type Session = {
  me: Member;
  team: Team;
  teams: Team[];
  members: Member[];
  newAlerts: number;
  reload: () => Promise<void>;
  switchTeam: (id: string, to?: string) => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

// Datos de la persona y su equipo, disponibles en cualquier pantalla interna.
export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession fuera de AppShell");
  return session;
}

const links = [
  { href: "/", label: "Inicio", icon: HomeIcon },
  { href: "/day", label: "Mi día", icon: CalendarIcon },
  { href: "/projects", label: "Proyectos", icon: RepoIcon },
  { href: "/chat", label: "Chat", icon: CommentDiscussionIcon },
  { href: "/ask", label: "Preguntar", icon: SparkleIcon },
  { href: "/alerts", label: "Alertas", icon: BellIcon },
  { href: "/team", label: "Equipo", icon: PeopleIcon },
  { href: "/teams", label: "Mis equipos", icon: OrganizationIcon },
];

type State = { status: "loading" | "error" | "no-team" } | { status: "ready"; data: Omit<Session, "newAlerts" | "reload" | "switchTeam"> };

// Navegación y control de acceso: sin sesión va a /login, sin equipo lo pide.
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<State>({ status: "loading" });
  const [newAlerts, setNewAlerts] = useState(0);

  const load = useCallback(async () => {
    if (!isSupabaseConfigured) return router.replace("/login");
    const supabase = getSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return router.replace("/login");

    const userId = data.session.user.id;
    const [profile, teams] = await Promise.all([
      supabase.from("profiles").select("team_id").eq("id", userId).single(),
      supabase.from("teams").select("id, name, kind, join_code").order("name"),
    ]);
    if (profile.error || teams.error) return setState({ status: "error" });
    const team = teams.data.find((t) => t.id === profile.data.team_id);
    if (!team) return setState({ status: "no-team" });

    const rows = await supabase
      .from("team_members")
      .select("role, last_seen_at, profile:profiles(id, display_name, title, bio, skills, github_username, avatar_url)")
      .eq("team_id", team.id)
      .overrideTypes<
        (Pick<Member, "role" | "last_seen_at"> & { profile: Omit<Member, "role" | "last_seen_at"> })[],
        { merge: false }
      >();
    if (rows.error) return setState({ status: "error" });
    const members = rows.data
      .map(({ profile, ...membership }) => ({ ...profile, ...membership }))
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
    const me = members.find((m) => m.id === userId);
    if (!me) return setState({ status: "error" });
    setState({ status: "ready", data: { me, team, teams: teams.data, members } });
  }, [router]);

  async function switchTeam(id: string, to = "/") {
    const { error } = await getSupabase().rpc("switch_team", { p_team: id });
    if (error) return setState({ status: "error" });
    router.push(to); // lo que estaba abierto era del equipo anterior
    await load();
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState ocurre tras await
    void load();
  }, [load]);

  const ready = state.status === "ready";
  const teamId = ready ? state.data.team.id : "";
  useEffect(() => {
    if (!teamId) return;
    const supabase = getSupabase();
    const count = async () => {
      const result = await supabase.from("alerts").select("id", { count: "exact", head: true }).eq("status", "new");
      setNewAlerts(result.count ?? 0);
    };
    void count();
    // Realtime: el contador se actualiza sin recargar la página.
    const channel = supabase
      .channel("alerts-count")
      .on("postgres_changes", { event: "*", schema: "public", table: "alerts" }, () => void count())
      .subscribe();
    return () => void supabase.removeChannel(channel);
  }, [teamId]);

  async function signOut() {
    forgetGithub();
    await getSupabase().auth.signOut();
    router.replace("/login");
  }

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const navLinks = links.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className="nav-link">
      <Icon className="shrink-0 text-muted" />
      <span className="flex-1">{label}</span>
      {href === "/alerts" && newAlerts > 0 && <span aria-label={`${newAlerts} nuevas`} className="counter">{newAlerts}</span>}
    </Link>
  ));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-line bg-inset px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Image src="/logo-small.png" alt="" width={34} height={34} />
          <span className="hidden sm:inline">PrideGit</span>
        </Link>
        {ready && (
          <>
            <span aria-hidden className="hidden text-muted sm:inline">/</span>
            <select
              aria-label="Equipo activo"
              value={teamId}
              onChange={(e) => void switchTeam(e.target.value)}
              className="min-w-0 max-w-52 truncate rounded-md bg-inset px-2 py-1.5 text-sm font-semibold hover:bg-foreground/10"
            >
              {state.data.teams.map((t) => <option key={t.id} value={t.id}>{t.name} · {t.kind}</option>)}
            </select>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {ready && (
            <>
              <AskBox />
              <Link href="/projects?new=1" aria-label="Nuevo proyecto" title="Nuevo proyecto" className="icon-button hidden sm:flex"><PlusIcon /></Link>
              <Link href="/alerts" aria-label="Alertas" title="Alertas" className="icon-button relative">
                <BellIcon />
                {newAlerts > 0 && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-solid" />}
              </Link>
            </>
          )}
          <button onClick={signOut} aria-label="Salir" title="Salir" className="icon-button"><SignOutIcon /></button>
          {ready && (
            <Link href={`/people/${state.data.me.id}`} aria-label="Mi perfil" title="Mi perfil">
              <Avatar name={state.data.me.display_name} url={state.data.me.avatar_url} size={32} />
            </Link>
          )}
        </div>
      </header>

      {ready && (
        <nav aria-label="Principal" className="flex gap-1 overflow-x-auto border-b border-line bg-inset px-2 py-2 md:hidden">
          {navLinks}
        </nav>
      )}

      <div className={ready ? "md:grid md:grid-cols-[17rem_minmax(0,1fr)]" : ""}>
        {ready && (
          <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] overflow-y-auto border-r border-line bg-inset p-4 md:block">
            <Link href={`/people/${state.data.me.id}`} className="mb-4 flex items-center gap-3 rounded-md p-1 hover:bg-foreground/5">
              <Avatar name={state.data.me.display_name} url={state.data.me.avatar_url} size={34} />
              <span className="min-w-0 text-sm">
                <span className="block truncate font-semibold">{state.data.me.display_name}</span>
                <span className="block truncate text-xs text-muted">{state.data.me.title ?? "Ver mi perfil"}</span>
              </span>
            </Link>
            <nav aria-label="Principal" className="flex flex-col gap-0.5">{navLinks}</nav>
            <SideProjects key={teamId} pathname={pathname} />
          </aside>
        )}

        <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
          {state.status === "loading" && <Loading />}
          {state.status === "error" && <p>No se pudo cargar tu equipo. Recarga la página.</p>}
          {state.status === "no-team" && (
            <>
              <h1 className="text-2xl font-semibold">Empecemos por tu equipo</h1>
              <p className="mt-1 mb-5 text-sm text-muted">Los proyectos se comparten dentro de un equipo. Si trabajas por tu cuenta, crea uno igual. Después puedes tener más.</p>
              <TeamSetup onDone={load} />
            </>
          )}
          {ready && (
            <SessionContext.Provider key={teamId} value={{ ...state.data, newAlerts, reload: load, switchTeam }}>
              {children}
            </SessionContext.Provider>
          )}
        </main>
      </div>
    </div>
  );
}

// Buscador de la barra superior: lleva la pregunta a la IA. "/" lo enfoca.
function AskBox() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = input.current?.value.trim() ?? "";
    if (question.length < 3) return;
    event.currentTarget.reset();
    router.push(`/ask?q=${encodeURIComponent(question)}`);
  }

  return (
    <form onSubmit={submit} role="search" className="relative hidden lg:block">
      <SearchIcon className="absolute top-2.5 left-3 text-muted" />
      <input
        ref={input}
        minLength={3}
        maxLength={500}
        aria-label="Pregúntale a tu equipo"
        placeholder="Escribe / para preguntar"
        autoComplete="off"
        className="field mt-0 w-72 py-1.5 pl-9 text-sm"
      />
    </form>
  );
}

type SideProject = { id: string; name: string };
const loadProjects = () =>
  must<SideProject[] | null>(
    getSupabase().from("projects").select("id, name").order("created_at", { ascending: false }).limit(8),
  );

// Accesos rápidos a los proyectos del equipo. Se refresca al navegar.
function SideProjects({ pathname }: { pathname: string }) {
  const { data, reload } = useQuery(loadProjects);
  useEffect(() => {
    void reload();
  }, [pathname, reload]);

  return (
    <section className="mt-4 border-t border-line pt-4">
      <div className="mb-2 flex items-center justify-between px-2">
        <h2 className="text-xs font-semibold text-muted">Proyectos</h2>
        <Link href="/projects?new=1" aria-label="Agregar proyecto" className="text-muted hover:text-foreground"><PlusIcon /></Link>
      </div>
      {data?.length === 0 && <p className="px-2 text-xs text-muted">Aún no hay ninguno.</p>}
      <ul>
        {data?.map((p) => (
          <li key={p.id}>
            <Link href={`/projects/${p.id}`} aria-current={pathname === `/projects/${p.id}` ? "page" : undefined} className="nav-link">
              <RepoIcon className="shrink-0 text-muted" />
              <span className="truncate">{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
