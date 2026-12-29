# API

Todas requieren `Authorization: Bearer <JWT de Supabase>`. Errores: `{ "error": "mensaje" }` con 400, 401, 403 (sin equipo), 404, 429 (límite de Gemini o GitHub), 500 o 502.

| Método y ruta | Cuerpo / parámetros | Respuesta |
|---|---|---|
| `GET /api/work-items` | `?status=&author=&since=` | `{ items: [{ id, title, description, status, due_date, project_id, author, assignee, ... }] }` |
| `POST /api/work-items` | `{ title, description?, project_id?, assignee_id?, due_date?, status? }` | 201 `{ item, alerts, checked }`. `checked: false` = guardado sin revisar |
| `PATCH /api/work-items/:id` | `{ status: "todo" \| "active" \| "done" \| "dropped" }` | `{ id, status }` |
| `GET /api/alerts` | | `{ alerts: [{ id, similarity, overlap_level, reason, suggestion, status, created_at, item, related }] }` |
| `PATCH /api/alerts/:id` | `{ status: "seen" \| "dismissed" \| "confirmed" }` | `{ id, status }` |
| `POST /api/chat` | `{ question, project_id?, history? }` | `{ answer, sources: [{ id, kind, title, url, project_id, author, happened_at }] }` |
| `GET /api/digest` | `?days=1..90`; sin eso, desde `last_seen_at` | `{ since, count, digest }`. `digest: null` = sin novedades |
| `POST /api/meeting-notes` | `{ title, content, project_id? }` | 201 `{ id, extracted }`. `extracted: null` = guardada sin extraer |
| `POST /api/projects/:id/summary` | | `{ summary, summary_at }` |
| `POST /api/projects/:id/sync` | Header opcional `x-github-token` | `{ count }` |
| `GET /api/github/repos` | Header `x-github-token` | `{ repos: [{ name, description, private, pushed_at }] }` |
| `POST /api/demo` | | 201 `{ id }`: crea el proyecto ficticio |

En una alerta, `related` tiene la misma forma si es una tarea o algo de GitHub; en ese caso trae además `kind`, `external_url` y `external_author`.

**El móvil usa:** `GET/POST/PATCH /api/work-items`, `GET /api/alerts`, `PATCH /api/alerts/:id`, `POST /api/chat` y el login de Supabase.

## Directo a Supabase

Lo que no necesita IA ni GitHub no pasa por la API (D26). Web y móvil lo consultan con la sesión del usuario y RLS limita lo que ve:

| Función o tabla | Para qué |
|---|---|
| `messages` | Chat del equipo; llega en vivo por Realtime |
| `my_teams()` | Resumen de todos mis equipos |
| `switch_team(p_team)` | Cambia el equipo activo |
| `my_day()` | Mis tareas en todos los equipos |
| `set_my_task_status(p_item, p_status)` | Cambia el estado de una tarea mía de cualquier equipo |
| `create_team`, `join_team`, `leave_team` | Crear, unirse con código y salir |
