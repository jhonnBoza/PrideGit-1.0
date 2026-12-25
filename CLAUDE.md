# CLAUDE.md - Reto Full-Stack FDE (FractalUp)

> Este archivo es el contexto maestro del proyecto. Léelo completo antes de escribir código. Si algo contradice una instrucción puntual de Jhon en el chat, manda Jhon.

---

## 0. Quién, qué y cuándo

- **Persona:** Jhon Boza Nuñez, egresado de Diseño y Desarrollo de Software (TECSUP, Perú). Perfil full stack: Node.js/NestJS, React/Next.js, Python/Django, Flutter (BLoC, Hive), Kotlin, PostgreSQL/Supabase.
- **Reto:** "Reto Técnico Full-Stack - Forward Deployed Engineer (FDE)", categoría Productividad, de FractalUp. Duración indicada: **96 horas** (el documento menciona también "48 horas" en una parte: es una inconsistencia; Jhon pidió confirmar la fecha por escrito).
- **Recibido:** jueves 24 de diciembre de 2026 (noche). **Fecha límite estimada:** lunes 28 de diciembre de 2026 a la misma hora. Confirmar hora exacta. Planificar para entregar con margen (domingo noche / lunes temprano).
- **Entrega:** correo a `talento.fractalup@gmail.com`, asunto: `Nombre completo | Programador FullStack`. El video debe tener permisos de visualización.
- **Zona horaria de Jhon:** America/Lima (UTC-05:00).

### Qué evalúa el reto (esto guía todas las decisiones)
"Descubrir cómo piensas, cómo investigas, cómo tomas decisiones y cómo conviertes oportunidades en resultados." Buscan un perfil integral: comprender un problema, diseñar, desarrollar con IA, validar y **defender decisiones**. NO esperan una plataforma empresarial completa.

**Consecuencia:** un alcance pequeño, funcionando de punta a punta, medido y bien explicado, vale más que muchas funciones a medias.

### Entregables obligatorios
1. **Prototipo funcional** (enlace público o instrucciones de ejecución).
2. **Evidencias:** benchmark, diagramas, diseños y documentación generada durante el proceso.
3. **Video de máximo 20 minutos:** rostro visible todo el tiempo y bien iluminado + pantalla compartida mostrando y explicando configuración y desarrollo. Opcional: tomas de apoyo que demuestren autoría propia.

El video debe explicar: problema y usuario, benchmark y oportunidades, solución y decisiones de UI/UX y lógica de negocio, funcionamiento del prototipo, tecnologías/arquitectura/IA, etapas del SDLC en las que participó y resultados, decisiones importantes, dificultades y mejoras posibles.

---

## 1. Reglas de trabajo para Claude Code (LEER PRIMERO)

1. **Jhon debe poder defender cada línea importante en video.** Explica brevemente (2 a 4 líneas) qué hiciste y por qué en cada paso relevante. Evita magia: prefiere código simple y legible sobre soluciones ingeniosas.
2. **Lleva dos bitácoras en la raíz del repo** y actualízalas mientras trabajas:
   - `DECISIONS.md`: cada decisión técnica o de producto importante (fecha, opciones, elección, motivo, riesgo).
   - `AI_LOG.md`: cómo se usó la IA en el desarrollo (qué se pidió, qué salió, qué se corrigió a mano). Es evidencia para el video y debe ser honesta; no inventes nada.
