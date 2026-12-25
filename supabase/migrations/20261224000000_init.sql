-- Esquema inicial: tablas, búsqueda por similitud, seguridad (RLS) y equipos.

create extension if not exists vector;

-- ============================================================ Tablas

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 60),
  join_code text not null unique
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  team_id uuid references teams(id),
  role text not null default 'dev' check (role in ('dev','lead')),
  last_seen_at timestamptz default now(),
  created_at timestamptz default now()
);

create table work_items (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text,
  source text not null default 'manual' check (source in ('manual','github','meeting')),
  external_url text,
  status text not null default 'active' check (status in ('active','done','dropped')),
  embedding vector(384), -- gte-small; si cambia el modelo, cambia la dimensión
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index on work_items using hnsw (embedding vector_cosine_ops);
create index on work_items (team_id, created_at desc);

create table alerts (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  item_id uuid not null references work_items(id) on delete cascade,
  related_item_id uuid not null references work_items(id) on delete cascade,
  similarity real not null,
  overlap_level text not null check (overlap_level in ('duplicate','partial','related')),
  reason text not null,
  suggestion text,
  status text not null default 'new' check (status in ('new','seen','dismissed','confirmed')),
  created_at timestamptz default now(),
  unique (item_id, related_item_id)
);
create index on alerts (team_id, created_at desc);

create table meeting_notes (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  author_id uuid references profiles(id),
  title text not null,
  content text not null,
  created_at timestamptz default now()
);

create table decisions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  title text not null,
  rationale text,
  decided_by text,
  source_note_id uuid references meeting_notes(id) on delete set null,
  embedding vector(384),
  created_at timestamptz default now()
);

-- Casos para evaluar la detección de duplicados (no pertenecen a un equipo)
create table eval_cases (
  id uuid primary key default gen_random_uuid(),
  text_a text not null,
  text_b text not null,
  expected_label text not null check (expected_label in ('duplicate','partial','related','unrelated')),
  notes text
);

-- ============================================================ Funciones

-- Equipo del usuario autenticado. Es "security definer" para que las políticas
-- de profiles puedan usarla sin caer en recursión.
create function current_team_id() returns uuid
language sql stable security definer set search_path = public as $$
  select team_id from profiles where id = auth.uid();
$$;

-- Búsqueda por similitud coseno, limitada al equipo.
-- Corre con los permisos de quien llama, así que RLS también aplica.
create function match_work_items(
  query_embedding vector(384),
  p_team_id uuid,
  p_exclude_id uuid,
  p_days int default 30,
  match_count int default 5
) returns table (id uuid, title text, description text, author_id uuid, similarity float)
language sql stable as $$
  select w.id, w.title, w.description, w.author_id,
         1 - (w.embedding <=> query_embedding) as similarity
  from work_items w
  where w.team_id = p_team_id
    and w.id <> p_exclude_id
    and w.status = 'active'
    and w.created_at > now() - make_interval(days => p_days)
    and w.embedding is not null
  order by w.embedding <=> query_embedding
  limit match_count;
$$;

-- Al registrarse un usuario se crea su perfil (todavía sin equipo).
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
             split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Crear un equipo (quien lo crea queda como líder).
create function create_team(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  new_team_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  insert into teams (name) values (trim(p_name)) returning id into new_team_id;

  update profiles set team_id = new_team_id, role = 'lead'
  where id = auth.uid() and team_id is null;

  if not found then
    raise exception 'already_in_team'; -- revierte también el insert del equipo
  end if;

  return new_team_id;
end;
$$;

-- Unirse a un equipo existente con su código de invitación.
create function join_team(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  target_team_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select id into target_team_id from teams where join_code = upper(trim(p_code));
  if target_team_id is null then
    raise exception 'invalid_code';
  end if;

  update profiles set team_id = target_team_id
  where id = auth.uid() and team_id is null;

  if not found then
    raise exception 'already_in_team';
  end if;

  return target_team_id;
end;
$$;

-- ============================================================ Permisos
-- Primero se quita todo y luego se concede solo lo necesario.

revoke all on teams, profiles, work_items, alerts, meeting_notes, decisions, eval_cases
  from anon, authenticated;

grant select on teams, profiles to authenticated;
-- El usuario NO puede cambiar su team_id ni su role directamente.
grant update (display_name, last_seen_at) on profiles to authenticated;
grant select, insert, update on work_items to authenticated;
grant select, insert on alerts to authenticated;
grant update (status) on alerts to authenticated;
grant select, insert on meeting_notes, decisions to authenticated;

grant all on teams, profiles, work_items, alerts, meeting_notes, decisions, eval_cases
  to service_role;

revoke execute on function create_team(text), join_team(text), current_team_id() from public, anon;
grant execute on function create_team(text), join_team(text), current_team_id() to authenticated;

-- ============================================================ Row Level Security

alter table teams enable row level security;
alter table profiles enable row level security;
alter table work_items enable row level security;
alter table alerts enable row level security;
alter table meeting_notes enable row level security;
alter table decisions enable row level security;
alter table eval_cases enable row level security; -- sin políticas: solo service_role

create policy "ver mi equipo" on teams
  for select to authenticated using (id = current_team_id());

create policy "ver mi perfil y los de mi equipo" on profiles
  for select to authenticated
  using (id = auth.uid() or team_id = current_team_id());

create policy "editar mi perfil" on profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "ver trabajos del equipo" on work_items
  for select to authenticated using (team_id = current_team_id());

create policy "crear mis trabajos" on work_items
  for insert to authenticated
  with check (team_id = current_team_id() and author_id = auth.uid());

create policy "editar mis trabajos" on work_items
  for update to authenticated
  using (team_id = current_team_id() and author_id = auth.uid())
  with check (team_id = current_team_id() and author_id = auth.uid());

create policy "ver alertas del equipo" on alerts
  for select to authenticated using (team_id = current_team_id());

-- Los dos trabajos de la alerta deben ser del mismo equipo.
create policy "crear alertas del equipo" on alerts
  for insert to authenticated
  with check (
    team_id = current_team_id()
    and exists (select 1 from work_items w where w.id = item_id and w.team_id = alerts.team_id)
    and exists (select 1 from work_items w where w.id = related_item_id and w.team_id = alerts.team_id)
  );

create policy "cambiar estado de alertas" on alerts
  for update to authenticated
  using (team_id = current_team_id()) with check (team_id = current_team_id());

create policy "ver notas del equipo" on meeting_notes
  for select to authenticated using (team_id = current_team_id());

create policy "crear notas del equipo" on meeting_notes
  for insert to authenticated
  with check (team_id = current_team_id() and author_id = auth.uid());

create policy "ver decisiones del equipo" on decisions
  for select to authenticated using (team_id = current_team_id());

create policy "crear decisiones del equipo" on decisions
  for insert to authenticated with check (team_id = current_team_id());

-- ============================================================ Realtime

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table work_items, alerts;
  end if;
end;
$$;
