# Arquitectura

```mermaid
flowchart LR
  Web[Web Next.js] -- "JWT de Supabase" --> API["API /api (Next.js)"]
  Web -- "registro y login" --> Auth[Supabase Auth]
  API -- "como el usuario (RLS)" --> DB[(Postgres + pgvector)]
  API --> Embed["Edge Function embed (gte-small)"]
  API --> LLM["Gemini (juez de duplicados)"]
  DB -- Realtime --> Web
```

## Detección de duplicados

```mermaid
sequenceDiagram
  participant U as Persona
  participant A as POST /api/work-items
  participant D as Postgres
  participant E as embed
  participant J as Juez (LLM)
  U->>A: "Corregir el inicio de sesión"
  A->>D: guarda el trabajo
  A->>E: texto
  E-->>A: vector de 384 números
  A->>D: match_work_items (mismo equipo, 30 días, top 5)
  D-->>A: candidatos con similitud
  A->>J: solo candidatos de otras personas sobre el umbral
  J-->>A: nivel, razón y sugerencia (JSON validado)
  A->>D: alerta si es duplicate o partial
  A-->>U: "Sin duplicados" o aviso
```

**Por qué dos pasos:** el embedding filtra candidatos sin costo por comparación; el LLM solo mira esos pocos, reduce falsas alarmas y explica el aviso.

Si la IA falla, el trabajo queda guardado y la pantalla dice que no se pudo revisar.
