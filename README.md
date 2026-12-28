# Contexto

Detecta cuando dos personas del equipo hacen algo parecido y explica por qué.

**Estado:** autenticación, tablero "Hoy", detección de duplicados y alertas implementados. **El juez se probó contra Gemini; el flujo completo en la app todavía no.** No incluye resumen, chat, notas de reunión ni app móvil.

## Ejecutar

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. **SQL Editor:** pega y ejecuta, en orden, los archivos de `supabase/migrations/`.
3. **Edge Functions → Deploy a new function → Via editor:** nombre `embed`, pega `supabase/functions/embed/index.ts` y despliega.
4. **Authentication → Sign In / Providers → Email:** desactiva "Confirm email" (solo para la demo).
5. Copia `web/.env.example` como `web/.env.local` y completa la URL, la *publishable key*, `GEMINI_API_KEY` (gratis en [Google AI Studio](https://aistudio.google.com/apikey)) y `SEED_PASSWORD`.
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

## Ingreso con Google y GitHub

En Supabase, **Authentication → Sign In / Providers**, cada proveedor muestra su *Callback URL*; cópiala.

- **GitHub:** [Developer settings → OAuth Apps → New](https://github.com/settings/applications/new). *Homepage URL*: `http://localhost:3000`. *Authorization callback URL*: la de Supabase. Genera un *client secret* y pega ID y secret en Supabase.
- **Google:** [Google Cloud → Credentials](https://console.cloud.google.com/apis/credentials) → *OAuth client ID* → *Web application*. En *Authorized redirect URIs* pega la de Supabase. Mientras la app esté en modo *Testing*, solo entran los correos agregados como usuarios de prueba.

En **Authentication → URL Configuration**: *Site URL* `http://localhost:3000` y *Redirect URL* `http://localhost:3000/**` (al desplegar, agrega también la URL de Vercel).

## Pruebas

```powershell
cd web
npm test
```

Más detalle: [arquitectura](docs/architecture.md), [API](docs/api.md), [decisiones](DECISIONS.md), [uso de IA](AI_LOG.md).