3. **Alcance primero:** respeta las prioridades de la sección 9 (P0/P1/P2). No empieces P1 si P0 no funciona de punta a punta.
4. **Commits pequeños y frecuentes**, mensajes claros en español o inglés, siguiendo Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
5. **Seguridad básica:** nunca subas claves. Todo secreto va en variables de entorno (`.env.local`, ignorado por Git). Incluye `.env.example` sin valores reales. Usa solo **datos de ejemplo ficticios**; no datos reales de clientes ni de empresas donde Jhon trabajó.
6. **Prueba lo que construyes:** pruebas mínimas del flujo crítico (detección de duplicados) y una evaluación medible (sección 8).
7. **Pregunta antes de cambios grandes** (cambiar stack, agregar servicios de pago, reestructurar). Si hay una elección razonable, propónla y continúa.
8. **No inventes métricas, resultados ni capacidades.** Si algo no se probó, se dice que no se probó.
9. **Avisa costos:** las llamadas a APIs de IA cuestan. Usa modelos baratos para tareas simples, cachea resultados y limita tokens.
10. **Idioma:** UI y documentación en español (Perú). Código, nombres de variables y commits pueden ir en inglés.
11. **Accesibilidad y claridad:** el reto pide una propuesta "intuitiva y sencilla de utilizar". Menos pantallas, textos claros, estados vacíos y de carga cuidados.

---

## 2. El problema y el usuario

### Contexto
Equipos de desarrollo que trabajan remotos sufren: **mala coordinación, comunicación dispersa, pérdida de contexto, duplicidad de esfuerzos y baja productividad.**

### Usuario principal
Desarrolladores de un equipo pequeño (3 a 10 personas) que trabaja remoto, y su **líder técnico**, que quiere visibilidad sin micromanagement.

### Dolores concretos (historias)
- Ana empieza a arreglar el login; dos días después Luis hace lo mismo sin saberlo (**trabajo duplicado**).
- Carlos vuelve de vacaciones y no sabe qué se decidió mientras no estuvo (**pérdida de contexto**).
- Nadie recuerda por qué se eligió Redis hace un mes; la respuesta está perdida en un hilo de chat (**memoria del equipo**).

### Propuesta de valor (una línea)
**Una app que lee lo que el equipo está haciendo, detecta cuando dos personas hacen algo parecido, y mantiene la memoria del equipo para que nadie pierda contexto.** Imagina un "Slack + Jira que lee, relaciona y avisa solo".

### Nombre de trabajo
`Contexto` (provisional; Jhon puede cambiarlo).

---

## 3. Alcance de producto

### P0 (imprescindible, debe funcionar de punta a punta)
1. **Autenticación y equipos:** registro/login, un usuario pertenece a un equipo.
2. **Tablero "Hoy":** cada persona registra en qué trabaja (texto corto + etiquetas opcionales). Se ve quién hace qué.
3. **Detección de duplicidad con IA:** al crear un `work_item`, se calcula su embedding, se buscan similares en el equipo (últimos N días) y un LLM confirma y **explica** si es duplicado/solapamiento. Se genera una alerta.
4. **Panel de alertas:** lista de alertas con estado (nueva, vista, descartada, confirmada), explicación y enlaces a los elementos involucrados.
5. **Datos de ejemplo (seed)** para demostrar el flujo sin depender de integraciones.

### P1 (si P0 está sólido)
6. **Resumen de contexto ("Qué me perdí"):** resumen generado por IA de lo que cambió desde la última visita del usuario.
7. **Chat "Pregúntale al equipo"** con RAG: responde con **citas** a work_items, decisiones o notas de reunión.
8. **Notas de reunión → decisiones y pendientes:** pegar texto/transcripción y extraer decisiones, responsables y tareas.
9. **App móvil Flutter (cliente ligero):** login, alertas y chat. Sin lógica propia (ver sección 7).

### P2 (solo si sobra tiempo)
10. **Webhook de GitHub** (PRs/issues como work_items automáticos).
11. **Vista del líder:** métricas simples (duplicados evitados, alertas por semana).
12. **Caché offline con Drift** en el móvil.
13. **Grafo de decisiones.**

### Fuera de alcance (decirlo explícitamente en el video)
Facturación, roles complejos, multi-organización, integración con Slack/Jira, notificaciones push reales, moderación avanzada.

---

## 4. Benchmark (evidencia obligatoria)

Crear `docs/benchmark.md` con una tabla comparativa corta y conclusiones. Jhon debe investigar y validar los datos (no copiar a ciegas). Estructura:

