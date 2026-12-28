-- "Mi día": mis tareas pendientes de TODOS mis equipos. RLS solo muestra el
-- equipo activo, así que estas funciones saltan esa regla, pero únicamente para
-- tareas propias (asignadas a mí, o mías sin responsable) de equipos donde sigo.
-- La agrupación por fecha vive aquí para que la web y el móvil den lo mismo;
-- p_today lo envía el cliente porque el servidor está en otra zona horaria.
create function my_day(p_today date default current_date) returns table (
  id uuid, title text, status text, due_date date, bucket text,
  team_id uuid, team_name text, team_kind text, project_id uuid, project_name text
)
language sql stable security definer set search_path = public as $$
  select w.id, w.title, w.status, w.due_date,
    case
      when w.due_date is null then 'none'
      when w.due_date < p_today then 'late'
      when w.due_date = p_today then 'today'
      when w.due_date <= p_today + 7 then 'week'
      else 'later'
    end,
    t.id, t.name, t.kind, p.id, p.name
  from work_items w
  join team_members m on m.team_id = w.team_id and m.profile_id = auth.uid()
  join teams t on t.id = w.team_id
  left join projects p on p.id = w.project_id
  where coalesce(w.assignee_id, w.author_id) = auth.uid()
    and w.source <> 'github'
    and w.status in ('todo', 'active')
  order by w.due_date nulls last, w.status, w.created_at desc;
$$;

create function set_my_task_status(p_item uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update work_items w set status = p_status, updated_at = now()
  where w.id = p_item
    and coalesce(w.assignee_id, w.author_id) = auth.uid()
    and is_member(w.team_id);
  if not found then raise exception 'not_found'; end if;
end;
$$;

revoke execute on function my_day(date), set_my_task_status(uuid, text) from public, anon;
grant execute on function my_day(date), set_my_task_status(uuid, text) to authenticated;
