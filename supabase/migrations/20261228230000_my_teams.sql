-- Resumen de todos mis equipos para la pantalla "Mis equipos". RLS solo deja
-- ver el contenido del equipo activo; esta función entrega únicamente conteos,
-- y solo de los equipos a los que pertenece quien llama.
create function my_teams() returns table (
  id uuid, name text, kind text, join_code text, role text,
  members bigint, projects bigint, open_tasks bigint, my_tasks bigint, new_alerts bigint
)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, t.kind, t.join_code, m.role,
    (select count(*) from team_members x where x.team_id = t.id),
    (select count(*) from projects p where p.team_id = t.id),
    (select count(*) from work_items w
      where w.team_id = t.id and w.source <> 'github' and w.status in ('todo', 'active')),
    (select count(*) from work_items w
      where w.team_id = t.id and w.source <> 'github' and w.status in ('todo', 'active')
        and coalesce(w.assignee_id, w.author_id) = auth.uid()),
    (select count(*) from alerts a where a.team_id = t.id and a.status = 'new')
  from team_members m join teams t on t.id = m.team_id
  where m.profile_id = auth.uid()
  order by t.name;
$$;
revoke execute on function my_teams() from public, anon;
grant execute on function my_teams() to authenticated;
