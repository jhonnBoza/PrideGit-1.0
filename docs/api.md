# API

Todas requieren `Authorization: Bearer <JWT de Supabase>`. Errores: `{ "error": "mensaje" }` con 400, 401, 403 (sin equipo), 404 o 500.

| Método y ruta | Cuerpo / parámetros | Respuesta |
|---|---|---|
| `GET /api/work-items` | `?status=&author=&since=` | `{ items: [{ id, title, description, status, created_at, author_id, author: { display_name } }] }` |
| `POST /api/work-items` | `{ title, description? }` | 201 `{ item, alerts, checked }`. `checked: false` = guardado sin revisar |
| `PATCH /api/work-items/:id` | `{ status: "active" \| "done" \| "dropped" }` | `{ id, status }` (solo tus trabajos) |
| `GET /api/alerts` | | `{ alerts: [{ id, similarity, overlap_level, reason, suggestion, status, created_at, item, related }] }` |
| `PATCH /api/alerts/:id` | `{ status: "seen" \| "dismissed" \| "confirmed" }` | `{ id, status }` |
| `GET /api/github/commits` | `?repo=dueño/nombre` y opcional `&sha=`. Header opcional `x-github-token` | `{ repo, commits }` o `{ commit }` con archivos |
| `POST /api/github/import` | `{ repo, sha }` | `{ skipped, alerts, checked }` |

El móvil usa `GET/POST /api/work-items`, `GET /api/alerts`, `PATCH /api/alerts/:id` y el login de Supabase.
