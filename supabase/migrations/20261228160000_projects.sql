-- Proyectos como centro de la app: tareas, historial de GitHub, decisiones,
-- notas, comentarios y perfil completo.

-- ============================================================ Perfil

alter table profiles
  add column title text check (char_length(title) <= 80),
  add column bio text check (char_length(bio) <= 500),
  add column skills text[] not null default '{}',
  add column github_username text,
  add column avatar_url text;

grant update (display_name, title, bio, skills, github_username, avatar_url, last_seen_at)
  on profiles to authenticated;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name, github_username, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''), -- formulario propio
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),    -- GitHub
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(trim(new.raw_user_meta_data->>'user_name'), ''),    -- GitHub sin nombre
      split_part(new.email, '@', 1),
      'Sin nombre'
    ),
    new.raw_user_meta_data->>'user_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

update profiles p
set github_username = u.raw_user_meta_data->>'user_name',
    avatar_url = u.raw_user_meta_data->>'avatar_url'
from auth.users u where u.id = p.id;

create function leave_team() returns void
language sql security definer set search_path = public as $$
  update profiles set team_id = null, role = 'dev' where id = auth.uid();
$$;
revoke execute on function leave_team() from public, anon;
grant execute on function leave_team() to authenticated;

-- ============================================================ Proyectos

create table projects (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  created_by uuid references profiles(id) on delete set null,
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text check (char_length(description) <= 500),
  category text not null default 'Trabajo' check (char_length(trim(category)) between 2 and 30),
  repo text check (repo ~ '^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$'), -- dueño/nombre en GitHub
  readme text,
  languages text[] not null default '{}',
  synced_at timestamptz,
  summary jsonb,
  summary_at timestamptz,
  created_at timestamptz not null default now()
);
create index on projects (team_id, created_at desc);

-- ============================================================ Tareas

alter table work_items
  add column project_id uuid references projects(id) on delete cascade,
  add column assignee_id uuid references profiles(id) on delete set null,
  add column due_date date,
  drop constraint work_items_status_check,
  add constraint work_items_status_check check (status in ('todo','active','done','dropped'));
create index on work_items (project_id);

create table task_comments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  item_id uuid not null references work_items(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on task_comments (item_id, created_at);

-- ============================================================ Historial de GitHub

create table activity (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  kind text not null check (kind in ('commit','pull','issue')),
  external_id text not null,
  title text not null,
  body text,
  author text not null, -- usuario de GitHub, puede no tener cuenta en la app
  url text not null,
  state text,           -- open / closed / merged (los commits no tienen)
  happened_at timestamptz not null,
  embedding vector(384),
  unique (project_id, kind, external_id)
);
create index on activity (project_id, happened_at desc);
create index on activity using hnsw (embedding vector_cosine_ops);

-- ============================================================ Memoria

alter table decisions
  add column project_id uuid references projects(id) on delete cascade,
  add column author_id uuid references profiles(id) on delete set null;
alter table meeting_notes
  add column project_id uuid references projects(id) on delete cascade,
  add column extracted jsonb,
  add column embedding vector(384);

-- ============================================================ Alertas
-- Una tarea puede chocar con otra tarea o con algo del historial de GitHub.

alter table alerts
  alter column related_item_id drop not null,
  add column related_activity_id uuid references activity(id) on delete cascade,
  add constraint alerts_one_related check (num_nonnulls(related_item_id, related_activity_id) = 1),
  add constraint alerts_item_activity_key unique (item_id, related_activity_id);

-- ============================================================ Búsqueda
-- Los vectores anteriores eran de otro modelo y no son comparables: se
-- recalculan solos la próxima vez que se busque.
update work_items set embedding = null;

drop function match_work_items(vector, uuid, uuid, int, int);

-- Toda la memoria del equipo en una sola lista. Corre con los permisos de quien
-- llama, así que RLS limita cada tabla a su equipo.
create function search_memory(
  query_embedding vector(384),
  p_project_id uuid default null,
  match_count int default 8
) returns table (
  kind text, id uuid, project_id uuid, title text, body text, author text,
  author_id uuid, url text, state text, happened_at timestamptz, similarity float
)
language sql stable as $$
  select m.*, 1 - (e.embedding <=> query_embedding) as similarity
  from (
    select 'task' as kind, w.id, w.project_id, w.title, w.description as body,
           coalesce(a.display_name, p.display_name) as author,
           coalesce(w.assignee_id, w.author_id) as author_id,
           null::text as url, w.status as state, w.created_at as happened_at
    from work_items w
    left join profiles p on p.id = w.author_id
    left join profiles a on a.id = w.assignee_id
    where w.source <> 'github'
    union all
    select c.kind, c.id, c.project_id, c.title, c.body, c.author,
           null::uuid, c.url, c.state, c.happened_at
    from activity c
    union all
    select 'decision', d.id, d.project_id, d.title, d.rationale, d.decided_by,
           d.author_id, null, null, d.created_at
    from decisions d
    union all
    select 'note', n.id, n.project_id, n.title, n.content, p.display_name,
           n.author_id, null, null, n.created_at
    from meeting_notes n left join profiles p on p.id = n.author_id
  ) m
  join (
    select w.id, w.embedding from work_items w
    union all select c.id, c.embedding from activity c
    union all select d.id, d.embedding from decisions d
    union all select n.id, n.embedding from meeting_notes n
  ) e on e.id = m.id
  where e.embedding is not null
    and (p_project_id is null or m.project_id = p_project_id)
  order by e.embedding <=> query_embedding
  limit match_count;
$$;

-- ============================================================ Permisos

create function is_lead() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'lead' from profiles where id = auth.uid()), false);
$$;
revoke execute on function is_lead() from public, anon;
grant execute on function is_lead() to authenticated;