| Herramienta | Qué resuelve bien | Qué le falta frente al problema | Oportunidad |
|---|---|---|---|
| Slack | Comunicación en tiempo real | El contexto se pierde en hilos; no detecta trabajo duplicado | Memoria y avisos automáticos |
| Linear / Jira | Gestión de tareas | Depende de que alguien cree/relacione tickets; no detecta solapamientos semánticos | Similitud semántica entre tareas |
| Notion | Documentación | Estática; hay que buscar a mano | Q&A con citas sobre lo que ya existe |
| GitHub (PRs/Issues) | Código y revisiones | No conecta intención entre PRs distintos | Detectar PRs/issues solapados |
| Herramientas de standup (p. ej. daily bots) | Reporte diario | Solo recopilan, no relacionan ni avisan | Relacionar y alertar |

Concluir con: **hueco identificado** (relacionar semánticamente lo que hace cada persona y recordarlo) y **por qué la IA aporta valor real** aquí (comparar significado, no solo palabras).

> Nota: verificar cada herramienta con su sitio oficial antes de afirmar capacidades. Evitar afirmaciones que no se puedan comprobar.

---

## 5. Arquitectura y stack

### Decisión principal
**Un solo backend** (Next.js API routes + Supabase) consumido por **dos clientes**: web (Next.js, el producto) y móvil (Flutter, cliente ligero). La lógica de negocio y de IA vive solo en el backend.

### Stack
- **Web + API:** Next.js (App Router) + TypeScript + Tailwind. Despliegue en Vercel.
- **Base de datos / Auth / Realtime:** Supabase (PostgreSQL + Auth + Realtime + **pgvector**).
- **Embeddings:** modelo configurable por variable de entorno. Opción por defecto: `gte-small` (384 dimensiones, gratuito) mediante Supabase; alternativa: embeddings de OpenAI. **La dimensión de la columna `vector` debe coincidir con el modelo elegido.** Decidir una vez y registrarlo en `DECISIONS.md`.
- **LLM (razonamiento, resúmenes, chat):** vía API del proveedor elegido por Jhon (por ejemplo Claude). Nombre del modelo en variable de entorno (`LLM_MODEL`). Salidas estructuradas en JSON validadas con Zod.
- **Móvil:** Flutter + Dart. Estado con **Riverpod** (Jhon viene de BLoC; si el avance se atrasa, se puede usar BLoC y registrarlo en `DECISIONS.md`). Cliente HTTP (`dio` o `http`) y `supabase_flutter` solo para autenticación.
- **Validación:** Zod (TypeScript).
- **Pruebas:** Vitest (o Jest) para lógica de duplicados y utilidades; script de evaluación aparte.
- **Git:** repositorio monorepo o dos carpetas (`web/`, `mobile/`).

### Diagrama de flujo (detección de duplicados)

```
Usuario escribe "arreglar login"
        |
   POST /api/work-items  (Next.js, valida JWT de Supabase)
        |
  1) Guarda work_item
  2) Genera embedding del texto
  3) match_work_items(): top-K similares del mismo equipo (últimos N días)
  4) Si similitud >= UMBRAL_CANDIDATO -> LLM juez (JSON):
        { is_duplicate, overlap_level, reason, suggestion }
  5) Si is_duplicate -> crea alerta
        |
  Realtime (Supabase) -> panel de alertas web (y móvil al abrir)
```

### Decisiones de diseño a justificar en el video
- Por qué embeddings + LLM juez (barato y rápido para candidatos; el LLM reduce falsos positivos y explica).
- Por qué un solo backend (evita duplicar lógica, contratos estables para dos clientes).
- Por qué pgvector dentro de Postgres (menos piezas, mismo lugar que los datos, RLS por equipo).
- Por qué el móvil es ligero (alcance realista; caso de uso: recibir alerta y preguntar rápido).

---

## 6. Modelo de datos (Supabase / PostgreSQL)

Crear migración en `supabase/migrations/`. Ajustar `vector(384)` si se cambia el modelo de embeddings.

