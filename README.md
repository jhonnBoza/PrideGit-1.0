# PrideGit

Junta en un solo lugar lo que pasa en cada proyecto, lo explica en lenguaje sencillo y avisa cuando alguien está por repetir trabajo.

- **Proyectos** con tu propio nombre y categoría (trabajo, estudios...), con o sin repositorio de GitHub, también privado.
- **Resumen** de qué es, en qué va y qué sigue, sin leer código.
- **Tareas** en tablero, con responsable, fecha y comentarios.
- **Alertas** si una tarea se parece a lo que hace otra persona o a algo que ya está en GitHub, con el porqué.
- **Decisiones y notas de reunión:** la IA extrae acuerdos, pendientes y dudas abiertas.
- **Preguntar** al equipo o a un proyecto; responde con sus fuentes o dice que no sabe.
- **Qué me perdí**, chat del equipo en vivo y **Mi día**, con lo que te toca en todos tus grupos.
- **Varios equipos** separados (trabajo, estudios, amigos) y una [app móvil](mobile/README.md).

![Aviso de trabajo repetido](docs/capturas/web/09-tarea-repetida.png)

## Probarlo ya

- Web: https://pridegit.vercel.app
- Móvil en el navegador: https://pridegit.vercel.app/movil

Entra con GitHub o crea una cuenta con correo; **Proyectos → Cargar un proyecto de ejemplo** lo llena con datos ficticios. Las [capturas](docs/capturas) recorren toda la app.

## Ejecutar en tu PC

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. **SQL Editor:** pega y ejecuta, en orden, los archivos de `supabase/migrations/`.
3. **Authentication → Sign In / Providers → Email:** desactiva "Confirm email" (solo para la demo).
4. Copia `web/.env.example` como `web/.env.local` y completa la URL, la *publishable key*, `GEMINI_API_KEY` (gratis en [Google AI Studio](https://aistudio.google.com/apikey)) y `SEED_PASSWORD`.
5. Levanta la app:

```powershell
cd web
npm install
npm run dev
```

6. En otra terminal, carga los datos de ejemplo (ficticios):

```powershell
cd web
npm run seed
```

Abre http://localhost:3000 y entra con `ana@example.org` y tu `SEED_PASSWORD`. Con tu propia cuenta, **Proyectos → Cargar un proyecto de ejemplo** muestra todo sin conectar nada.

## Ingreso con GitHub

En Supabase, **Authentication → Sign In / Providers**, el proveedor **GitHub** muestra su *Callback URL*; cópiala.

- **GitHub:** [Developer settings → OAuth Apps → New](https://github.com/settings/applications/new). *Homepage URL*: `http://localhost:3000`. *Authorization callback URL*: la de Supabase. Genera un *client secret* y pega ID y secret en Supabase.

En **Authentication → URL Configuration**: *Site URL* `http://localhost:3000` y *Redirect URL* `http://localhost:3000/**` (al desplegar, agrega también la URL pública).

Para repos privados se pide el permiso `repo` de GitHub, que también permite escribir: es el único de OAuth que alcanza repos privados. La app solo lee, y no guarda ese permiso en la base de datos. Si alguien entró con correo y quiere vincular GitHub, activa **Allow manual linking** en Supabase.

## Privacidad

El título y detalle de tareas, notas, decisiones, historial y README se envían a Gemini. En el plan gratuito, Google puede usar ese contenido: no agregues repos con información confidencial. El código fuente no se lee.

## Pruebas

```powershell
cd web
npm test
```

Prueba de punta a punta con Supabase, GitHub y Gemini reales (app corriendo y seed cargado; borra los proyectos que crea):

```powershell
cd web
npm run smoke
```

Evaluación de la detección con 48 pares etiquetados ([resultados](docs/eval-results.md)):

```powershell
cd web
npm run eval
```

## Documentación

- [Benchmark](docs/benchmark.md) y [etapas del desarrollo](docs/sdlc.md)
- [Arquitectura](docs/architecture.md), [API](docs/api.md) y [decisiones](DECISIONS.md)
- [Evaluación](docs/eval-results.md) y [uso de IA](AI_LOG.md)
- [Presentación](docs/PrideGit-presentacion.pptx) y [guion](docs/video-guion.md)
