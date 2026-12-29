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

## 2026-12-28: flujo P0 (Claude Code)

**Qué se pidió:** "comencemos a crear todo".

**Qué generó la IA:** Edge Function de embeddings, juez de duplicados, lógica de detección, rutas API, pantallas "Hoy" y "Alertas", script de datos de ejemplo y documentación. Eligió Claude Haiku 5.5 como juez.

**Comprobado:** 9 pruebas (RLS y lógica de detección con un juez simulado), build y lint.

**No probado:** embeddings, Claude, Realtime, las pantallas con datos y el seed (aún no hay proyecto Supabase configurado).

**Corregido a mano por Jhon:** nada todavía.

**Después:** Jhon creó el proyecto Supabase y pidió ingreso con Google y GitHub. La IA agregó los botones, una migración para el nombre del perfil y su prueba (10 pruebas pasan). Falta probar el ingreso social de verdad.

**Configuración en la nube (28/12):** el inicio de sesión de la CLI con código falló (404) y Jhon usó un token de acceso. La IA enlazó el proyecto (un 502 temporal), aplicó las 2 migraciones, desplegó `embed` y completó las variables públicas. Probado: `embed` devuelve 384 dimensiones y `work_items` rechaza anónimos (401). Hallazgo sobre similitud en español: ver `DECISIONS.md` D17.

**Cambio de proveedor (28/12):** Jhon no tenía API key de Anthropic y eligió Gemini. La IA revisó la documentación oficial y reescribió `lib/ai/judge.ts`. Compila y pasan las pruebas; **el juez aún no se ha ejecutado contra Gemini**.

**Primera prueba real del juez (28/12, Gemini 3.5 Flash-Lite)** contra "Arreglar el login". Muestra de 3 casos, no es la evaluación:

| Tarea nueva | Veredicto | Tiempo |
|---|---|---|
| Corregir el inicio de sesión | duplicate | 17.2 s (primera llamada) |
| Agregar recuperación de contraseña | related (sin alerta) | 2.1 s |
| Configurar el pipeline de despliegue | unrelated (sin alerta) | 3.0 s |

Los tres coinciden con lo esperado. La primera llamada fue lenta; no se investigó la causa.

**Flujo completo por API (28/12, `npm run seed`):** 3 cuentas ficticias y 6 trabajos con Supabase y Gemini reales. Se creó 1 alerta, la esperada (inicio de sesión duplicado), y ninguna en los otros 5. Cada `POST /api/work-items` tardó entre 4.6 y 17.6 s. Falta revisar las pantallas con sesión iniciada.

**Repositorio (28/12):** Jhon pidió ver commits, también de repos privados. La IA agregó la pantalla, las rutas, una migración y 3 pruebas. Falta probar la importación con sesión y el acceso privado.

**Móvil (28/12):** Jhon pidió una app móvil sencilla. La IA generó el proyecto Flutter; `flutter analyze` sin problemas.

**Rediseño por proyectos (28/12):** Jhon probó la app, dijo que no la entendía y que una lista de commits no le servía; pidió repos con nombre y categoría propios, historial, consultas y perfil. Dejó a la IA decidir el resto de funciones. La IA diseñó y escribió la migración, las rutas y las pantallas.
- **Corregido durante el trabajo:** al crear una tarea se podía asignar a alguien de otro equipo, y la búsqueda omitía las tareas de quien había salido. Lo encontró la IA al releer su propia migración, antes de aplicarla; el primero quedó cubierto por una prueba.
- **Pruebas:** 22 automáticas pasan. `npm run smoke` contra los servicios reales: 10 de 11 pasos a la primera. Falló la segunda sincronización seguida con GitHub por el límite de 60 consultas por hora sin conexión.
- **Revisado en pantalla con sesión:** inicio, proyectos, resumen, tareas, historial, decisiones, alertas, equipo, perfil y detalle de tarea.
- **Sin probar:** repos privados (requiere que Jhon acepte el permiso en GitHub) y vincular GitHub a una cuenta de correo.

**PrideGit, varios equipos y chat (28/12):** Jhon puso el nombre y el logo, pidió un estilo parecido a GitHub, chat, perfiles y grupos separados, y aceptó "Mi día". La IA escribió las migraciones, las pantallas y las pruebas de acceso entre equipos.

**App móvil (28/12):** la IA la rehízo con cinco secciones, con capturas de GitHub para iPhone enviadas por Jhon como referencia de estilo.

**Evaluación (28/12):** la IA redactó los 48 pares, sus etiquetas y el script. Resultado: 24 de 26 repetidos detectados y 0 falsas alarmas con el umbral 0.60. **Límite:** Jhon todavía no revisó las etiquetas.
- **Error encontrado al probar la app:** una tarea repetida no avisó. Eran dos causas: el umbral y un punto final que cambiaba la similitud (D30).

**Publicación (28/12):** la IA preparó Vercel y Supabase; Jhon inició sesión y guardó las claves. Las 15 pruebas de punta a punta pasaron contra la web publicada. El APK se probó en un emulador.

**Documentación (28/12):** la IA tomó las capturas con cuentas ficticias y redactó el benchmark, la presentación y el guion. Verificó las seis herramientas en sus páginas oficiales y corrigió un dato falso del plan (D36).

**Resumen honesto:** el código lo escribió la IA. Jhon definió el problema, eligió entre alternativas, probó la app, rechazó la primera versión y pidió los cambios que le dieron forma al producto. **Corregido a mano por Jhon:** nada.