```sql
create extension if not exists vector;

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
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
  embedding vector(384),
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
  created_at timestamptz default now()
);

create table decisions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  title text not null,
  rationale text,
  decided_by text,
  source_note_id uuid,
  embedding vector(384),
  created_at timestamptz default now()
);

create table meeting_notes (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  author_id uuid references profiles(id),
  title text not null,
  content text not null,
  created_at timestamptz default now()
);

-- Casos para evaluar la detección (ver sección 8)
create table eval_cases (
  id uuid primary key default gen_random_uuid(),
  text_a text not null,
  text_b text not null,
  expected_label text not null check (expected_label in ('duplicate','partial','related','unrelated')),
  notes text
);

-- Búsqueda por similitud, limitada al equipo
create or replace function match_work_items(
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
```

### Seguridad (RLS)
Activar Row Level Security en todas las tablas. Regla base: un usuario solo ve y escribe filas de **su** `team_id` (consultando su fila en `profiles`). Las rutas de API del servidor que usan la `service_role` deben verificar manualmente la pertenencia al equipo. **La `service_role` key jamás llega al cliente ni al móvil.**

---

## 7. API (Next.js route handlers)

Todas requieren `Authorization: Bearer <JWT de Supabase>`. Validar con Zod. Respuestas JSON con códigos HTTP correctos (400, 401, 403, 404, 500).

| Método y ruta | Qué hace | Prioridad |
|---|---|---|
| `POST /api/work-items` | Crea work_item, genera embedding, busca similares, evalúa duplicado, crea alerta si aplica | P0 |
| `GET /api/work-items` | Lista work_items del equipo (filtros: autor, estado, fecha) | P0 |
| `PATCH /api/work-items/:id` | Cambia estado (active/done/dropped) | P0 |
| `GET /api/alerts` | Lista alertas del equipo | P0 |
| `PATCH /api/alerts/:id` | Cambia estado (seen/dismissed/confirmed) | P0 |
| `GET /api/digest` | Resumen de contexto desde `last_seen_at` | P1 |
| `POST /api/chat` | Pregunta al equipo (RAG con citas) | P1 |
| `POST /api/meeting-notes` | Guarda nota y extrae decisiones/pendientes | P1 |
| `POST /api/webhooks/github` | Convierte PR/issue en work_item (verificar firma HMAC) | P2 |
| `POST /api/seed` (solo desarrollo) | Carga datos de ejemplo | P0 |

### Contrato del móvil
El móvil **solo** consume `GET /api/alerts`, `PATCH /api/alerts/:id`, `POST /api/chat` y el login de Supabase. Mantener estos contratos estables y documentados (`docs/api.md`). Cualquier cambio que los rompa debe registrarse en `DECISIONS.md`.

---

## 8. Lógica de IA

### 8.1 Juez de duplicados
- Entrada: dos work_items (título + descripción).
- Se invoca solo si `similarity >= UMBRAL_CANDIDATO` (valor inicial sugerido: 0.75; **calibrar con la evaluación**, no asumirlo).
- Salida JSON estricta (validar con Zod; reintentar una vez si el JSON es inválido):

```json
{
  "overlap_level": "duplicate | partial | related | unrelated",
  "reason": "explicación breve en español, máx. 2 oraciones",
  "suggestion": "acción concreta, p. ej. 'Coordinar con Ana antes de continuar'"
}
```

- Solo se crea alerta si `overlap_level` es `duplicate` o `partial` (configurable).
- El prompt debe indicar que se juzga la **intención del trabajo**, no solo palabras coincidentes, y que ante duda se prefiere `related` para evitar falsos positivos.

### 8.2 Resumen de contexto (P1)
- Reúne work_items, alertas y decisiones desde `profiles.last_seen_at`.
- Prompt: resumir por temas, destacar decisiones y lo que le toca al usuario; no inventar nada que no esté en los datos.
- Actualizar `last_seen_at` al cerrar el resumen.

### 8.3 Chat con RAG (P1)
- Embedding de la pregunta → búsqueda en work_items, decisions y notas.
- Respuesta con **citas** (ids y títulos). Si no hay evidencia suficiente, responder "No encontré información sobre eso" en vez de inventar.

