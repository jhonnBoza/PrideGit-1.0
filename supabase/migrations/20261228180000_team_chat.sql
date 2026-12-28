-- Chat del equipo. El equipo y el autor los pone la base de datos, así el
-- cliente (web o móvil) solo envía el texto.
create table messages (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null default current_team_id() references teams(id) on delete cascade,
  author_id uuid not null default auth.uid() references profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on messages (team_id, created_at desc);

revoke all on messages from anon, authenticated;
grant all on messages to service_role;
grant select, insert (body), delete on messages to authenticated;

alter table messages enable row level security;
create policy "ver mensajes del equipo" on messages
  for select to authenticated using (team_id = current_team_id());
create policy "escribir en mi equipo" on messages
  for insert to authenticated
  with check (team_id = current_team_id() and author_id = auth.uid());
create policy "borrar mis mensajes" on messages
  for delete to authenticated using (team_id = current_team_id() and author_id = auth.uid());

-- Realtime también respeta RLS: cada quien recibe solo lo de su equipo.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table messages;
  end if;
end $$;
