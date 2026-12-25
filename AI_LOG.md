# Uso de IA en el desarrollo

## 2026-12-24: base del proyecto (Claude Code)

**Qué se pidió:** leer `CLAUDE.md` y arrancar: monorepo, migración inicial con RLS, cliente y autenticación de Supabase, y bitácoras.

**Qué generó la IA:**
- App Next.js con `create-next-app` y limpieza de la plantilla.
- Migración SQL (tablas, RLS, funciones de equipo, búsqueda por similitud).
- Pruebas de la migración en PGlite (6 pruebas, pasan).
- Login/registro, creación o unión a equipo y el helper de autenticación para la API.

**Qué cambió respecto al SQL del plan:** `join_code`, permisos por columna, `unique` en alertas, llaves foráneas y Realtime (ver `DECISIONS.md`).

**Ajustes durante el proceso:** Vitest exigía los tipos de Node 22; se actualizó `@types/node`. Docker estaba apagado; se usó PGlite.

**Corregido a mano por Jhon:** nada todavía.

**No probado todavía:** registro e inicio de sesión contra un proyecto real de Supabase.