### 8.4 Extracción desde notas de reunión (P1)
- Salida JSON: lista de `decisions` (título, razón, quién), `action_items` (tarea, responsable) y `open_questions`.

### 8.5 Evaluación medible (clave para destacar)
Crear `eval/` con ~30 a 40 pares etiquetados en `eval_cases` (duplicate / partial / related / unrelated), escritos por Jhon con ejemplos de equipos de software realistas.

Script `eval/run.ts` que:
1. Calcula similitud y ejecuta el juez para cada par.
2. Reporta **precisión, recall y matriz de confusión** para las clases que generan alerta.
3. Compara 2 o 3 umbrales y justifica el elegido en `DECISIONS.md`.
4. Genera `docs/eval-results.md` (se muestra en el video).

> Presentar los resultados tal como salgan, incluyendo errores. Es mejor mostrar límites reales que cifras infladas.

---

## 9. Interfaz (UI/UX)

### Principios
Simple, rápida, con poco texto. El usuario debe entender en 10 segundos qué hacer. Mostrar siempre **por qué** la IA avisó (explicación visible).

### Web (Next.js)
1. **Login / registro.**
2. **Hoy (home):** campo "¿En qué trabajas hoy?" + lista del equipo con avatar, texto, estado. Al enviar, se muestra el resultado de la comprobación ("Sin duplicados" o la alerta creada).
3. **Alertas:** tarjetas con nivel (duplicado/parcial), los dos elementos comparados, explicación, sugerencia y botones (Descartar / Confirmar / Ya lo hablé).
4. **Resumen (P1):** "Qué me perdí" con secciones cortas.
5. **Preguntar (P1):** chat con citas clicables.
6. **Notas de reunión (P1):** pegar texto y ver decisiones extraídas.
7. Estados vacío, carga y error cuidados en todas las pantallas. Diseño responsive.

### Móvil (Flutter, cliente ligero, P1)
Solo 3 pantallas: **Login, Alertas, Chat.** Sin lógica de negocio propia: todo por la API. Presupuesto de tiempo: 5 a 6 horas máximo; si se atrasa, se recorta a solo Chat.

---

## 10. Estructura de repo sugerida

```
/
├─ CLAUDE.md
├─ DECISIONS.md
├─ AI_LOG.md
├─ README.md                 # instrucciones de ejecución + enlace al prototipo
├─ .env.example
├─ docs/
│  ├─ benchmark.md
│  ├─ architecture.md        # diagramas (Mermaid)
│  ├─ api.md
│  ├─ eval-results.md
│  ├─ sdlc.md                # etapas del SDLC y resultados
│  └─ video-guion.md
├─ supabase/migrations/
├─ eval/
├─ web/                      # Next.js
│  ├─ app/
│  ├─ lib/ (supabase, ai, similarity, schemas)
│  └─ tests/
└─ mobile/                   # Flutter
   └─ lib/ (features/alerts, features/chat, core/api)
```

---

## 11. Plan de ejecución (ajustar a la fecha real confirmada)

| Franja | Objetivo | Salida |
|---|---|---|
| Jue 24 noche | Cerrar idea, crear repos, proyecto Supabase, migración inicial | Repo + tablas + README base |
| Vie 25 | Benchmark, diagramas, auth, `POST/GET work-items`, embeddings | Flujo crear + listar funcionando |
| Vie 25 tarde-noche | Juez de duplicados + alertas + panel | **P0 completo de punta a punta** |
| Sáb 26 | Resumen, chat RAG, notas de reunión, evaluación y calibración | P1 web + `eval-results.md` |
| Sáb 26 noche / Dom 27 mañana | App móvil simple | Alertas + chat |
| Dom 27 tarde | Pruebas, README, despliegue, pulido UI, seed para demo | Prototipo público estable |
| Dom 27 noche | Grabar y revisar video | Video final |
| Lun 28 temprano | Enviar correo y verificar permisos del video | **Entregado con margen** |

**Regla de corte:** si el sábado a mediodía P0 no está completo, se congela P1 y se dedica el tiempo a estabilidad, evaluación y video.

