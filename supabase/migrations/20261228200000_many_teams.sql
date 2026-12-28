-- Una persona puede estar en varios equipos (trabajo, estudios...).
-- profiles.team_id pasa a ser el equipo ACTIVO: current_team_id() y todas las
-- políticas existentes siguen igual y solo dejan ver un equipo a la vez.

create table team_members (
  team_id uuid not null references teams(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'dev' check (role in ('dev','lead')),
  last_seen_at timestamptz not null default now(), -- para "qué me perdí" de cada equipo
  joined_at timestamptz not null default now(),
  primary key (team_id, profile_id)
);
create index on team_members (profile_id);

insert into team_members (team_id, profile_id, role, last_seen_at)
select team_id, id, role, coalesce(last_seen_at, now()) from profiles where team_id is not null;

-- El rol y la última visita ahora dependen del equipo.
alter table profiles drop column role, drop column last_seen_at;

alter table teams
  add column kind text not null default 'Trabajo' check (char_length(trim(kind)) between 2 and 30);

-- "security definer" evita que la política de team_members se llame a sí misma.
create function is_member(p_team uuid, p_profile uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = p_team and profile_id = p_profile);
$$;
revoke execute on function is_member(uuid, uuid) from public, anon;
grant execute on function is_member(uuid, uuid) to authenticated;

create or replace function is_lead() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from team_members
    where profile_id = auth.uid() and team_id = current_team_id() and role = 'lead'
  );
$$;

-- ============================================================ Crear, unirse, cambiar, salir

drop function create_team(text);
create function create_team(p_name text, p_kind text default 'Trabajo') returns uuid
language plpgsql security definer set search_path = public as $$
declare
  new_team_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into teams (name, kind) values (trim(p_name), trim(p_kind)) returning id into new_team_id;
  insert into team_members (team_id, profile_id, role) values (new_team_id, auth.uid(), 'lead');
  update profiles set team_id = new_team_id where id = auth.uid();
  return new_team_id;
end;
$$;

create or replace function join_team(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  target_team_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select id into target_team_id from teams where join_code = upper(trim(p_code));
  if target_team_id is null then raise exception 'invalid_code'; end if;
  if is_member(target_team_id) then raise exception 'already_in_team'; end if;
  insert into team_members (team_id, profile_id) values (target_team_id, auth.uid());
  update profiles set team_id = target_team_id where id = auth.uid();
  return target_team_id;
end;
$$;

create function switch_team(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_team) then raise exception 'not_a_member'; end if;
  update profiles set team_id = p_team where id = auth.uid();
end;
$$;

-- Sale del equipo activo y pasa a otro de los suyos, si tiene.
create or replace function leave_team() returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from team_members where profile_id = auth.uid() and team_id = current_team_id();
  update profiles set team_id = (
    select team_id from team_members where profile_id = auth.uid() order by joined_at limit 1
  ) where id = auth.uid();
end;
$$;

revoke execute on function create_team(text, text), switch_team(uuid) from public, anon;
grant execute on function create_team(text, text), switch_team(uuid) to authenticated;

-- ============================================================ Permisos

revoke all on team_members from anon, authenticated;
grant all on team_members to service_role;
grant select, update (last_seen_at) on team_members to authenticated;

alter table team_members enable row level security;
create policy "ver mis membresías y las de mi equipo activo" on team_members
  for select to authenticated using (profile_id = auth.uid() or team_id = current_team_id());
create policy "marcar mi última visita" on team_members
  for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Se listan todos mis equipos para poder elegir; su contenido, solo del activo.
drop policy "ver mi equipo" on teams;
create policy "ver mis equipos" on teams
  for select to authenticated using (is_member(id));

-- Un compañero sigue siendo visible aunque ahora tenga otro equipo activo.
drop policy "ver mi perfil y los de mi equipo" on profiles;
create policy "ver mi perfil y los de mi equipo" on profiles
  for select to authenticated
  using (id = auth.uid() or is_member(current_team_id(), id));

drop policy "crear mis trabajos" on work_items;
create policy "crear mis trabajos" on work_items
  for insert to authenticated
  with check (
    team_id = current_team_id() and author_id = auth.uid() and can_use_project(project_id)
    and (assignee_id is null or is_member(team_id, assignee_id))
  );
drop policy "editar trabajos del equipo" on work_items;
create policy "editar trabajos del equipo" on work_items
  for update to authenticated
  using (team_id = current_team_id())
  with check (
    team_id = current_team_id() and can_use_project(project_id)
    and (assignee_id is null or is_member(team_id, assignee_id))
  );
