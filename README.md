# Contexto

Detecta cuando dos personas del equipo hacen algo parecido y guarda la memoria del equipo.

**Estado:** base lista (esquema, seguridad y autenticación). La detección de duplicados todavía no está implementada.

## Ejecutar

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. En el **SQL Editor**, pega y ejecuta `supabase/migrations/20261224000000_init.sql`.
3. Copia `web/.env.example` como `web/.env.local` y completa la URL y la *publishable key*.
4. Instala y levanta:

```powershell
cd web
npm install
npm run dev
```

Abre http://localhost:3000.

> Para probar sin confirmar correos: Authentication → Sign In / Providers → Email → desactiva "Confirm email" (solo para la demo).

## Pruebas

```powershell
cd web
npm test
```
