-- Commits importados: quien los importa queda en author_id (lo exige RLS) y la
-- persona que hizo el commit se guarda en external_author.
alter table work_items add column external_author text;

-- El mismo commit no se importa dos veces en un equipo.
create unique index work_items_external_url_key on work_items (team_id, external_url);
