# Arquitectura

```mermaid
flowchart LR
  Web[Web Next.js] -- "JWT de Supabase" --> API["API /api (Next.js)"]
  Movil[Móvil Flutter] -- "JWT de Supabase" --> API
  Web -- "lecturas y cambios simples (RLS)" --> DB
  Web -- "registro y login" --> Auth[Supabase Auth]
  Movil -- login --> Auth
  API -- "como el usuario (RLS)" --> DB[(Postgres + pgvector)]
  API -- "historial y README" --> GH[GitHub REST]
  API -- "embeddings y textos" --> LLM[Gemini]
  DB -- "Realtime: chat y alertas" --> Web
  DB -- "Realtime: chat" --> Movil
  Movil -- "chat, equipos y Mi día (RLS)" --> DB
```

**Regla:** si interviene la IA o GitHub, pasa por la API. Guardar un perfil o una decisión va directo a Supabase, protegido por RLS.

## Dónde corre

| Pieza | Dónde |
|---|---|
| Web, API y móvil en el navegador (`/movil`) | Vercel; cada push a `main` publica |
| Base, ingreso y tiempo real | Supabase |
| IA | Gemini: `gemini-3.5-flash-lite` para textos y `gemini-embedding-2` para similitud |
| App Android | APK que usa la API publicada |

## Varios equipos

Una persona puede estar en varios equipos (`team_members`) y tiene uno activo. RLS solo muestra el contenido del activo; `my_day` y `my_teams` son las únicas vistas que cruzan equipos, y solo los propios.

## La memoria del equipo

Todo gira alrededor del **proyecto**. Cuatro tablas guardan lo que pasó, cada una con su vector:

| Tabla | Qué guarda | De dónde sale |
|---|---|---|
| `work_items` | Tareas | Las personas |
| `activity` | Commits, pull requests e issues | GitHub |
| `decisions` | Qué se decidió y por qué | Las personas o las notas |
| `meeting_notes` | Notas y lo que la IA extrajo | Las personas |

La función SQL `search_memory` busca por significado en las cuatro a la vez. La usan las alertas y el chat.

## Detección de trabajo repetido

```mermaid
sequenceDiagram
  participant U as Persona
  participant A as POST /api/work-items
  participant D as Postgres
  participant G as Gemini
  U->>A: "Corregir que el login se cierra solo"
  A->>D: guarda la tarea
  A->>G: texto
  G-->>A: vector de 384 números
  A->>D: search_memory
  D-->>A: lo más parecido, con su similitud
  Note over A: quedan máx. 4: de otra persona,<br/>vigentes, de 60 días, sobre el umbral
  A->>G: juez: ¿buscan el mismo resultado?
  G-->>A: nivel, razón y sugerencia (JSON validado)
  A->>D: alerta si es duplicate o partial
  A-->>U: aviso o "nadie más hace algo parecido"
```

**Por qué dos pasos:** el vector filtra candidatos rápido y barato; el juez solo mira esos pocos, reduce falsas alarmas y explica.

## Chat

1. Busca lo más parecido a la pregunta y suma lo más reciente (sirve para "¿en qué está Luis?").
2. Numera esas fuentes y pide a Gemini responder solo con ellas e indicar cuáles usó.
3. La pantalla muestra esas fuentes. Si no alcanzan: "No encontré información sobre eso".

## Si algo falla

- **IA:** la tarea, la nota o el historial ya están guardados; se avisa que no se pudo revisar. Los vectores pendientes se calculan en la siguiente búsqueda.
- **GitHub:** se muestra la causa (repo privado sin conexión, permiso vencido o límite de consultas).