-- El proyecto indicado (si hay) debe ser visible, es decir, del mismo equipo.
create function can_use_project(p_id uuid) returns boolean
language sql stable as $$
  select p_id is null or exists (select 1 from projects where id = p_id);
$$;

revoke all on projects, task_comments, activity from anon, authenticated;
grant all on projects, task_comments, activity to service_role;

grant select, insert, delete on projects to authenticated;
grant update (name, description, category, repo, readme, languages, synced_at, summary, summary_at) on projects to authenticated;
grant select, insert, delete on task_comments to authenticated;
grant select, insert, update, delete on activity to authenticated;
grant delete on work_items, meeting_notes, decisions to authenticated;
grant update (embedding, extracted) on meeting_notes to authenticated;
grant update (embedding) on decisions to authenticated;

-- El tablero es del equipo: cualquiera puede mover o asignar una tarea, pero
-- no cambiar quién la creó ni de qué equipo es.
revoke update on work_items from authenticated;
grant update (title, description, status, project_id, assignee_id, due_date, embedding, updated_at)
  on work_items to authenticated;

alter table projects enable row level security;
alter table task_comments enable row level security;
alter table activity enable row level security;

create policy "ver proyectos del equipo" on projects
  for select to authenticated using (team_id = current_team_id());
create policy "crear proyectos" on projects
  for insert to authenticated
  with check (team_id = current_team_id() and created_by = auth.uid());
create policy "editar proyectos del equipo" on projects
  for update to authenticated
  using (team_id = current_team_id()) with check (team_id = current_team_id());
create policy "borrar proyectos propios o siendo líder" on projects
  for delete to authenticated
  using (team_id = current_team_id() and (created_by = auth.uid() or is_lead()));

create policy "ver historial del equipo" on activity
  for select to authenticated using (team_id = current_team_id());
create policy "escribir historial del equipo" on activity
  for insert to authenticated
  with check (team_id = current_team_id() and can_use_project(project_id));
create policy "actualizar historial del equipo" on activity
  for update to authenticated
  using (team_id = current_team_id())
  with check (team_id = current_team_id() and can_use_project(project_id));
create policy "borrar historial del equipo" on activity
  for delete to authenticated using (team_id = current_team_id());

create policy "ver comentarios del equipo" on task_comments
  for select to authenticated using (team_id = current_team_id());
create policy "comentar tareas del equipo" on task_comments
  for insert to authenticated
  with check (
    team_id = current_team_id() and author_id = auth.uid()
    and exists (select 1 from work_items w where w.id = item_id)
  );
create policy "borrar mis comentarios" on task_comments
  for delete to authenticated using (author_id = auth.uid());

drop policy "crear mis trabajos" on work_items;
create policy "crear mis trabajos" on work_items
  for insert to authenticated
  with check (
    team_id = current_team_id() and author_id = auth.uid() and can_use_project(project_id)
    and (assignee_id is null or exists (
      select 1 from profiles p where p.id = assignee_id and p.team_id = current_team_id()))
  );

drop policy "editar mis trabajos" on work_items;
create policy "editar trabajos del equipo" on work_items
  for update to authenticated
  using (team_id = current_team_id())
  with check (
    team_id = current_team_id() and can_use_project(project_id)
    and (assignee_id is null or exists (
      select 1 from profiles p where p.id = assignee_id and p.team_id = current_team_id()))
  );
create policy "borrar mis trabajos o siendo líder" on work_items
  for delete to authenticated
  using (team_id = current_team_id() and (author_id = auth.uid() or is_lead()));

drop policy "crear notas del equipo" on meeting_notes;
create policy "crear notas del equipo" on meeting_notes
  for insert to authenticated
  with check (team_id = current_team_id() and author_id = auth.uid() and can_use_project(project_id));
create policy "actualizar notas del equipo" on meeting_notes
  for update to authenticated
  using (team_id = current_team_id()) with check (team_id = current_team_id());
create policy "borrar mis notas o siendo líder" on meeting_notes
  for delete to authenticated
  using (team_id = current_team_id() and (author_id = auth.uid() or is_lead()));

drop policy "crear decisiones del equipo" on decisions;
create policy "crear decisiones del equipo" on decisions
  for insert to authenticated
  with check (team_id = current_team_id() and author_id = auth.uid() and can_use_project(project_id));
create policy "actualizar decisiones del equipo" on decisions
  for update to authenticated
  using (team_id = current_team_id()) with check (team_id = current_team_id());
create policy "borrar mis decisiones o siendo líder" on decisions
  for delete to authenticated
  using (team_id = current_team_id() and (author_id = auth.uid() or is_lead()));

drop policy "crear alertas del equipo" on alerts;
create policy "crear alertas del equipo" on alerts
  for insert to authenticated
  with check (
    team_id = current_team_id()
    and exists (select 1 from work_items w where w.id = item_id)
    and (related_item_id is null or exists (select 1 from work_items w where w.id = related_item_id))
    and (related_activity_id is null or exists (select 1 from activity c where c.id = related_activity_id))
  );
