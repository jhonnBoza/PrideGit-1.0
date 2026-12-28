# Contexto

Detecta cuando dos personas del equipo hacen algo parecido y explica por qué.

**Estado:** autenticación, tablero "Hoy", detección de duplicados y alertas implementados. **Todavía no probados contra Supabase ni Claude reales.** No incluye resumen, chat, notas de reunión ni app móvil.

## Ejecutar

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. **SQL Editor:** pega y ejecuta `supabase/migrations/20261224000000_init.sql`.
3. **Edge Functions → Deploy a new function → Via editor:** nombre `embed`, pega `supabase/functions/embed/index.ts` y despliega.
4. **Authentication → Sign In / Providers → Email:** desactiva "Confirm email" (solo para la demo).
5. Copia `web/.env.example` como `web/.env.local` y completa la URL, la *publishable key*, `ANTHROPIC_API_KEY` y `SEED_PASSWORD`.
6. Levanta la app:

```powershell
cd web
npm install
npm run dev
```

7. En otra terminal, carga los datos de ejemplo (ficticios):

```powershell
cd web
npm run seed
```

Abre http://localhost:3000 y entra con `ana@example.org` y tu `SEED_PASSWORD`.

## Pruebas

```powershell
cd web
npm test
```

Más detalle: [arquitectura](docs/architecture.md), [API](docs/api.md), [decisiones](DECISIONS.md), [uso de IA](AI_LOG.md).