---

## 12. Etapas del SDLC a documentar (`docs/sdlc.md`)

Para cada etapa: qué se hizo, qué herramientas/IA se usaron y el resultado.

1. **Descubrimiento y definición del problema** (usuario, dolores, benchmark).
2. **Diseño** (alcance P0/P1/P2, flujo UX, modelo de datos, arquitectura).
3. **Desarrollo** (web, API, IA, móvil), con IA como apoyo.
4. **Pruebas y validación** (pruebas unitarias, evaluación con casos etiquetados, prueba manual del flujo).
5. **Despliegue** (Vercel + Supabase, variables de entorno).
6. **Documentación y retrospectiva** (decisiones, dificultades, mejoras).

---

## 13. Guion del video (máx. 20 min)

Rostro visible y bien iluminado todo el tiempo + pantalla compartida.

| Min | Contenido |
|---|---|
| 0-1 | Presentación y resumen del problema |
| 1-3 | Usuario y dolores concretos (historias de la sección 2) |
| 3-5 | Benchmark y hueco encontrado |
| 5-8 | **Demo del prototipo:** crear work_items, alerta de duplicado, resumen, chat con citas |
| 8-10 | Móvil: alertas y chat |
| 10-13 | Arquitectura, stack, decisiones (por qué embeddings + juez, un solo backend) |
| 13-15 | Uso de la IA en el desarrollo (AI_LOG: qué ayudó, qué corregí a mano) |
| 15-17 | Evaluación: resultados reales, errores y umbral elegido |
| 17-19 | SDLC, dificultades y mejoras futuras |
| 19-20 | Cierre y siguientes pasos |

Consejos: practicar una vez, mostrar código propio y explicar una decisión difícil, no leer un guion palabra por palabra, probar micrófono y luz antes, y comprobar que el video se vea con el enlace en una ventana de incógnito.

---

## 14. Definición de terminado (checklist final)

- [ ] El prototipo funciona con un enlace público (o instrucciones claras en el README).
- [ ] Flujo P0 completo: crear trabajo, detectar duplicado, ver alerta con explicación.
- [ ] Datos de ejemplo cargables con un comando o botón.
- [ ] `docs/benchmark.md`, `architecture.md`, `api.md`, `eval-results.md`, `sdlc.md` completos.
- [ ] `DECISIONS.md` y `AI_LOG.md` honestos y actualizados.
- [ ] Sin claves en el repositorio; `.env.example` presente.
- [ ] README con pasos de instalación y ejecución probados desde cero.
- [ ] Video grabado (máx. 20 min), con rostro visible y pantalla compartida, con permisos de visualización verificados.
- [ ] Correo enviado a `talento.fractalup@gmail.com` con asunto `Nombre completo | Programador FullStack`, enlace al prototipo, repositorio y video.

---

## 15. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Alcance demasiado grande | Prioridades P0/P1/P2 y regla de corte del sábado |
| Falsos positivos del detector | Juez LLM + evaluación + umbral calibrado |
| Costo de la API de IA | Modelo barato para el juez, caché, límites de tokens |
| Aprender Riverpod/Flutter a la vez | Móvil ligero y tope de 5 a 6 horas; alternativa BLoC |
| Datos sensibles | Solo datos ficticios; secretos en variables de entorno |
| Fallos al grabar el video | Grabar el domingo; revisar con calma; dejar el lunes como margen |
| Fecha límite poco clara (96 h vs 48 h) | Confirmar por escrito con la empresa |

---

## 16. Primer mensaje sugerido para empezar con Claude Code

> "Lee CLAUDE.md completo. Empieza por: (1) crear el monorepo con `web/` (Next.js + TypeScript + Tailwind) y `supabase/`, (2) escribir la migración inicial de la sección 6 con RLS, (3) configurar el cliente de Supabase y la autenticación, (4) crear `DECISIONS.md` y `AI_LOG.md`. Explícame cada decisión en pocas líneas y pregúntame antes de cambiar el stack."
