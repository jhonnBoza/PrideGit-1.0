# Decisiones

Formato: opciones, elección, motivo y riesgo.

## 2026-12-24

### D1. Autenticación en el navegador, API con JWT
- **Opciones:** (a) `@supabase/ssr` con cookies y `proxy.ts`; (b) `supabase-js` en el navegador y `Authorization: Bearer` hacia la API.
- **Elección:** (b).
- **Motivo:** es el mismo contrato para web y móvil, y hay menos piezas que explicar.
- **Riesgo:** la sesión vive en `localStorage`, expuesta ante un XSS; las páginas no se renderizan en el servidor.

### D2. La API consulta como el usuario, no con `service_role`
- **Opciones:** (a) `service_role` y verificar el equipo a mano en cada ruta; (b) cliente con el JWT del usuario.
- **Elección:** (b). La app no necesita la `service_role`.
- **Motivo:** RLS protege aunque una ruta olvide un filtro.
- **Riesgo:** un usuario podría escribir directo en la base (dentro de su equipo) sin pasar por la detección, por ejemplo insertar una alerta falsa.

### D3. Permisos más estrictos que "todo el equipo escribe"
- Nadie puede cambiar su `team_id` ni su `role` editando el perfil (permiso solo sobre `display_name` y `last_seen_at`).
- Cada persona edita solo sus propios trabajos; las alertas las puede resolver cualquiera del equipo y solo se cambia `status`.
- **Riesgo:** el líder no puede cerrar trabajos ajenos. Se revisará si la demo lo necesita.

### D4. Equipos con código de invitación
- **Opciones:** invitaciones por correo, o código.
- **Elección:** `teams.join_code` y las funciones SQL `create_team` / `join_team`. Se agregó a lo previsto en el modelo de datos.
- **Riesgo:** quien tenga el código puede unirse; no hay expiración ni rotación.

### D5. Embeddings `gte-small` (384 dimensiones)
- **Opciones:** `gte-small` en Supabase (gratuito) u OpenAI.
- **Elección:** `gte-small`, la opción por defecto del plan. La columna es `vector(384)`.
- **Riesgo:** está entrenado sobre todo en inglés y aquí los textos son en español. **Falta medirlo** con la evaluación antes de darlo por bueno.

### D6. Plantilla de Next.js 16 simplificada
- Se quitaron `cacheComponents` y `partialPrefetching`: toda la app es privada y dinámica.

### D7. Probar la migración con PGlite
- **Motivo:** permite probar esquema y RLS sin Docker ni proyecto en la nube.
- **Riesgo:** imita `auth` con un sustituto mínimo; hay que comprobarlo también en Supabase real.

### D8. `.env.example` dentro de `web/`
- Next.js lee las variables desde su propia carpeta.

## Pendiente
- Proveedor y modelo del LLM juez.
- Umbral de similitud (se calibra con la evaluación; no se asume 0.75).
